import React from "react";
import { supabaseCatalogService } from "@/lib/supabase";
import { CheckoutClient } from "@/components/store/checkout-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseShippingFee(raw: number | string | undefined | null, fallback: number): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export default async function CheckoutPage() {
  const settings = await supabaseCatalogService.getSettings({ forceFresh: true });

  const shippingInsideFee = parseShippingFee(settings.shippingInsideDhaka, 70);
  const shippingOutsideFee = parseShippingFee(settings.shippingOutsideDhaka, 150);

  return (
    <CheckoutClient
      shippingInsideFee={shippingInsideFee}
      shippingOutsideFee={shippingOutsideFee}
      supportPhone={settings.phone || "01942212267"}
    />
  );
}
