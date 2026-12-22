import { NextRequest, NextResponse } from "next/server";
import { supabaseCatalogService, supabaseOrdersService } from "@/lib/supabase";
import { insertLocalOrder } from "@/lib/db";
import { sendMetaPurchaseEvent } from "@/lib/meta-capi";
import { sendTikTokPurchaseEvent } from "@/lib/tiktok-capi";
import { isValidBDPhone } from "@/lib/format";
import { getFreeDeliveryProductIds } from "@/lib/free-delivery";
import type { CartItem, LocalOrder } from "@/lib/types";

// In-memory 2-minute idempotency registry to prevent double-click / rapid retry duplicate orders & duplicate Pixel/CAPI Purchase events
const DEDUPE_WINDOW_MS = 120_000;
const recentCheckouts = new Map<string, { orderId: string; timestamp: number }>();

function pruneRecentCheckouts(now: number) {
  if (recentCheckouts.size < 200) return;
  for (const [key, entry] of recentCheckouts.entries()) {
    if (now - entry.timestamp > DEDUPE_WINDOW_MS) {
      recentCheckouts.delete(key);
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phone, address, shipping_zone, shippingZone: sz, note, items: rawItems } = body;

    // Validate name
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "আপনার নাম লিখুন।" }, { status: 400 });
    }

    // Strict BD Phone Validation
    const cleanPhone = (phone || "").trim();
    if (!isValidBDPhone(cleanPhone)) {
      return NextResponse.json(
        { error: "মোবাইল নাম্বারটি অবশ্যই ০১ দিয়ে শুরু হওয়া ১১ ডিজিটের নাম্বার হতে হবে (যেমন: 01712345678)।" },
        { status: 400 }
      );
    }

    // Validate address
    if (!address || typeof address !== "string" || address.trim().length === 0) {
      return NextResponse.json({ error: "আপনার সম্পূর্ণ ঠিকানা লিখুন।" }, { status: 400 });
    }

    // Parse items
    let items: CartItem[] = [];
    if (typeof rawItems === "string") {
      try {
        items = JSON.parse(rawItems);
      } catch {
        return NextResponse.json({ error: "Invalid items payload." }, { status: 400 });
      }
    } else if (Array.isArray(rawItems)) {
      items = rawItems;
    }

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "আপনার কার্ট খালি। অর্ডার করতে প্রোডাক্ট যোগ করুন।" }, { status: 400 });
    }

    // Shipping zone
    const rawZone = (shipping_zone || sz || "Inside dhaka").toLowerCase();
    const shippingZone = rawZone.includes("outside") ? "Outside Dhaka" : "Inside Dhaka";

    // City determination
    let city = shippingZone === "Inside Dhaka" ? "Dhaka" : "Outside Dhaka";
    const addrLower = address.toLowerCase();
    if (addrLower.includes("dhaka")) city = "Dhaka";
    else if (addrLower.includes("chittagong") || addrLower.includes("chattogram")) city = "Chittagong";
    else if (addrLower.includes("sylhet")) city = "Sylhet";
    else if (addrLower.includes("rajshahi")) city = "Rajshahi";
    else if (addrLower.includes("khulna")) city = "Khulna";
    else if (addrLower.includes("barisal")) city = "Barisal";
    else if (addrLower.includes("rangpur")) city = "Rangpur";
    else if (addrLower.includes("mymensingh")) city = "Mymensingh";

    // Fetch live settings, products & categories (always fresh) for accurate delivery rates & Free Delivery enforcement
    const [settings, catalogProducts, catalogCategories] = await Promise.all([
      supabaseCatalogService.getSettings({ forceFresh: true }),
      supabaseCatalogService.getCatalogProducts({ forceFresh: true }).catch(() => []),
      supabaseCatalogService.getCategories({ forceFresh: true }).catch(() => []),
    ]);
    const freeDeliveryIdSet = new Set(getFreeDeliveryProductIds(catalogProducts, catalogCategories));
    const allItemsFreeDelivery =
      items.length > 0 && items.every((item) => freeDeliveryIdSet.has(item.productId));

    const parsedInside = Number(settings.shippingInsideDhaka);
    const parsedOutside = Number(settings.shippingOutsideDhaka);
    const shippingInside =
      settings.shippingInsideDhaka !== undefined &&
      settings.shippingInsideDhaka !== "" &&
      Number.isFinite(parsedInside) &&
      parsedInside >= 0
        ? parsedInside
        : 70;
    const shippingOutside =
      settings.shippingOutsideDhaka !== undefined &&
      settings.shippingOutsideDhaka !== "" &&
      Number.isFinite(parsedOutside) &&
      parsedOutside >= 0
        ? parsedOutside
        : 150;

    // Calculate totals
    let subtotal = 0;
    let totalQuantity = 0;
    if (typeof body.subtotal === "number" && body.subtotal > 0) {
      subtotal = body.subtotal;
      totalQuantity = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
    } else {
      for (const item of items) {
        const price = Number(item.price) || 0;
        const qty = Number(item.quantity) || 1;
        subtotal += price * qty;
        totalQuantity += qty;
      }
    }

    // Discount rule: Subtotal >= 3200 gets 250 discount
    const discount = subtotal >= 3200 ? 250 : 0;

    // Free shipping rule:
    // 1. All items in cart are Free Delivery eligible (product or category level)
    // 2. Subtotal >= 2500 threshold
    // 3. Explicit LP bundle free_shipping === true
    // Note: Mixed cart (free + regular item) with subtotal < 2500 charges standard delivery fee
    const deliveryFee =
      allItemsFreeDelivery ||
      body.free_shipping === true ||
      body.delivery_fee === 0 ||
      subtotal >= 2500 ||
      subtotal === 0
        ? 0
        : typeof body.delivery_fee === "number"
        ? body.delivery_fee
        : shippingZone === "Inside Dhaka"
        ? shippingInside
        : shippingOutside;

    const total = Math.max(subtotal + deliveryFee - discount, 0);

    // Generate unique Order ID (ORD-XXXXXX)
    const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const createdAt = new Date().toISOString();

    const dbNameMap = new Map<string, string>();
    for (const p of catalogProducts) {
      if (p.db_product_name && typeof p.db_product_name === "string" && p.db_product_name.trim()) {
        const val = p.db_product_name.trim();
        if (p.id) dbNameMap.set(p.id, val);
        if (p.slug) dbNameMap.set(p.slug, val);
        if (p.name) dbNameMap.set(p.name.trim().toLowerCase(), val);
      }
    }

    const resolveDbProductName = (item: CartItem): string => {
      if (item.db_product_name && typeof item.db_product_name === "string" && item.db_product_name.trim()) {
        return item.db_product_name.trim();
      }
      if (body.db_product_name && typeof body.db_product_name === "string" && body.db_product_name.trim()) {
        return body.db_product_name.trim();
      }
      if (body.lp_slug && (body.lp_slug.includes("flexpro") || body.lp_slug.includes("strap"))) {
        const qty = Number(item.quantity) || 1;
        return qty > 1 ? `Professional Yoga Stretch Band - ${qty} Pcs Combo` : "Professional Yoga Stretch Band";
      }
      if (item.productId && dbNameMap.has(item.productId)) {
        return dbNameMap.get(item.productId)!;
      }
      if (item.slug && dbNameMap.has(item.slug)) {
        return dbNameMap.get(item.slug)!;
      }
      if (item.name && dbNameMap.has(item.name.trim().toLowerCase())) {
        return dbNameMap.get(item.name.trim().toLowerCase())!;
      }
      // Clean long names if they have promotional taglines
      if (item.name && item.name.length > 25) {
        const shortClean = item.name.split(/[—–\-|]/)[0]?.trim();
        if (shortClean && shortClean.length >= 2) return shortClean;
      }
      return item.name;
    };

    const firstItem = items[0];
    const firstDbName = firstItem ? resolveDbProductName(firstItem) : "CanvasBag Carry";
    const isLp = Boolean(body.lp_slug) || Boolean(body.db_product_name) || firstDbName.includes("Combo");
    const firstVariant = !isLp && firstItem?.variantName && firstItem.variantName !== "Standard" ? ` - ${firstItem.variantName}` : "";
    const primaryProductName = `${firstDbName}${firstVariant}`;

    // Attribution data
    let trafficSource = body.traffic_source || req.cookies.get("traffic_source")?.value || null;
    const ttclid = body.ttclid || req.cookies.get("_ttclid")?.value || req.cookies.get("ttclid")?.value;
    const fbc = body.fbc || req.cookies.get("_fbc")?.value;
    let fbp = body.fbp || req.cookies.get("_fbp")?.value;
    const referer = (req.headers.get("referer") || "").toLowerCase();

    // Auto-detect traffic source if not explicitly set or defaulted to organic
    if (!trafficSource || trafficSource === "organic") {
      if (
        ttclid ||
        referer.includes("tiktok") ||
        referer.includes("musically") ||
        referer.includes("byteoversea") ||
        referer.includes("bytedance")
      ) {
        trafficSource = "TikTok";
      } else if (fbc || fbp || referer.includes("facebook.com") || referer.includes("fb.me")) {
        trafficSource = "Facebook";
      } else if (referer.includes("instagram.com")) {
        trafficSource = "Instagram";
      } else if (referer.includes("google.com")) {
        trafficSource = "Google";
      } else if (referer.includes("youtube.com")) {
        trafficSource = "YouTube";
      } else {
        trafficSource = trafficSource || "organic";
      }
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "127.0.0.1";

    // 1. Write to Remote Supabase Orders DB
    const orderedItems = items.map((item, idx) => {
      const dbName = resolveDbProductName(item);
      const isCleanName = Boolean(body.lp_slug) || Boolean(body.db_product_name) || dbName.includes("Combo");
      const vName = !isCleanName && item.variantName && item.variantName !== "Standard" ? ` - ${item.variantName}` : "";

      const qty = Number(item.quantity || 1);
      let itemPrice = Number(item.price) || 0;

      // Ensure itemPrice is the unit price so that qty * itemPrice equals line total in OMS (preventing 1,998)
      if (qty > 1 && itemPrice * qty > subtotal && itemPrice === subtotal) {
        itemPrice = Number((subtotal / qty).toFixed(2));
      }

      return {
        id: item.productId || (item as any).id || `prod-${idx}`,
        name: `${dbName}${vName}`,
        price: itemPrice,
        quantity: qty,
      };
    });

    let orderSource = body.source ? String(body.source).trim() : (body.lp_slug ? `Landing Page: ${body.lp_slug}` : "main website");
    if (trafficSource === "TikTok" && (orderSource === "main website" || !body.source)) {
      orderSource = "TikTok";
    } else if (trafficSource === "Facebook" && (orderSource === "main website" || !body.source)) {
      orderSource = "Facebook";
    } else if (trafficSource === "Instagram" && (orderSource === "main website" || !body.source)) {
      orderSource = "Instagram";
    }

    // Duplicate Submission Protection (2-minute window by phone + total + primary product)
    const nowTs = Date.now();
    pruneRecentCheckouts(nowTs);
    const dedupeKey = `${cleanPhone}|${total}|${primaryProductName.trim().toLowerCase()}`;
    const inMemoryDup = recentCheckouts.get(dedupeKey);
    if (inMemoryDup && nowTs - inMemoryDup.timestamp < DEDUPE_WINDOW_MS) {
      console.warn(`[Checkout] Blocked duplicate submission within 2m (in-memory) for ${cleanPhone} -> returning existing ${inMemoryDup.orderId}`);
      return NextResponse.json(
        {
          success: true,
          deduplicated: true,
          orderId: inMemoryDup.orderId,
          total,
          items,
          shippingCost: deliveryFee,
          shippingZone,
          subtotal,
          discount,
          name: name.trim(),
          phone: cleanPhone,
          address: address.trim(),
          note: note || "",
          fbp,
        },
        { status: 200 }
      );
    }

    // Reserve slot immediately before async DB calls to stop concurrent double-click race conditions
    recentCheckouts.set(dedupeKey, { orderId, timestamp: nowTs });

    // Cross-instance / post-restart duplicate check against live Supabase Orders DB
    const remoteDup = await supabaseOrdersService.findRecentDuplicateOrder(
      cleanPhone,
      total,
      primaryProductName,
      DEDUPE_WINDOW_MS
    );
    if (remoteDup?.id) {
      recentCheckouts.set(dedupeKey, { orderId: remoteDup.id, timestamp: nowTs });
      console.warn(`[Checkout] Blocked duplicate submission within 2m (remote DB) for ${cleanPhone} -> returning existing ${remoteDup.id}`);
      return NextResponse.json(
        {
          success: true,
          deduplicated: true,
          orderId: remoteDup.id,
          total,
          items,
          shippingCost: deliveryFee,
          shippingZone,
          subtotal,
          discount,
          name: name.trim(),
          phone: cleanPhone,
          address: address.trim(),
          note: note || "",
          fbp,
        },
        { status: 200 }
      );
    }

    const supabaseOrderData = {
      id: orderId,
      customer_name: name.trim(),
      phone: cleanPhone,
      address: address.trim(),
      product_name: primaryProductName,
      quantity: items.length,
      source: orderSource,
      status: "New",
      amount: total,
      items: totalQuantity,
      payment_status: "Unpaid",
      shipping_zone: shippingZone,
      ordered_items: orderedItems,
      notes: note ? String(note).trim() : null,
      traffic_source: trafficSource,
      ip_address: ip,
      created_at: createdAt,
    };

    const supabaseInserted = await supabaseOrdersService.insertOrder(supabaseOrderData);
    if (!supabaseInserted) {
      // Release reservation so customer can safely retry; NEVER fire Pixel/CAPI Purchase for unsaved orders!
      recentCheckouts.delete(dedupeKey);
      console.error(`[Supabase Orders] Remote insert failed after retries for ${orderId}. Aborting checkout so no phantom Pixel Purchase is fired.`);
      return NextResponse.json(
        {
          error: "অর্ডারটি সেভ করতে সাময়িক নেটওয়ার্ক সমস্যা হয়েছে। অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।",
        },
        { status: 503 }
      );
    }

    // 2. Write to Local SQLite DB
    const localOrder: LocalOrder = {
      id: orderId,
      customer_name: name.trim(),
      phone: cleanPhone,
      city,
      area: "N/A",
      address: address.trim(),
      note: note ? String(note).trim() : undefined,
      status: "pending",
      payment_method: "cod",
      subtotal,
      delivery_fee: deliveryFee,
      discount,
      total,
      attribution: {
        traffic_source: trafficSource,
        ip_address: ip,
        source: orderSource,
        lp_slug: body.lp_slug || null,
      },
      created_at: createdAt,
    };

    // Use resolved db product names for local items record
    const localDbItems = items.map((item) => {
      const qty = Number(item.quantity || 1);
      let itemPrice = Number(item.price) || 0;
      if (qty > 1 && itemPrice * qty > subtotal && itemPrice === subtotal) {
        itemPrice = Number((subtotal / qty).toFixed(2));
      }
      return {
        ...item,
        price: itemPrice,
        name: resolveDbProductName(item),
      };
    });

    const localInserted = insertLocalOrder(localOrder, localDbItems);
    if (!localInserted) {
      console.error(`[Local DB] Failed to write local order ${orderId}`);
    }

    // 3. Dispatch Server-Side Meta CAPI Event
    let shouldSetFbpCookie = false;
    if (!fbp) {
      fbp = `fb.1.${Date.now()}.${Math.floor(1000000000 + Math.random() * 9000000000)}`;
      shouldSetFbpCookie = true;
    }

    const testCode =
      body.test_event_code ||
      req.cookies.get("fb_test_code")?.value ||
      req.headers.get("x-fb-test-code") ||
      req.nextUrl.searchParams.get("test_event_code") ||
      undefined;

    try {
      const userAgent = req.headers.get("user-agent") || undefined;
      const origin = req.headers.get("origin") || req.headers.get("referer") || process.env.NEXT_PUBLIC_APP_URL || "https://canvasbagbd.com";
      const ttp = req.cookies.get("_ttp")?.value || body.ttp;
      const ttclid = req.cookies.get("_ttclid")?.value || body.ttclid;
      const fullCheckoutUrl = `${origin.replace(/\/$/, "")}/checkout`;

      await Promise.allSettled([
        sendMetaPurchaseEvent(
          {
            ...localOrder,
            fullUrl: fullCheckoutUrl,
          },
          items,
          {
            ip,
            userAgent,
            fbp,
            fbc,
            testCode,
          }
        ),
        sendTikTokPurchaseEvent(
          {
            ...localOrder,
            fullUrl: fullCheckoutUrl,
          },
          items,
          {
            ip,
            userAgent,
            ttp,
            ttclid,
          }
        ),
      ]);
    } catch (e) {
      console.warn("[Analytics CAPI Error]", e);
    }

    const response = NextResponse.json(
      {
        success: true,
        orderId,
        total,
        items,
        shippingCost: deliveryFee,
        shippingZone,
        subtotal,
        discount,
        name: name.trim(),
        phone: cleanPhone,
        address: address.trim(),
        note: note || "",
        fbp,
      },
      { status: 201 }
    );

    if (shouldSetFbpCookie) {
      response.cookies.set("_fbp", fbp, {
        maxAge: 90 * 24 * 60 * 60,
        path: "/",
        sameSite: "lax",
      });
    }

    return response;
  } catch (error: any) {
    console.error("[Checkout API Error]", error);
    return NextResponse.json({ error: error.message || "Failed to process order." }, { status: 500 });
  }
}
