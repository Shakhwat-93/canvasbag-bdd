import React from "react";
import { supabaseCatalogService } from "@/lib/supabase";
import { getFreeDeliveryProductIds } from "@/lib/free-delivery";
import { CheckoutClient } from "@/components/store/checkout-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseShippingFee(raw: number | string | undefined | null, fallback: number): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export default async function CheckoutPage() {
  const [settings, products, categories] = await Promise.all([
    supabaseCatalogService.getSettings({ forceFresh: true }),
    supabaseCatalogService.getCatalogProducts({ forceFresh: true }),
    supabaseCatalogService.getCategories({ forceFresh: true }),
  ]);

  const shippingInsideFee = parseShippingFee(settings.shippingInsideDhaka, 70);
  const shippingOutsideFee = parseShippingFee(settings.shippingOutsideDhaka, 150);
  const freeDeliveryProductIds = getFreeDeliveryProductIds(products, categories);

  return (
    <CheckoutClient
      shippingInsideFee={shippingInsideFee}
      shippingOutsideFee={shippingOutsideFee}
      freeDeliveryProductIds={freeDeliveryProductIds}
      supportPhone={settings.phone || "01942212267"}
    />
  );
}
