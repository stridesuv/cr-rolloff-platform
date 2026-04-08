import { NextResponse } from "next/server";
import { getStorefrontCollections, isShopifyConfigured } from "@/lib/shopify";

export async function GET() {
  const collections = await getStorefrontCollections();

  return NextResponse.json({
    source: isShopifyConfigured() ? "shopify" : "demo",
    collections,
  });
}
