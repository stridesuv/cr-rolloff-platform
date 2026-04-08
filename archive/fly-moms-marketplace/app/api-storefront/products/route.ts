import { NextResponse } from "next/server";
import { getStorefrontProducts, isShopifyConfigured } from "@/lib/shopify";

export async function GET() {
  const products = await getStorefrontProducts();

  return NextResponse.json({
    source: isShopifyConfigured() ? "shopify" : "demo",
    products,
  });
}
