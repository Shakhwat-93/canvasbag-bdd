import type { Product } from "@/lib/types";
import { toBanglaDigits } from "@/lib/format";

export interface ProductSocialProof {
  isTopBestSeller: boolean;
  rating: number;
  soldCount: number;
  happyCustomers: number;
  reviewCount: number;
  soldLabelBn: string;
  happyCustomersLabelBn: string;
  reviewCountLabelBn: string;
  ratingLabel: string;
}

/**
 * Deterministic 32-bit FNV-1a hash so every product gets a unique,
 * stable rating and sold count across SSR & client hydration.
 */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Format an integer with Indian/BD comma grouping in Bengali digits (e.g. 20000 -> "২০,০০০+").
 */
export function formatBanglaCount(num: number, withPlus = true): string {
  const formatted = new Intl.NumberFormat("en-IN").format(Math.max(0, Math.round(num)));
  return `${toBanglaDigits(formatted)}${withPlus ? "+" : ""}`;
}

/**
 * Identify our #1 flagship Money Management product(s).
 */
export function isMoneyManagementProduct(product: Pick<Product, "id" | "name" | "slug" | "categorySlug">): boolean {
  const combined = `${product.name || ""} ${product.slug || ""} ${product.categorySlug || ""}`.toLowerCase();
  return (
    /money[\s\-_]*management/.test(combined) ||
    combined.includes("মানি ম্যানেজমেন্ট") ||
    combined.includes("money-bag")
  );
}

const RATING_POOL = [4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.5, 4.7, 4.6, 4.8, 4.9, 4.4];

/**
 * Computes consistent, varied, high-trust social proof metrics for every product
 * (both existing catalog items and any newly added products automatically).
 *
 * - Money Management Bag (#1 Best Seller): 4.9★ average, 20,000+ pcs sold, 20,000+ happy customers
 * - Other Featured / Best Sellers: 4.5–4.9★ average, 8,200–13,600+ pcs sold
 * - Standard / New Products: 4.3–4.8★ average, 3,400–8,800+ pcs sold
 */
export function getProductSocialProof(
  product: Pick<
    Product,
    "id" | "name" | "slug" | "categorySlug" | "isBestSeller" | "is_best_seller" | "isFeatured" | "is_featured"
  >,
  realApprovedReviewCount = 0
): ProductSocialProof {
  const seed = `${product.id || ""}|${product.slug || ""}|${product.name || ""}`;
  const h1 = hashString(seed);
  const h2 = hashString(`${seed}|sold`);
  const h3 = hashString(`${seed}|reviews`);

  if (isMoneyManagementProduct(product)) {
    const soldCount = 20000;
    const happyCustomers = 20000;
    const baseReviews = 1840 + (h3 % 120);
    const reviewCount = baseReviews + realApprovedReviewCount;

    return {
      isTopBestSeller: true,
      rating: 4.9,
      soldCount,
      happyCustomers,
      reviewCount,
      soldLabelBn: formatBanglaCount(soldCount, true),
      happyCustomersLabelBn: formatBanglaCount(happyCustomers, true),
      reviewCountLabelBn: formatBanglaCount(reviewCount, true),
      ratingLabel: "4.9",
    };
  }

  const isFeaturedOrBest = Boolean(
    product.isBestSeller || product.is_best_seller || product.isFeatured || product.is_featured
  );

  // Pick a varied rating strictly above 4.0 (4.3 – 4.9)
  const rating = RATING_POOL[h1 % RATING_POOL.length];

  // Realistic varied sold volume (rounded to nearest 100, always below 20,000)
  const rawSold = isFeaturedOrBest
    ? 8200 + (h2 % 5500) // 8,200 – 13,600
    : 3400 + (h2 % 5500); // 3,400 – 8,800
  const soldCount = Math.round(rawSold / 100) * 100;

  // Happy customers (~96–98% of sold count, rounded cleanly to nearest 100)
  const happyCustomers = Math.max(
    1000,
    Math.round((soldCount * (0.96 + ((h3 % 3) * 0.01))) / 100) * 100
  );

  // Verified review count (~7% – 10% of sold count + real approved reviews)
  const baseReviews = Math.round((soldCount * (0.07 + ((h3 % 4) * 0.008))) / 10) * 10;
  const reviewCount = baseReviews + realApprovedReviewCount;

  return {
    isTopBestSeller: false,
    rating,
    soldCount,
    happyCustomers,
    reviewCount,
    soldLabelBn: formatBanglaCount(soldCount, true),
    happyCustomersLabelBn: formatBanglaCount(happyCustomers, true),
    reviewCountLabelBn: formatBanglaCount(reviewCount, true),
    ratingLabel: rating.toFixed(1),
  };
}
