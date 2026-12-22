import type { CartItem, Category, Product } from "@/lib/types";

export const FREE_SHIPPING_SUBTOTAL_THRESHOLD = 2500;

export function isCategoryFreeDelivery(category?: Partial<Category> | null): boolean {
  if (!category) return false;
  return Boolean(category.freeDelivery || category.free_delivery);
}

/**
 * Determine whether a product qualifies for Free Delivery either directly
 * (product.freeDelivery) or through its primary / additional categories.
 */
export function isProductFreeDelivery(
  product?: Partial<Product> | null,
  categories?: Category[]
): boolean {
  if (!product) return false;
  if (product.freeDelivery || product.free_delivery) return true;

  if (!categories || categories.length === 0) return false;

  const freeCatIds = new Set<string>();
  const freeCatSlugs = new Set<string>();

  for (const cat of categories) {
    if (isCategoryFreeDelivery(cat)) {
      if (cat.id) freeCatIds.add(cat.id);
      if (cat.slug) freeCatSlugs.add(cat.slug.toLowerCase());
    }
  }

  if (freeCatIds.size === 0 && freeCatSlugs.size === 0) return false;

  if (product.categoryId && freeCatIds.has(product.categoryId)) return true;

  const primarySlug = (product.categorySlug || (product as any).category_slug || "").toLowerCase();
  if (primarySlug && freeCatSlugs.has(primarySlug)) return true;

  if (Array.isArray(product.additionalCategorySlugs)) {
    for (const s of product.additionalCategorySlugs) {
      if (typeof s === "string" && freeCatSlugs.has(s.toLowerCase())) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Enrich products array so each product carries its resolved `freeDelivery` flag
 * (including inheritance from category-level Free Delivery).
 */
export function enrichProductsWithFreeDelivery(
  products: Product[],
  categories: Category[]
): Product[] {
  if (!Array.isArray(products) || products.length === 0) return products || [];
  if (!Array.isArray(categories) || categories.length === 0) {
    return products.map((p) => {
      const fd = Boolean(p.freeDelivery || p.free_delivery);
      return fd ? { ...p, freeDelivery: true, free_delivery: true } : p;
    });
  }

  return products.map((p) => {
    const fd = isProductFreeDelivery(p, categories);
    if (fd === Boolean(p.freeDelivery) && fd === Boolean(p.free_delivery)) {
      return p;
    }
    return {
      ...p,
      freeDelivery: fd,
      free_delivery: fd,
    };
  });
}

/**
 * Extract the list of product IDs that currently have Free Delivery enabled
 * (either directly or via their category).
 */
export function getFreeDeliveryProductIds(
  products: Product[],
  categories: Category[]
): string[] {
  const ids: string[] = [];
  for (const p of products) {
    if (p?.id && isProductFreeDelivery(p, categories)) {
      ids.push(p.id);
    }
  }
  return ids;
}

export type FreeDeliveryReason =
  | "none"
  | "all_items_free"
  | "subtotal_threshold"
  | "mixed_cart";

export interface CartShippingEvaluation {
  deliveryFee: number;
  isFreeShipping: boolean;
  reason: FreeDeliveryReason;
  freeItems: CartItem[];
  regularItems: CartItem[];
  isMixedCart: boolean;
}

/**
 * Evaluate cart shipping fee & mixed-cart status consistently across Cart, Checkout, and API.
 *
 * Rules:
 * 1. If subtotal >= 2500 (and > 0) -> Free Delivery (৳0).
 * 2. If ALL items in cart are Free Delivery eligible -> Free Delivery (৳0).
 * 3. If cart has BOTH Free Delivery and Regular items (and subtotal < 2500) ->
 *    Regular delivery charge applies + `isMixedCart = true` so UI shows the separate-order hint.
 * 4. Otherwise -> Regular delivery charge applies.
 */
export function evaluateCartShipping(params: {
  items: CartItem[];
  subtotal: number;
  shippingZone: "Inside Dhaka" | "Outside Dhaka" | string;
  shippingInsideFee: number;
  shippingOutsideFee: number;
  liveFreeDeliveryIds?: Set<string> | string[];
}): CartShippingEvaluation {
  const { items, subtotal, shippingZone, shippingInsideFee, shippingOutsideFee, liveFreeDeliveryIds } =
    params;

  const liveSet =
    liveFreeDeliveryIds instanceof Set
      ? liveFreeDeliveryIds
      : Array.isArray(liveFreeDeliveryIds)
      ? new Set(liveFreeDeliveryIds)
      : null;

  const isItemFree = (item: CartItem): boolean => {
    if (liveSet !== null) {
      return liveSet.has(item.productId);
    }
    return Boolean(item.freeDelivery);
  };

  const freeItems: CartItem[] = [];
  const regularItems: CartItem[] = [];

  for (const item of items) {
    if (isItemFree(item)) {
      freeItems.push(item);
    } else {
      regularItems.push(item);
    }
  }

  const baseZoneFee =
    shippingZone === "Inside Dhaka" || String(shippingZone).toLowerCase().includes("inside")
      ? shippingInsideFee
      : shippingOutsideFee;

  if (items.length === 0 || subtotal <= 0) {
    return {
      deliveryFee: 0,
      isFreeShipping: false,
      reason: "none",
      freeItems,
      regularItems,
      isMixedCart: false,
    };
  }

  // Case 1: All items in cart are Free Delivery eligible
  if (freeItems.length > 0 && regularItems.length === 0) {
    return {
      deliveryFee: 0,
      isFreeShipping: true,
      reason: "all_items_free",
      freeItems,
      regularItems,
      isMixedCart: false,
    };
  }

  // Case 2: Subtotal >= 2500 threshold grants Free Delivery even on mixed/regular carts
  if (subtotal >= FREE_SHIPPING_SUBTOTAL_THRESHOLD) {
    return {
      deliveryFee: 0,
      isFreeShipping: true,
      reason: "subtotal_threshold",
      freeItems,
      regularItems,
      isMixedCart: false,
    };
  }

  // Case 3: Mixed Cart (Free Delivery item + Regular item, subtotal < 2500)
  if (freeItems.length > 0 && regularItems.length > 0) {
    return {
      deliveryFee: baseZoneFee,
      isFreeShipping: false,
      reason: "mixed_cart",
      freeItems,
      regularItems,
      isMixedCart: true,
    };
  }

  // Case 4: Regular cart only
  return {
    deliveryFee: baseZoneFee,
    isFreeShipping: false,
    reason: "none",
    freeItems,
    regularItems,
    isMixedCart: false,
  };
}
