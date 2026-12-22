import { NextRequest, NextResponse } from "next/server";
import { isUserAdmin } from "@/lib/admin-auth";
import { getCatalogProducts, getCatalogCategories, supabaseCatalogService } from "@/lib/supabase";
import { syncProductReviews, calculateProductRatingStats } from "@/lib/db";
import { revalidateTag, revalidatePath } from "next/cache";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  if (!(await isUserAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawBody = await req.json();
    const body = rawBody?.product || rawBody || {};
    let {
      id,
      name,
      db_product_name,
      dbProductName,
      slug,
      price,
      compareAtPrice,
      badge,
      categoryId,
      categorySlug,
      categoryName,
      isBestSeller,
      is_best_seller,
      isFeatured,
      is_featured,
      freeDelivery,
      free_delivery,
      status,
      additionalCategorySlugs,
      benefits,
      specs,
      images,
      variants,
      story,
      rating,
      reviewCount,
      reviews,
      created_at,
    } = body;

    // 1. Validation
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      return NextResponse.json({ error: "A valid selling price greater than 0 is required" }, { status: 400 });
    }

    if (!id) {
      id = `prod-${crypto.randomUUID()}`;
    }

    // 2. Slug sanitization & uniqueness check
    if (!slug || !slug.trim()) {
      slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
    } else {
      slug = slug
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
    }

    const existingProducts = await getCatalogProducts({ forceFresh: true });
    const slugConflict = existingProducts.find(
      (p) => p.slug && p.slug.toLowerCase() === slug.toLowerCase() && p.id !== id
    );

    if (slugConflict) {
      return NextResponse.json(
        { error: `The slug "${slug}" is already in use by another product ("${slugConflict.name}"). Please choose a unique slug.` },
        { status: 400 }
      );
    }

    // 3. Category resolution
    if (categoryId && (!categorySlug || !categoryName)) {
      const categories = await getCatalogCategories({ forceFresh: true });
      const cat = categories.find((c) => c.id === categoryId);
      if (cat) {
        categorySlug = cat.slug;
        categoryName = cat.name;
      }
    }

    // 4. Review synchronization
    let computedRating = 5.0;
    let computedReviewCount = 0;

    if (Array.isArray(reviews)) {
      const stats = syncProductReviews(id, name.trim(), reviews);
      computedRating = stats.rating;
      computedReviewCount = stats.reviewCount;
    } else {
      const stats = calculateProductRatingStats(id);
      computedRating = stats.reviewCount > 0 ? stats.rating : (Number(rating) || 5.0);
      computedReviewCount = stats.reviewCount > 0 ? stats.reviewCount : (Number(reviewCount) || 0);
    }

    const effectiveIsBestSeller =
      isBestSeller !== undefined
        ? Boolean(isBestSeller)
        : is_best_seller !== undefined
        ? Boolean(is_best_seller)
        : false;

    const effectiveIsFeatured =
      isFeatured !== undefined
        ? Boolean(isFeatured)
        : is_featured !== undefined
        ? Boolean(is_featured)
        : false;

    const effectiveFreeDelivery =
      freeDelivery !== undefined
        ? Boolean(freeDelivery)
        : free_delivery !== undefined
        ? Boolean(free_delivery)
        : false;

    const effectiveStatus = status === "inactive" || status === "draft" ? status : "active";

    // Format clean images array
    const sanitizedImages: string[] = Array.isArray(images)
      ? images
          .map((img: any) => {
            if (typeof img === "string") return img.trim();
            if (img && typeof img === "object" && img.url) return String(img.url).trim();
            return "";
          })
          .filter(Boolean)
      : [];

    const productData = {
      id,
      name: name.trim(),
      db_product_name: (db_product_name || dbProductName || "").trim() || undefined,
      slug: slug.trim(),
      price: Math.round(numPrice),
      compareAtPrice: compareAtPrice && !isNaN(Number(compareAtPrice)) ? Math.round(Number(compareAtPrice)) : null,
      badge: badge && String(badge).trim() ? String(badge).trim() : null,
      categoryId: categoryId ? String(categoryId).trim() : undefined,
      categorySlug: categorySlug || "everyday-totes",
      categoryName: categoryName || "Everyday Totes",
      isBestSeller: effectiveIsBestSeller,
      is_best_seller: effectiveIsBestSeller,
      isFeatured: effectiveIsFeatured,
      is_featured: effectiveIsFeatured,
      freeDelivery: effectiveFreeDelivery,
      free_delivery: effectiveFreeDelivery,
      status: effectiveStatus,
      additionalCategorySlugs: Array.isArray(additionalCategorySlugs) ? additionalCategorySlugs : [],
      benefits: Array.isArray(benefits) ? benefits.map((b: any) => String(b).trim()).filter(Boolean) : [],
      specs: Array.isArray(specs) ? specs : [],
      images: sanitizedImages,
      variants: Array.isArray(variants) ? variants : [],
      story: story ? String(story).trim() : "",
      rating: computedRating,
      reviewCount: computedReviewCount,
      created_at: created_at || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const savedProduct = await supabaseCatalogService.upsertProduct(id, productData);
    if (!savedProduct) {
      return NextResponse.json({ error: "Failed to save product to catalog" }, { status: 500 });
    }

    // Atomic cache invalidation
    await supabaseCatalogService.revalidateCatalog("products");
    try {
      if (productData.categorySlug) {
        revalidatePath(`/category/${productData.categorySlug}`);
      }
      revalidatePath(`/product/${productData.slug}`);
      revalidatePath("/admin/products");
    } catch (e) {
      // Non-fatal
    }

    return NextResponse.json({ success: true, product: savedProduct }, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    });
  } catch (error: any) {
    console.error("[Product API Error]", error);
    return NextResponse.json({ error: error.message || "Failed to save product" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isUserAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, status, isFeatured, isBestSeller, freeDelivery, free_delivery } = body;

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    const existingProducts = await getCatalogProducts({ forceFresh: true });
    const existing = existingProducts.find((p) => p.id === id);
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const nextStatus =
      status !== undefined
        ? status === "active"
          ? "active"
          : "inactive"
        : existing.status || "active";

    const updatedProduct = {
      ...existing,
      status: nextStatus,
      ...(isFeatured !== undefined
        ? { isFeatured: Boolean(isFeatured), is_featured: Boolean(isFeatured) }
        : {}),
      ...(isBestSeller !== undefined
        ? { isBestSeller: Boolean(isBestSeller), is_best_seller: Boolean(isBestSeller) }
        : {}),
      ...(freeDelivery !== undefined || free_delivery !== undefined
        ? {
            freeDelivery: Boolean(freeDelivery ?? free_delivery),
            free_delivery: Boolean(freeDelivery ?? free_delivery),
          }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const saved = await supabaseCatalogService.upsertProduct(id, updatedProduct);
    if (!saved) {
      return NextResponse.json({ error: "Failed to update product in database" }, { status: 500 });
    }

    // Atomic cache invalidation across all storefront routes
    await supabaseCatalogService.revalidateCatalog("products");
    try {
      if (updatedProduct.categorySlug) {
        revalidatePath(`/category/${updatedProduct.categorySlug}`);
      }
      revalidatePath(`/product/${updatedProduct.slug}`);
      revalidatePath("/admin/products");
      revalidatePath("/");
      revalidatePath("/shop");
    } catch {
      // Non-fatal
    }

    return NextResponse.json(
      { success: true, product: saved },
      {
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
      }
    );
  } catch (error: any) {
    console.error("[Product PATCH API Error]", error);
    return NextResponse.json({ error: error.message || "Failed to update product" }, { status: 500 });
  }
}

