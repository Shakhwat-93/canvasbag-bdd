"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Phone,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Truck,
  RotateCcw,
  Lock,
  Check,
  MessageCircle,
  Clock,
  Bluetooth,
  BatteryCharging,
  Volume2,
  Feather,
  Headphones,
  Zap,
  Box,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import type { LandingPage, Product, SiteSettings } from "@/lib/types";
import { formatBDT, isValidBDPhone } from "@/lib/format";
import { trackClientEvent } from "@/lib/analytics";
import { resolveLandingPageProductData, safeImageSrc } from "@/lib/landing-page-defaults";

interface TemplateProps {
  page: LandingPage;
  products: Product[];
  settings: SiteSettings;
}

/**
 * Reusable Golden Ornamental Section Divider inspired by the reference editorial aesthetic.
 */
function GoldenSectionDivider() {
  return (
    <div aria-hidden="true" className="max-w-4xl mx-auto px-6 py-2 flex items-center justify-center gap-3">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D8AE61]/55 to-[#D8AE61]/80" />
      <span className="w-2 h-2 rotate-45 bg-[#D8AE61] ring-2 ring-[#F8F5EC] shadow-2xs flex-shrink-0" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D8AE61]/55 to-[#D8AE61]/80" />
    </div>
  );
}

/**
 * Minimal Delivery Line Illustration in deep burgundy strokes (#A91F25) with golden accents (#D8AE61).
 */
function DeliveryLineIllustration() {
  return (
    <svg
      viewBox="0 0 560 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[460px] h-auto mx-auto"
      aria-hidden="true"
    >
      {/* Horizon ground line */}
      <line x1="20" y1="126" x2="540" y2="126" stroke="#EAE2D3" strokeWidth="2" strokeLinecap="round" />
      <line x1="70" y1="126" x2="490" y2="126" stroke="#D8AE61" strokeWidth="1.5" strokeDasharray="6 6" />

      {/* House on the left */}
      <path d="M84 126V74L130 42L176 74V126" stroke="#A91F25" strokeWidth="2" strokeLinejoin="round" />
      <path d="M72 78L130 36L188 78" stroke="#A91F25" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="116" y="92" width="28" height="34" rx="2" stroke="#A91F25" strokeWidth="1.8" fill="#F8F5EC" />
      <circle cx="137" cy="110" r="2" fill="#D8AE61" />
      <rect x="94" y="84" width="14" height="14" rx="2" stroke="#D8AE61" strokeWidth="1.5" />
      <rect x="152" y="84" width="14" height="14" rx="2" stroke="#D8AE61" strokeWidth="1.5" />

      {/* Motion trail lines */}
      <line x1="226" y1="74" x2="254" y2="74" stroke="#D8AE61" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="214" y1="88" x2="246" y2="88" stroke="#D8AE61" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="230" y1="102" x2="250" y2="102" stroke="#EAE2D3" strokeWidth="1.5" strokeLinecap="round" />

      {/* Delivery Van */}
      <rect x="264" y="56" width="118" height="58" rx="6" stroke="#A91F25" strokeWidth="2" fill="#FFFFFF" />
      <path
        d="M382 72H420L438 92V114H382V72Z"
        stroke="#A91F25"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      <path d="M390 79H415L428 93H390V79Z" stroke="#D8AE61" strokeWidth="1.6" fill="#F8F5EC" />

      {/* Package emblem inside van */}
      <rect x="307" y="72" width="32" height="26" rx="4" stroke="#D8AE61" strokeWidth="1.8" fill="#F8F5EC" />
      <line x1="323" y1="72" x2="323" y2="98" stroke="#A91F25" strokeWidth="1.4" />
      <line x1="307" y1="84" x2="339" y2="84" stroke="#A91F25" strokeWidth="1.4" />

      {/* Wheels */}
      <circle cx="300" cy="116" r="12" fill="#FFFFFF" stroke="#A91F25" strokeWidth="2.2" />
      <circle cx="300" cy="116" r="4.5" fill="#D8AE61" />
      <circle cx="408" cy="116" r="12" fill="#FFFFFF" stroke="#A91F25" strokeWidth="2.2" />
      <circle cx="408" cy="116" r="4.5" fill="#D8AE61" />

      {/* Golden sparkle accents */}
      <path d="M468 48L471 55L478 58L471 61L468 68L465 61L458 58L465 55L468 48Z" fill="#D8AE61" />
      <circle cx="212" cy="48" r="3" fill="#D8AE61" opacity="0.7" />
      <circle cx="496" cy="84" r="2.5" fill="#A91F25" opacity="0.45" />
    </svg>
  );
}

export function Tech3DShowcaseTemplate({ page, products, settings }: TemplateProps) {
  const router = useRouter();
  const resolved = resolveLandingPageProductData(page, products, settings);

  // Dynamic brand label & watermark derived from product name (works for TOPOMAX, VAR R01, etc.)
  const brandShort = (resolved.db_product_name || resolved.name || "CanvasBag")
    .replace(/\s+TWS.*$/i, "")
    .trim();
  const brandWatermark = brandShort.split(/\s+/).slice(0, 2).join(" ").toUpperCase() || "CANVASBAG";

  // Color / Variant selection (synced between Hero & Checkout Form)
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    resolved.variants[0]?.id || "default"
  );
  const selectedVariant =
    resolved.variants.find((v) => v.id === selectedVariantId) || resolved.variants[0];

  const [activeImage, setActiveImage] = useState<string>(
    selectedVariant?.image || resolved.primaryImage
  );

  useEffect(() => {
    if (selectedVariant?.image) {
      setActiveImage(selectedVariant.image);
    }
  }, [selectedVariantId, selectedVariant?.image]);

  // Subtle GPU-only 3D tilt on Hero image hover
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [isHoveringHero, setIsHoveringHero] = useState(false);

  const handleHeroTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
    });
  };

  const resetHeroTilt = () => {
    setIsHoveringHero(false);
    setTilt({ rx: 0, ry: 0 });
  };

  // Bundle selection
  const [selectedBundleId, setSelectedBundleId] = useState<string>(
    resolved.bundles[0]?.id || "bundle-1"
  );
  const selectedBundle =
    resolved.bundles.find((b) => b.id === selectedBundleId) || resolved.bundles[0];

  const [quantity, setQuantity] = useState<number>(selectedBundle?.quantity || 1);

  const handleSelectBundle = (bId: string) => {
    setSelectedBundleId(bId);
    const found = resolved.bundles.find((b) => b.id === bId);
    if (found) setQuantity(found.quantity);
  };

  // Review carousel state
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);
  const reviewCount = resolved.reviews.length;

  const handlePrevReview = () => {
    if (reviewCount === 0) return;
    setActiveReviewIdx((prev) => (prev > 0 ? prev - 1 : reviewCount - 1));
  };

  const handleNextReview = () => {
    if (reviewCount === 0) return;
    setActiveReviewIdx((prev) => (prev < reviewCount - 1 ? prev + 1 : 0));
  };

  // Live urgency countdown timer
  const [timeLeft, setTimeLeft] = useState({
    hours: 0,
    minutes: resolved.countdownMinutes || 45,
    seconds: 0,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 0, minutes: 30, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Checkout form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [shippingZone, setShippingZone] = useState<"Inside Dhaka" | "Outside Dhaka">("Inside Dhaka");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [showMobileBar, setShowMobileBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowMobileBar(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Pricing calculations
  const unitPrice = selectedVariant?.price || resolved.price || 1750;
  const comparePrice = resolved.compareAtPrice || Math.round(unitPrice * 1.45);
  const bundleEffectivePrice = selectedBundle ? selectedBundle.price : unitPrice * quantity;
  const bundleComparePrice = selectedBundle
    ? selectedBundle.compare_at_price || comparePrice * (selectedBundle.quantity || 1)
    : comparePrice * quantity;

  const discountSavings =
    bundleComparePrice > bundleEffectivePrice ? bundleComparePrice - bundleEffectivePrice : 0;
  const discountPercent =
    bundleComparePrice > bundleEffectivePrice
      ? Math.round(((bundleComparePrice - bundleEffectivePrice) / bundleComparePrice) * 100)
      : 0;

  const shippingInsideFee = Number(settings.shippingInsideDhaka) || 70;
  const shippingOutsideFee = Number(settings.shippingOutsideDhaka) || 130;
  const isFreeShipping = Boolean(selectedBundle?.free_delivery || bundleEffectivePrice >= 2500);
  const deliveryFee = isFreeShipping
    ? 0
    : shippingZone === "Inside Dhaka"
    ? shippingInsideFee
    : shippingOutsideFee;
  const total = Math.max(bundleEffectivePrice + deliveryFee, 0);

  // Analytics: ViewContent once
  const hasTrackedViewRef = useRef(false);
  useEffect(() => {
    if (!hasTrackedViewRef.current) {
      hasTrackedViewRef.current = true;
      trackClientEvent("view_item", {
        value: unitPrice,
        items: [
          {
            item_id: page.product_id || page.slug || page.id,
            item_name: resolved.name,
            price: unitPrice,
            quantity: 1,
            item_brand: brandShort,
            item_variant: selectedVariant?.name || "Black",
          },
        ],
      });
    }
  }, [unitPrice, page, resolved.name, selectedVariant]);

  const hasInitiatedRef = useRef(false);
  const triggerInitiateCheckout = () => {
    if (!hasInitiatedRef.current) {
      hasInitiatedRef.current = true;
      trackClientEvent("begin_checkout", {
        value: bundleEffectivePrice,
        items: [
          {
            item_id: page.product_id || page.slug || page.id,
            item_name: resolved.name,
            item_brand: brandShort,
            item_variant: selectedVariant?.name || "Black",
            price: bundleEffectivePrice,
            quantity: selectedBundle?.quantity || quantity,
          },
        ],
      });
    }
  };

  const handleShippingZoneChange = (zone: "Inside Dhaka" | "Outside Dhaka") => {
    setShippingZone(zone);
    triggerInitiateCheckout();
    trackClientEvent("add_shipping_info", {
      value: bundleEffectivePrice,
      shipping_zone: zone,
      items: [
        {
          item_id: page.product_id || page.slug || page.id,
          item_name: resolved.name,
          item_brand: brandShort,
          item_variant: selectedVariant?.name || "Black",
          price: bundleEffectivePrice,
          quantity: selectedBundle?.quantity || quantity,
        },
      ],
    });
  };

  const scrollToSection = (id: string, variantIdOverride?: string) => {
    if (variantIdOverride) {
      setSelectedVariantId(variantIdOverride);
    }
    if (id === "order-form-section") {
      triggerInitiateCheckout();
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // BD Phone validation (11-digit 01XXXXXXXXX)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, "");
    if (raw.startsWith("8801")) raw = raw.slice(2);
    if (raw.startsWith("1") && raw.length <= 10) raw = "0" + raw;
    if (raw.length === 1 && raw !== "0") raw = "0";
    if (raw.length >= 2 && !raw.startsWith("01")) {
      raw = "01" + raw.replace(/^0+/, "").replace(/^1+/, "");
    }
    const cleaned = raw.slice(0, 11);
    setPhone(cleaned);

    if (cleaned.length === 11) {
      if (/^01[3-9]\d{8}$/.test(cleaned)) {
        setPhoneError("");
      } else {
        setPhoneError("সঠিক বাংলাদেশি মোবাইল অপারেটর নাম্বার দিন (যেমন: 01712345678)");
      }
    } else if (cleaned.length > 0) {
      setPhoneError(`১১ ডিজিটের মোবাইল নাম্বার দিন (বাকি ${11 - cleaned.length} ডিজিট)`);
    } else {
      setPhoneError("");
    }
  };

  const handlePhoneBlur = () => {
    if (!phone) {
      setPhoneError("মোবাইল নাম্বার আবশ্যক");
    } else if (!isValidBDPhone(phone)) {
      setPhoneError("মোবাইল নাম্বারটি অবশ্যই ০১ দিয়ে শুরু হওয়া ১১ ডিজিটের নাম্বার হতে হবে (যেমন: 01712345678)");
    } else {
      setPhoneError("");
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error("অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন");
      return;
    }
    if (!isValidBDPhone(phone)) {
      setPhoneError("মোবাইল নাম্বারটি অবশ্যই ০১ দিয়ে শুরু হওয়া ১১ ডিজিটের নাম্বার হতে হবে (যেমন: 01712345678)");
      toast.error("সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন");
      return;
    }
    setPhoneError("");
    if (!address.trim() || address.trim().length < 5) {
      toast.error("অনুগ্রহ করে আপনার সম্পূর্ণ ঠিকানা লিখুন");
      return;
    }

    setIsSubmitting(true);
    const chosenColorName = selectedVariant?.name || "Black";
    const bundleQty = selectedBundle?.quantity || quantity || 1;
    const rawBaseName = resolved.db_product_name || resolved.name || "TOPOMAX TW-517 TWS";
    let cleanDbName = `${rawBaseName.trim()} (${chosenColorName})`;
    if (bundleQty > 1) {
      cleanDbName = `${cleanDbName} - ${bundleQty} Pcs Combo`;
    }

    const unitItemPrice =
      bundleQty > 1 ? Number((bundleEffectivePrice / bundleQty).toFixed(2)) : bundleEffectivePrice;

    const noteParts = [
      `Color: ${chosenColorName}`,
      selectedBundle ? `Package: ${selectedBundle.title}` : null,
      note.trim() || null,
    ].filter(Boolean);

    const cartItems = [
      {
        productId: page.product_id || page.slug || page.id,
        slug: resolved.baseProduct?.slug || page.slug || page.id,
        name: cleanDbName,
        db_product_name: cleanDbName,
        price: unitItemPrice,
        variantId: selectedVariant?.id || "standard",
        variantName: chosenColorName,
        image: selectedVariant?.image || activeImage || resolved.primaryImage,
        quantity: bundleQty,
      },
    ];

    try {
      const getCookie = (cname: string) => {
        if (typeof document === "undefined") return undefined;
        const m = document.cookie.match(new RegExp("(^|;\\s*)" + cname + "=([^;]*)"));
        return m ? decodeURIComponent(m[2]) : undefined;
      };
      const ttclid =
        getCookie("_ttclid") ||
        (typeof window !== "undefined" ? sessionStorage.getItem("ttclid") : undefined);
      const storedTraffic =
        typeof window !== "undefined"
          ? sessionStorage.getItem("traffic_source") || localStorage.getItem("traffic_source")
          : undefined;
      const trafficSource =
        storedTraffic || getCookie("traffic_source") || (ttclid ? "TikTok" : undefined);

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          shipping_zone: shippingZone,
          subtotal: bundleEffectivePrice,
          delivery_fee: deliveryFee,
          free_shipping: isFreeShipping,
          db_product_name: cleanDbName,
          note: noteParts.join(" | "),
          items: cartItems,
          ttclid,
          traffic_source: trafficSource,
          source:
            trafficSource === "TikTok"
              ? "TikTok"
              : `Landing Page: ${page.title || page.slug || page.id}`,
          lp_slug: page.slug || page.id,
        }),
      });

      const data = await res.json();
      if (data.success && data.orderId) {
        const pendingOrder = {
          orderId: data.orderId,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          shippingZone,
          subtotal: bundleEffectivePrice,
          deliveryFee,
          discount: 0,
          total,
          items: cartItems,
        };
        try {
          sessionStorage.setItem("canvasbag_pending_order", JSON.stringify(pendingOrder));
        } catch {}
        toast.success("আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে!");
        router.push(`/order/success/${data.orderId}`);
      } else {
        toast.error(data.error || "অর্ডার প্রক্রিয়া করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("[LP Checkout Error]", err);
      toast.error("অর্ডার সম্পন্ন করা সম্ভব হয়নি। সংযোগ পরীক্ষা করুন।");
      setIsSubmitting(false);
    }
  };

  // WhatsApp direct order URL with selected color
  const buildWhatsAppUrl = () => {
    const waNumber = resolved.whatsapp.replace(/\D/g, "");
    const cleanPhone = waNumber.startsWith("88") ? waNumber : `88${waNumber}`;
    let msg = `আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:\n`;
    msg += `🎧 পণ্য: ${resolved.name}\n`;
    msg += `🎨 কালার: ${selectedVariant?.name || "Black"}\n`;
    if (selectedBundle) msg += `📦 প্যাকেজ: ${selectedBundle.title}\n`;
    msg += `🚚 ডেলিভারি: ${shippingZone === "Inside Dhaka" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"}\n`;
    msg += `💰 সর্বমোট: ${formatBDT(total)}\n`;
    if (name.trim()) msg += `👤 নাম: ${name.trim()}\n`;
    if (phone.trim()) msg += `📞 মোবাইল: ${phone.trim()}\n`;
    if (address.trim()) msg += `📍 ঠিকানা: ${address.trim()}`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  const isSectionEnabled = (type: string) => {
    if (!page.sections || page.sections.length === 0) return true;
    const found = page.sections.find((s) => s.type === type);
    return found ? found.enabled : true;
  };

  const getColorSwatch = (vName: string, idx: number) => {
    const lower = vName.toLowerCase();
    if (lower.includes("black")) return "#231F20";
    if (lower.includes("white") || lower.includes("pearl") || lower.includes("silver")) return "#FAF8F5";
    if (lower.includes("blue")) return "#1D4ED8";
    if (lower.includes("red") || lower.includes("maroon")) return "#A91F25";
    return idx === 0 ? "#231F20" : "#FAF8F5";
  };

  const getBenefitIcon = (iconName?: string) => {
    switch (iconName) {
      case "Bluetooth":
        return <Bluetooth className="w-5 h-5 stroke-[1.8]" />;
      case "BatteryCharging":
        return <BatteryCharging className="w-5 h-5 stroke-[1.8]" />;
      case "Volume2":
        return <Volume2 className="w-5 h-5 stroke-[1.8]" />;
      case "Feather":
        return <Feather className="w-5 h-5 stroke-[1.8]" />;
      case "Headphones":
        return <Headphones className="w-5 h-5 stroke-[1.8]" />;
      case "Zap":
        return <Zap className="w-5 h-5 stroke-[1.8]" />;
      default:
        return <ShieldCheck className="w-5 h-5 stroke-[1.8]" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5EC] text-[#302B29] font-hind-siliguri selection:bg-[#A91F25] selection:text-white pb-24 sm:pb-0">
      {/* 1. SUBTLE TOP ANNOUNCEMENT BAR */}
      {isSectionEnabled("top_marquee") && (
        <div className="bg-[#861A20] text-[#F8F5EC] py-2 px-4 text-center text-[11px] sm:text-xs font-semibold tracking-wide border-b border-[#D8AE61]/30">
          <p className="max-w-5xl mx-auto truncate sm:whitespace-normal">{resolved.marqueeText}</p>
        </div>
      )}

      {/* 2. ELEGANT CREAM STICKY HEADER */}
      {isSectionEnabled("navbar") && (
        <header className="sticky top-0 z-40 bg-[#F8F5EC]/95 backdrop-blur-md border-b border-[#EAE2D3]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="relative w-9 h-9 rounded-full bg-white border border-[#EAE2D3] p-1 overflow-hidden shadow-2xs">
                <Image
                  src="/brand/logo.webp"
                  alt="CanvasBag Bangladesh"
                  fill
                  sizes="36px"
                  className="object-contain p-1"
                />
              </div>
              <div className="leading-tight">
                <span className="font-outfit font-bold text-sm sm:text-base tracking-tight text-[#A91F25] block">
                  CanvasBag
                </span>
                <span className="text-[10px] font-medium text-[#827970] block">
                  {brandShort} Official Store
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#302B29]">
              <button
                type="button"
                onClick={() => scrollToSection("features-section")}
                className="hover:text-[#A91F25] transition-colors cursor-pointer"
              >
                কালেকশন
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("specs-section")}
                className="hover:text-[#A91F25] transition-colors cursor-pointer"
              >
                বিস্তারিত
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("reviews-section")}
                className="hover:text-[#A91F25] transition-colors cursor-pointer"
              >
                রিভিউ
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("delivery-section")}
                className="hover:text-[#A91F25] transition-colors cursor-pointer"
              >
                ডেলিভারি
              </button>
            </nav>

            <div className="flex items-center gap-2.5">
              <a
                href={`tel:${resolved.phone}`}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#302B29] hover:text-[#A91F25] px-3 py-1.5 rounded-full border border-[#EAE2D3] bg-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#A91F25]" />
                <span>{resolved.phone}</span>
              </a>
              <button
                type="button"
                onClick={() => scrollToSection("order-form-section")}
                className="bg-[#A91F25] hover:bg-[#861A20] text-white text-xs font-bold px-4 sm:px-5 py-2 rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>অর্ডার করুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* 3. CENTERED EDITORIAL HERO SECTION WITH GOLDEN RAYS */}
      {isSectionEnabled("hero") && (
        <section className="pt-8 sm:pt-12 pb-10 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            {/* Centered Brand Identity & Burgundy Headline */}
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-7 sm:mb-9">
              <div className="inline-flex flex-col items-center gap-1.5">
                <div className="relative w-12 h-12 rounded-full bg-white border border-[#D8AE61]/60 p-1.5 shadow-xs">
                  <Image
                    src="/brand/logo.webp"
                    alt="CanvasBag"
                    fill
                    sizes="48px"
                    className="object-contain p-1.5"
                  />
                </div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#827970]">
                  {brandShort} • অরিজিনাল ওয়্যারলেস কালেকশন
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold text-[#A91F25] leading-[1.22] tracking-tight">
                {resolved.hookHeadline}
              </h1>

              <p className="text-sm sm:text-base text-[#827970] leading-relaxed max-w-xl mx-auto">
                {resolved.subheadline}
              </p>
            </div>

            {/* Framed Hero Promotional Stage with Golden Sunburst Rays */}
            <div className="rounded-[24px] bg-[#FFFFFF] border border-[#EAE2D3] shadow-[0_14px_45px_rgba(48,43,41,0.06)] overflow-hidden">
              {/* Upper Golden-Ray Canvas */}
              <div className="relative bg-[#F3EFE4] px-4 sm:px-10 pt-8 sm:pt-10 pb-8 overflow-hidden flex flex-col items-center">
                {/* Subtle Golden Decorative Sunburst Rays */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 800 560"
                  fill="none"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <g stroke="#D8AE61" strokeWidth="1.25" strokeOpacity="0.65">
                    <line x1="400" y1="280" x2="0" y2="20" />
                    <line x1="400" y1="280" x2="0" y2="140" />
                    <line x1="400" y1="280" x2="0" y2="280" />
                    <line x1="400" y1="280" x2="0" y2="420" />
                    <line x1="400" y1="280" x2="0" y2="540" />
                    <line x1="400" y1="280" x2="180" y2="0" />
                    <line x1="400" y1="280" x2="620" y2="0" />
                    <line x1="400" y1="280" x2="800" y2="20" />
                    <line x1="400" y1="280" x2="800" y2="140" />
                    <line x1="400" y1="280" x2="800" y2="280" />
                    <line x1="400" y1="280" x2="800" y2="420" />
                    <line x1="400" y1="280" x2="800" y2="540" />
                    <line x1="400" y1="280" x2="200" y2="560" />
                    <line x1="400" y1="280" x2="600" y2="560" />
                  </g>
                </svg>

                {/* Top-Left Deep Burgundy Promotional Badge */}
                {discountPercent > 0 && (
                  <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 bg-[#A91F25] text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shadow-md border border-[#D8AE61]/40">
                    {discountPercent}% ছাড়
                  </div>
                )}

                {/* Top-Right Active Color Tag */}
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 bg-white/95 backdrop-blur-xs text-[#302B29] text-xs font-bold px-3 py-1.5 rounded-full border border-[#EAE2D3] shadow-2xs flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#302B29]/25"
                    style={{
                      backgroundColor: getColorSwatch(selectedVariant?.name || "Black", 0),
                    }}
                  />
                  <span>কালার: {selectedVariant?.name || "Black"}</span>
                </div>

                {/* Centered 4:5 Hero Product Visual (Zero Cropping + Subtle 3D Hover) */}
                <div
                  className="relative z-10 w-full max-w-[390px] sm:max-w-[430px]"
                  style={{ perspective: "1100px" }}
                  onMouseEnter={() => setIsHoveringHero(true)}
                  onMouseMove={handleHeroTilt}
                  onMouseLeave={resetHeroTilt}
                >
                  <div
                    className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-white border-2 border-[#D8AE61]/45 shadow-[0_22px_55px_rgba(48,43,41,0.18)] transition-transform duration-200 ease-out motion-reduce:transition-none will-change-transform"
                    style={{
                      transform: isHoveringHero
                        ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.015, 1.015, 1.015)`
                        : "rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
                    }}
                  >
                    <Image
                      src={safeImageSrc(activeImage)}
                      alt={`${resolved.name} - ${selectedVariant?.name || "Black"}`}
                      fill
                      priority
                      quality={95}
                      sizes="(max-width: 768px) 92vw, 430px"
                      className="object-cover transition-opacity duration-300"
                    />
                  </div>
                </div>

                {/* Gallery Thumbnails Strip */}
                {resolved.galleryImages.length > 1 && (
                  <div className="relative z-10 mt-6 flex items-center justify-center gap-2.5 flex-wrap">
                    {resolved.galleryImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImage(img)}
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 bg-white transition-all cursor-pointer ${
                          activeImage === img
                            ? "border-[#A91F25] ring-2 ring-[#D8AE61]/50 scale-105 shadow-sm"
                            : "border-[#EAE2D3] opacity-80 hover:opacity-100 hover:border-[#D8AE61]"
                        }`}
                      >
                        <Image
                          src={safeImageSrc(img)}
                          alt={`${brandShort} View ${idx + 1}`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Lower White Bar: Color Switcher + Price + Burgundy CTA */}
              <div className="bg-white p-5 sm:p-7 border-t border-[#EAE2D3] space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Color Variant Switcher */}
                  {resolved.variants.length > 1 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#827970]">
                        পছন্দের কালার সিলেক্ট করুন:{" "}
                        <span className="text-[#A91F25] font-extrabold">
                          {selectedVariant?.name}
                        </span>
                      </p>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {resolved.variants.map((v, idx) => {
                          const isSelected = selectedVariantId === v.id;
                          const swatch = getColorSwatch(v.name, idx);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedVariantId(v.id)}
                              className={`flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full border transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#A91F25] bg-[#A91F25]/[0.06] text-[#A91F25] shadow-2xs"
                                  : "border-[#EAE2D3] bg-[#F8F5EC]/60 hover:border-[#D8AE61] text-[#302B29]"
                              }`}
                            >
                              {v.image && (
                                <span className="relative w-7 h-7 rounded-full overflow-hidden border border-[#EAE2D3] flex-shrink-0">
                                  <Image
                                    src={safeImageSrc(v.image)}
                                    alt={v.name}
                                    fill
                                    sizes="28px"
                                    className="object-cover"
                                  />
                                </span>
                              )}
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#302B29]/25 flex-shrink-0"
                                style={{ backgroundColor: swatch }}
                              />
                              <span className="text-xs sm:text-sm font-bold">{v.name}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#A91F25]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Price & Primary Burgundy Pill CTA */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-3xl font-extrabold text-[#A91F25] font-outfit">
                        {formatBDT(unitPrice)}
                      </span>
                      {comparePrice > unitPrice && (
                        <span className="text-sm text-[#827970] line-through font-semibold">
                          {formatBDT(comparePrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollToSection("order-form-section")}
                      className="bg-[#A91F25] hover:bg-[#861A20] text-white font-bold text-sm px-7 py-3.5 rounded-full shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <span>এখনি অর্ডার করুন</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Key Highlights Strip */}
                {resolved.heroBullets && resolved.heroBullets.length > 0 && (
                  <div className="pt-4 border-t border-[#EAE2D3]/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {resolved.heroBullets.map((b, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-xs font-semibold text-[#302B29]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#A91F25] flex-shrink-0 stroke-[2]" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. URGENCY COUNTDOWN & TRUST BAR */}
      {isSectionEnabled("urgency_timer") && (
        <section className="pb-10 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto rounded-2xl bg-white border border-[#EAE2D3] p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-10 h-10 rounded-full bg-[#F8F5EC] border border-[#D8AE61]/60 text-[#A91F25] flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#302B29]">
                  {resolved.urgencyText || "স্পেশাল ডিসকাউন্ট অফার শেষ হতে বাকি"}
                </p>
                <p className="text-xs text-[#827970]">
                  সীমিত স্টক — মাত্র{" "}
                  <span className="text-[#A91F25] font-bold">{resolved.stockLeft}</span> টি ইউনিট
                  বাকি আছে
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-outfit">
              {[
                { label: "ঘণ্টা", val: String(timeLeft.hours).padStart(2, "0") },
                { label: "মিনিট", val: String(timeLeft.minutes).padStart(2, "0") },
                { label: "সেকেন্ড", val: String(timeLeft.seconds).padStart(2, "0") },
              ].map((t, i) => (
                <div
                  key={i}
                  className="min-w-[58px] px-2.5 py-2 rounded-xl bg-[#F8F5EC] border border-[#EAE2D3] text-center"
                >
                  <span className="text-lg font-extrabold text-[#A91F25] block leading-none">
                    {t.val}
                  </span>
                  <span className="text-[10px] font-semibold text-[#827970] mt-1 block">
                    {t.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 5. COLOR EDITIONS / PRODUCT SHOWCASE CARDS (Reference Card Aesthetic) */}
      {isSectionEnabled("features") && resolved.features.length > 0 && (
        <section id="features-section" className="py-12 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#D8AE61]">
                SPECIAL EDITIONS
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#A91F25]">
                {resolved.variants.length > 2
                  ? `${resolved.variants.length}টি আকর্ষণীয় কালার এডিশন`
                  : "দুটি প্রিমিয়াম কালার এডিশন"}
              </h2>
              <p className="text-sm text-[#827970]">
                আপনার রুচি ও স্টাইল অনুযায়ী পছন্দের কালারটি বেছে নিন
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {resolved.features.map((feat, idx) => {
                const matchingVariant = resolved.variants[idx] || resolved.variants[0];
                return (
                  <div
                    key={idx}
                    className="group rounded-[18px] bg-white border border-[#EAE2D3] shadow-[0_8px_30px_rgba(48,43,41,0.05)] hover:shadow-[0_14px_38px_rgba(48,43,41,0.09)] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                  >
                    {feat.image && (
                      <div className="relative aspect-[4/5] w-full bg-[#F3EFE4] overflow-hidden">
                        <Image
                          src={safeImageSrc(feat.image)}
                          alt={feat.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 480px"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                        />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D8AE61]">
                            {matchingVariant?.name || "Edition"}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            ইন স্টক
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#302B29]">
                          {feat.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#827970] leading-relaxed">
                          {feat.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#EAE2D3] flex items-center justify-between gap-3">
                        <div>
                          <span className="text-xl font-extrabold text-[#A91F25] font-outfit block leading-none">
                            {formatBDT(matchingVariant?.price || unitPrice)}
                          </span>
                          {comparePrice > unitPrice && (
                            <span className="text-xs text-[#827970] line-through">
                              {formatBDT(comparePrice)}
                            </span>
                          )}
                        </div>
                        {matchingVariant && (
                          <button
                            type="button"
                            onClick={() => scrollToSection("order-form-section", matchingVariant.id)}
                            className="bg-[#A91F25] hover:bg-[#861A20] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <span>{matchingVariant.name} অর্ডার করুন</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 6. KEY BENEFITS GRID */}
      {isSectionEnabled("benefits") && resolved.benefits.length > 0 && (
        <section className="py-12 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#D8AE61]">
                WHY {brandWatermark}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#A91F25]">
                {resolved.benefitsTitle || "কেন TOPOMAX TW-517 TWS সবার সেরা পছন্দ?"}
              </h2>
              <p className="text-sm text-[#827970]">
                {resolved.benefitsSubtitle ||
                  "মিউজিক, মুভি, ওয়ার্কআউট কিংবা জরুরি ফোন কল — প্রতিটি মুহূর্তে নিখুঁত পারফরম্যান্স"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {resolved.benefits.map((b, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#EAE2D3] p-6 shadow-2xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#F8F5EC] border border-[#D8AE61]/50 text-[#A91F25] flex items-center justify-center mb-4">
                    {getBenefitIcon((b as any).icon)}
                  </div>
                  <h3 className="text-base font-bold text-[#302B29] mb-1.5">{b.title}</h3>
                  <p className="text-xs sm:text-sm text-[#827970] leading-relaxed">
                    {b.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 7. CUSTOMER REVIEWS CAROUSEL (Reference Slider Style) */}
      {isSectionEnabled("reviews") && resolved.reviews.length > 0 && (
        <section id="reviews-section" className="py-12 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto space-y-7">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#D8AE61]">
                CUSTOMER FEEDBACK
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#A91F25]">
                ক্রেতাদের অভিজ্ঞতা ও রিভিউ
              </h2>
              <p className="text-sm text-[#827970]">
                সারাদেশের সন্তুষ্ট ক্রেতাদের ভেরিফাইড মতামত
              </p>
            </div>

            {/* Carousel Controls + Cards */}
            <div className="relative">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {resolved.reviews.map((r, idx) => {
                  const isActive = idx === activeReviewIdx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveReviewIdx(idx)}
                      className={`rounded-2xl bg-white border p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 ${
                        isActive
                          ? "border-[#D8AE61] shadow-[0_12px_35px_rgba(169,31,37,0.08)] scale-[1.01]"
                          : "border-[#EAE2D3] shadow-2xs opacity-90 hover:opacity-100"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex text-[#D8AE61]">
                            {[...Array(r.rating || 5)].map((_, i) => (
                              <Star key={i} className="w-4 h-4 fill-[#D8AE61]" />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold text-[#A91F25] bg-[#A91F25]/8 border border-[#A91F25]/20 px-2.5 py-0.5 rounded-full">
                            ভেরিফাইড ক্রেতা
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#302B29] leading-relaxed">
                          “{r.text}”
                        </p>
                      </div>
                      <div className="pt-3 border-t border-[#EAE2D3] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#302B29]">{r.author}</span>
                        <span className="text-[#827970]">{r.date || "সম্প্রতি"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {reviewCount > 1 && (
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePrevReview}
                    aria-label="Previous review"
                    className="w-9 h-9 rounded-full bg-white border border-[#EAE2D3] hover:border-[#A91F25] text-[#302B29] hover:text-[#A91F25] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {resolved.reviews.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Review ${idx + 1}`}
                        onClick={() => setActiveReviewIdx(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeReviewIdx
                            ? "w-6 bg-[#A91F25]"
                            : "w-2 bg-[#D8AE61]/50 hover:bg-[#D8AE61]"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextReview}
                    aria-label="Next review"
                    className="w-9 h-9 rounded-full bg-white border border-[#EAE2D3] hover:border-[#A91F25] text-[#302B29] hover:text-[#A91F25] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 8. DELIVERY PROCESS & TRUST ILLUSTRATION SECTION (Reference Minimal Line Art Card) */}
      {isSectionEnabled("trust_strip") && (
        <section id="delivery-section" className="py-12 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto rounded-[22px] bg-white border border-[#EAE2D3] shadow-[0_8px_30px_rgba(48,43,41,0.04)] p-6 sm:p-10 text-center space-y-6">
            <DeliveryLineIllustration />

            <div className="space-y-2 max-w-xl mx-auto">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#A91F25]">
                সারাদেশে দ্রুত হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি
              </h2>
              <p className="text-xs sm:text-sm text-[#827970] leading-relaxed">
                অগ্রিম ১ টাকাও দিতে হবে না। পণ্য হাতে পেয়ে চেক করে তারপর ডেলিভারি ম্যানকে মূল্য
                পরিশোধ করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-left">
              {[
                {
                  step: "০১",
                  icon: ShieldCheck,
                  title: "পছন্দের কালার ও অর্ডার",
                  desc: "পছন্দের কালার সিলেক্ট করে মাত্র ৩০ সেকেন্ডে অর্ডার ফর্ম পূরণ করুন।",
                },
                {
                  step: "০২",
                  icon: Truck,
                  title: "দ্রুত কুরিয়ার ডেলিভারি",
                  desc: "ঢাকার ভেতরে ২৪-৪৮ ঘণ্টা এবং সারাদেশে ২-৩ দিনে হোম ডেলিভারি।",
                },
                {
                  step: "০৩",
                  icon: RotateCcw,
                  title: "চেক করে পেমেন্ট ও গ্যারান্টি",
                  desc: "হাতে পেয়ে চেক করে পেমেন্ট করুন; থাকছে ৭ দিনের সহজ রিপ্লেসমেন্ট।",
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#F8F5EC] border border-[#EAE2D3] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-lg bg-white border border-[#D8AE61]/50 text-[#A91F25] flex items-center justify-center">
                      <item.icon className="w-4 h-4 stroke-[1.8]" />
                    </span>
                    <span className="text-xs font-extrabold text-[#D8AE61] font-outfit">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#302B29]">{item.title}</h3>
                  <p className="text-xs text-[#827970] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 9. TECHNICAL SPECIFICATIONS */}
      {isSectionEnabled("specs") && resolved.specs.length > 0 && (
        <section id="specs-section" className="py-12 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto rounded-[22px] bg-white border border-[#EAE2D3] p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE2D3] pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#A91F25]">
                  {resolved.specsTitle || "টেকনিক্যাল স্পেসিফিকেশন"}
                </h2>
                <p className="text-xs text-[#827970] mt-0.5">
                  {resolved.specsSubtitle || "TOPOMAX TW-517 TWS Wireless Earbuds — সম্পূর্ণ বিবরণ"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A91F25] bg-[#F8F5EC] border border-[#D8AE61]/50 px-3 py-1.5 rounded-full w-max">
                <Box className="w-3.5 h-3.5" />
                <span>ইয়ারবাড + কেস + Type-C কেবল + ম্যানুয়াল</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {resolved.specs.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#F8F5EC]/80 border border-[#EAE2D3]"
                >
                  <span className="text-xs font-semibold text-[#827970]">{s.key}</span>
                  <span className="text-xs sm:text-sm font-bold text-[#302B29] text-right">
                    {s.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. FAQ ACCORDION */}
      {isSectionEnabled("faq") && resolved.faqs.length > 0 && (
        <section className="py-10 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto space-y-3.5">
            <h2 className="text-2xl font-extrabold text-[#A91F25] text-center mb-6">
              সাধারণ জিজ্ঞাসা (FAQ)
            </h2>
            {resolved.faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#EAE2D3] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#302B29]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#A91F25] flex-shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm text-[#827970] leading-relaxed border-t border-[#EAE2D3]/70 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <GoldenSectionDivider />

      {/* 11. CASH ON DELIVERY ORDER FORM */}
      {isSectionEnabled("order_form") && (
        <section id="order-form-section" className="py-12 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto rounded-[24px] bg-white border border-[#EAE2D3] shadow-[0_14px_45px_rgba(48,43,41,0.06)] p-5 sm:p-8 lg:p-10">
            <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A91F25] bg-[#F8F5EC] border border-[#D8AE61]/60 px-3.5 py-1 rounded-full">
                <Lock className="w-3.5 h-3.5" />
                <span>অগ্রিম ১ টাকাও দিতে হবে না • ক্যাশ অন ডেলিভারি</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#A91F25]">
                অর্ডার ফর্ম
              </h2>
              <p className="text-xs sm:text-sm text-[#827970]">
                পছন্দের প্যাকেজ ও কালার সিলেক্ট করে নিচের তথ্য পূরণ করুন
              </p>
            </div>

            <form onSubmit={handleCheckoutSubmit}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* LEFT COLUMN: Package, Color Variant & Delivery Inputs */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Step 1: Package Selection */}
                  {resolved.bundles.length > 0 && (
                    <div className="space-y-3">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#A91F25] flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#A91F25] text-white flex items-center justify-center text-[11px] font-bold">
                          ১
                        </span>
                        <span>প্যাকেজ নির্বাচন করুন:</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {resolved.bundles.map((b) => {
                          const isSelected = selectedBundleId === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleSelectBundle(b.id)}
                              className={`relative p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#A91F25] bg-[#A91F25]/[0.04] ring-1 ring-[#A91F25]"
                                  : "border-[#EAE2D3] bg-[#F8F5EC]/50 hover:border-[#D8AE61]"
                              }`}
                            >
                              {b.is_popular && (
                                <span className="absolute -top-2.5 right-3 bg-[#A91F25] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-[#D8AE61]/50">
                                  বেস্ট ভ্যালু
                                </span>
                              )}
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[#302B29]">{b.title}</p>
                                  {b.subtitle && (
                                    <p className="text-[11px] text-[#827970] mt-0.5">{b.subtitle}</p>
                                  )}
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <p className="text-base font-extrabold text-[#A91F25] font-outfit">
                                    {formatBDT(b.price)}
                                  </p>
                                  {b.compare_at_price && b.compare_at_price > b.price && (
                                    <p className="text-[11px] text-[#827970] line-through">
                                      {formatBDT(b.compare_at_price)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 2: Color Variant Selector */}
                  {resolved.variants.length > 1 && (
                    <div className="space-y-3">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#A91F25] flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#A91F25] text-white flex items-center justify-center text-[11px] font-bold">
                          ২
                        </span>
                        <span>পছন্দের কালার সিলেক্ট করুন:</span>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {resolved.variants.map((v, idx) => {
                          const isSelected = selectedVariantId === v.id;
                          const swatch = getColorSwatch(v.name, idx);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedVariantId(v.id)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                                isSelected
                                  ? "border-[#A91F25] bg-[#A91F25]/[0.05] ring-1 ring-[#A91F25]"
                                  : "border-[#EAE2D3] bg-[#F8F5EC]/50 hover:border-[#D8AE61]"
                              }`}
                            >
                              {v.image && (
                                <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-[#EAE2D3] bg-white">
                                  <Image
                                    src={safeImageSrc(v.image)}
                                    alt={v.name}
                                    fill
                                    sizes="48px"
                                    className="object-cover"
                                  />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="w-3 h-3 rounded-full border border-[#302B29]/25 flex-shrink-0"
                                    style={{ backgroundColor: swatch }}
                                  />
                                  <p className="text-sm font-bold text-[#302B29] truncate">
                                    {v.name}
                                  </p>
                                </div>
                                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                                  ইন স্টক
                                </p>
                              </div>
                              {isSelected && (
                                <span className="w-5 h-5 rounded-full bg-[#A91F25] text-white flex items-center justify-center flex-shrink-0">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Delivery Details */}
                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#A91F25] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#A91F25] text-white flex items-center justify-center text-[11px] font-bold">
                        ৩
                      </span>
                      <span>আপনার ডেলিভারি তথ্য দিন:</span>
                    </label>

                    <div>
                      <label className="block text-xs font-semibold text-[#302B29] mb-1.5">
                        আপনার সম্পূর্ণ নাম *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onFocus={triggerInitiateCheckout}
                        placeholder="আপনার নাম লিখুন"
                        className="w-full h-12 px-4 rounded-xl bg-[#F8F5EC]/60 border border-[#EAE2D3] text-sm font-medium text-[#302B29] placeholder:text-[#827970]/70 outline-none focus:border-[#A91F25] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#302B29] mb-1.5">
                        মোবাইল নাম্বার (১১ ডিজিট) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={handlePhoneChange}
                        onBlur={handlePhoneBlur}
                        onFocus={triggerInitiateCheckout}
                        placeholder="01XXXXXXXXX"
                        className={`w-full h-12 px-4 rounded-xl bg-[#F8F5EC]/60 border text-sm font-medium text-[#302B29] placeholder:text-[#827970]/70 outline-none focus:bg-white transition-colors ${
                          phoneError
                            ? "border-red-500 focus:border-red-600"
                            : "border-[#EAE2D3] focus:border-[#A91F25]"
                        }`}
                      />
                      {phoneError && (
                        <p className="text-xs font-semibold text-red-600 mt-1.5 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>{phoneError}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#302B29] mb-1.5">
                        সম্পূর্ণ ঠিকানা (বাসা/রোড, এলাকা, থানা, জেলা) *
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        onFocus={triggerInitiateCheckout}
                        placeholder="উদাহরণ: বাসা ১২, রোড ৫, ধানমন্ডি, ঢাকা"
                        className="w-full p-3.5 rounded-xl bg-[#F8F5EC]/60 border border-[#EAE2D3] text-sm font-medium text-[#302B29] placeholder:text-[#827970]/70 outline-none focus:border-[#A91F25] focus:bg-white resize-none transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleShippingZoneChange("Inside Dhaka")}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                          shippingZone === "Inside Dhaka"
                            ? "border-[#A91F25] bg-[#A91F25]/[0.05]"
                            : "border-[#EAE2D3] bg-[#F8F5EC]/50 hover:border-[#D8AE61]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#302B29]">ঢাকার ভেতরে</p>
                        <p className="text-xs font-bold text-[#A91F25] mt-0.5">
                          {isFreeShipping ? "ফ্রি ডেলিভারি" : formatBDT(shippingInsideFee)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShippingZoneChange("Outside Dhaka")}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                          shippingZone === "Outside Dhaka"
                            ? "border-[#A91F25] bg-[#A91F25]/[0.05]"
                            : "border-[#EAE2D3] bg-[#F8F5EC]/50 hover:border-[#D8AE61]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#302B29]">ঢাকার বাইরে</p>
                        <p className="text-xs font-bold text-[#A91F25] mt-0.5">
                          {isFreeShipping ? "ফ্রি ডেলিভারি" : formatBDT(shippingOutsideFee)}
                        </p>
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#827970] mb-1.5">
                        অতিরিক্ত নোট (ঐচ্ছিক — ২ পিস কম্বোতে ভিন্ন কালার চাইলে লিখুন)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="যেমন: ১টি Black + ১টি White দিবেন"
                        className="w-full h-11 px-4 rounded-xl bg-[#F8F5EC]/60 border border-[#EAE2D3] text-xs font-medium text-[#302B29] placeholder:text-[#827970]/70 outline-none focus:border-[#A91F25] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Sticky Order Summary */}
                <div className="lg:col-span-5 lg:sticky lg:top-24">
                  <div className="rounded-2xl bg-[#F8F5EC] border border-[#EAE2D3] p-5 sm:p-6 space-y-5">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#A91F25] border-b border-[#EAE2D3] pb-3">
                      অর্ডার সামারি
                    </h3>

                    <div className="flex items-center gap-3.5">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#D8AE61]/60 bg-white flex-shrink-0">
                        <Image
                          src={safeImageSrc(selectedVariant?.image || activeImage)}
                          alt={selectedVariant?.name || resolved.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#302B29] line-clamp-1">
                          {resolved.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="inline-flex items-center text-[11px] font-bold bg-white text-[#A91F25] border border-[#A91F25]/25 px-2.5 py-0.5 rounded-full">
                            কালার: {selectedVariant?.name || "Black"}
                          </span>
                          <span className="text-[11px] font-semibold text-[#827970]">
                            পরিমাণ: {selectedBundle?.quantity || quantity} টি
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-[#EAE2D3] text-xs sm:text-sm">
                      <div className="flex justify-between text-[#827970]">
                        <span>প্রোডাক্ট মূল্য</span>
                        <span className="font-bold text-[#302B29]">
                          {formatBDT(bundleEffectivePrice)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#827970]">
                        <span>
                          ডেলিভারি চার্জ (
                          {shippingZone === "Inside Dhaka" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"})
                        </span>
                        <span className="font-bold text-emerald-700">
                          {deliveryFee === 0 ? "ফ্রি!" : formatBDT(deliveryFee)}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline pt-3 border-t border-[#EAE2D3]">
                        <span className="text-sm font-bold text-[#302B29]">সর্বমোট পরিশোধযোগ্য</span>
                        <span className="text-2xl font-extrabold text-[#A91F25] font-outfit">
                          {formatBDT(total)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-4 px-5 rounded-full bg-[#A91F25] hover:bg-[#861A20] text-white font-bold text-sm sm:text-base shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all active:scale-[0.98]"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>অর্ডার কনফার্ম হচ্ছে...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>অর্ডার কনফার্ম করুন ({formatBDT(total)})</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 rounded-full bg-white hover:bg-[#F3EFE4] border border-[#EAE2D3] text-[#302B29] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#16a34a]" />
                      <span>হোয়াটসঅ্যাপে অর্ডার করুন ({selectedVariant?.name || "Black"})</span>
                    </a>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* 12. DEEP BURGUNDY EDITORIAL FOOTER WITH OVERSIZED WATERMARK */}
      {isSectionEnabled("footer") && (
        <footer className="relative bg-[#861A20] text-[#F8F5EC] pt-12 pb-10 px-4 sm:px-6 overflow-hidden border-t-2 border-[#D8AE61]/40">
          <div className="relative z-10 max-w-5xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-[#F8F5EC]/15 pb-6 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="font-outfit font-extrabold text-base text-white">
                  CanvasBag Bangladesh
                </span>
                <span className="text-[#D8AE61]">•</span>
                <span className="text-[#F8F5EC]/80">{brandShort} Official</span>
              </div>
              <div className="flex items-center gap-4 text-[#F8F5EC]/85">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D8AE61]" />
                  ধানমন্ডি, ঢাকা, বাংলাদেশ
                </span>
              </div>
            </div>

            {/* Centered Help / Contact Pill Buttons (Reference Footer Style) */}
            <div className="text-center space-y-4">
              <h3 className="text-lg sm:text-xl font-bold text-white">
                যেকোনো প্রয়োজনে সরাসরি যোগাযোগ করুন
              </h3>
              <p className="text-xs text-[#F8F5EC]/75">
                সকাল ১০টা থেকে রাত ৯টা পর্যন্ত আমাদের কাস্টমার সাপোর্ট টিম আপনার পাশে আছে
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href={`tel:${resolved.phone}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#861A20] hover:bg-[#F8F5EC] font-bold text-xs sm:text-sm shadow-sm transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#A91F25]" />
                  <span>কল করুন: {resolved.phone}</span>
                </a>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#861A20] hover:bg-[#F8F5EC] font-bold text-xs sm:text-sm shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#16a34a]" />
                  <span>হোয়াটসঅ্যাপ সাপোর্ট</span>
                </a>
              </div>
            </div>

            {/* Oversized Subtle Decorative Watermark Typography */}
            <div
              aria-hidden="true"
              className="select-none pointer-events-none text-center font-outfit font-black tracking-tighter text-[56px] sm:text-[96px] md:text-[128px] leading-none text-[#F8F5EC]/[0.09] py-2"
            >
              {brandWatermark}
            </div>

            <div className="text-center text-[11px] text-[#F8F5EC]/70 border-t border-[#F8F5EC]/15 pt-5">
              © {new Date().getFullYear()} CanvasBag Bangladesh. সর্বস্বত্ব সংরক্ষিত।
            </div>
          </div>
        </footer>
      )}

      {/* FLOATING WHATSAPP CONTACT BUTTON (Desktop) */}
      <a
        href={buildWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support"
        className="hidden sm:flex fixed bottom-6 right-6 z-40 items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-xs px-4 py-3 rounded-full shadow-lg transition-transform hover:scale-105"
      >
        <MessageCircle className="w-4 h-4" />
        <span>WhatsApp</span>
      </a>

      {/* STICKY MOBILE BOTTOM BAR */}
      {showMobileBar && (
        <div className="fixed bottom-0 inset-x-0 z-50 sm:hidden bg-[#F8F5EC]/95 backdrop-blur-md border-t border-[#EAE2D3] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-6px_20px_rgba(48,43,41,0.08)]">
          <div>
            <p className="text-[11px] font-bold text-[#827970]">
              কালার: <span className="text-[#A91F25]">{selectedVariant?.name || "Black"}</span>
            </p>
            <p className="text-lg font-extrabold text-[#A91F25] font-outfit leading-none">
              {formatBDT(unitPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => scrollToSection("order-form-section")}
            className="px-5 py-2.5 rounded-full bg-[#A91F25] hover:bg-[#861A20] text-white font-bold text-xs shadow-sm cursor-pointer"
          >
            এখনি অর্ডার করুন
          </button>
        </div>
      )}
    </div>
  );
}
