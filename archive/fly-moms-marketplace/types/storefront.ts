export interface StorefrontProduct {
  id: string;
  variantId: string;
  handle: string;
  title: string;
  vendor: string;
  price: string;
  priceAmount?: number;
  currencyCode?: string;
  compareAtPrice?: string | null;
  tag?: string;
  description: string;
  image?: {
    url: string;
    alt: string;
  } | null;
}

export interface StorefrontCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
}

export interface StorefrontCartLine {
  id: string;
  merchandiseId: string;
  productHandle: string;
  title: string;
  vendor: string;
  variantTitle?: string | null;
  quantity: number;
  price: string;
  totalPrice: string;
  image?: {
    url: string;
    alt: string;
  } | null;
}

export interface StorefrontCart {
  id: string;
  checkoutUrl: string | null;
  totalQuantity: number;
  subtotal: string;
  total: string;
  currencyCode: string;
  lines: StorefrontCartLine[];
  mode: "shopify" | "demo";
}
