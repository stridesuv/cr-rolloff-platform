import type { StorefrontCart, StorefrontCollection, StorefrontProduct } from "@/types/storefront";
import { marketplaceCategories, productFeed } from "@/lib/fly-moms";

const SHOPIFY_API_VERSION = "2025-01";

type ShopifyMoney = {
  amount: string;
  currencyCode: string;
};

type ShopifyCartNode = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: ShopifyMoney;
    totalAmount: ShopifyMoney;
  };
  lines: {
    nodes: Array<{
      id: string;
      quantity: number;
      merchandise: {
        id: string;
        title: string;
        image: { url: string; altText: string | null } | null;
        price: ShopifyMoney;
        product: {
          handle: string;
          title: string;
          vendor: string;
          featuredImage: { url: string; altText: string | null } | null;
        };
      };
      cost: {
        totalAmount: ShopifyMoney;
      };
    }>;
  };
};

function getShopifyConfig() {
  const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;
  const storefrontToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  if (!storeDomain || !storefrontToken) {
    return null;
  }

  return {
    storeDomain,
    storefrontToken,
    endpoint: `https://${storeDomain}/api/${SHOPIFY_API_VERSION}/graphql.json`,
  };
}

async function shopifyFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const config = getShopifyConfig();

  if (!config) {
    throw new Error("Shopify Storefront API credentials are not configured.");
  }

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": config.storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`Shopify request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join(", "));
  }

  if (!payload.data) {
    throw new Error("Shopify response did not include data.");
  }

  return payload.data;
}

function fallbackProducts(): StorefrontProduct[] {
  return productFeed.map((product) => ({
    id: product.name.toLowerCase().replace(/\s+/g, "-"),
    variantId: `demo-variant-${product.name.toLowerCase().replace(/\s+/g, "-")}`,
    handle: product.name.toLowerCase().replace(/\s+/g, "-"),
    title: product.name,
    vendor: product.brand,
    price: product.price,
    priceAmount: Number(product.price.replace(/[^0-9.]/g, "")),
    currencyCode: "USD",
    compareAtPrice: null,
    tag: product.tag,
    description: product.blurb,
    image: null,
  }));
}

function fallbackCollections(): StorefrontCollection[] {
  return marketplaceCategories.map((category) => ({
    id: category.title.toLowerCase().replace(/\s+/g, "-"),
    handle: category.title.toLowerCase().replace(/\s+/g, "-"),
    title: category.title,
    description: category.description,
  }));
}

export async function getStorefrontProducts(limit = 12): Promise<StorefrontProduct[]> {
  const config = getShopifyConfig();
  if (!config) {
    return fallbackProducts().slice(0, limit);
  }

  type ShopifyProductsResponse = {
    products: {
      nodes: Array<{
        id: string;
        handle: string;
        title: string;
        vendor: string;
        tags: string[];
        description: string;
        featuredImage: { url: string; altText: string | null } | null;
        priceRange: {
          minVariantPrice: ShopifyMoney;
        };
        compareAtPriceRange: {
          maxVariantPrice: ShopifyMoney;
        };
        variants: {
          nodes: Array<{
            id: string;
          }>;
        };
      }>;
    };
  };

  const data = await shopifyFetch<ShopifyProductsResponse>(
    `
      query StorefrontProducts($limit: Int!) {
        products(first: $limit, sortKey: BEST_SELLING) {
          nodes {
            id
            handle
            title
            vendor
            tags
            description
            featuredImage {
              url
              altText
            }
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
            compareAtPriceRange {
              maxVariantPrice {
                amount
                currencyCode
              }
            }
            variants(first: 1) {
              nodes {
                id
              }
            }
          }
        }
      }
    `,
    { limit }
  );

  return data.products.nodes
    .filter((product) => product.variants.nodes[0]?.id)
    .map((product) => ({
      id: product.id,
      variantId: product.variants.nodes[0].id,
      handle: product.handle,
      title: product.title,
      vendor: product.vendor,
      price: formatMoney(product.priceRange.minVariantPrice.amount, product.priceRange.minVariantPrice.currencyCode),
      priceAmount: Number(product.priceRange.minVariantPrice.amount),
      currencyCode: product.priceRange.minVariantPrice.currencyCode,
      compareAtPrice: Number(product.compareAtPriceRange.maxVariantPrice.amount)
        ? formatMoney(
            product.compareAtPriceRange.maxVariantPrice.amount,
            product.compareAtPriceRange.maxVariantPrice.currencyCode
          )
        : null,
      tag: product.tags[0] ?? undefined,
      description: product.description,
      image: product.featuredImage
        ? {
            url: product.featuredImage.url,
            alt: product.featuredImage.altText ?? product.title,
          }
        : null,
    }));
}

export async function getStorefrontCollections(limit = 6): Promise<StorefrontCollection[]> {
  const config = getShopifyConfig();
  if (!config) {
    return fallbackCollections().slice(0, limit);
  }

  type ShopifyCollectionsResponse = {
    collections: {
      nodes: Array<{
        id: string;
        handle: string;
        title: string;
        description: string;
      }>;
    };
  };

  const data = await shopifyFetch<ShopifyCollectionsResponse>(
    `
      query StorefrontCollections($limit: Int!) {
        collections(first: $limit, sortKey: UPDATED_AT) {
          nodes {
            id
            handle
            title
            description
          }
        }
      }
    `,
    { limit }
  );

  return data.collections.nodes.map((collection) => ({
    id: collection.id,
    handle: collection.handle,
    title: collection.title,
    description: collection.description,
  }));
}

export async function getShopifyCart(cartId: string): Promise<StorefrontCart | null> {
  type ShopifyCartResponse = { cart: ShopifyCartNode | null };

  const data = await shopifyFetch<ShopifyCartResponse>(
    `
      query GetCart($cartId: ID!) {
        cart(id: $cartId) {
          ${cartFields}
        }
      }
    `,
    { cartId }
  );

  return data.cart ? normalizeShopifyCart(data.cart) : null;
}

export async function createShopifyCart(lines: Array<{ merchandiseId: string; quantity: number }>) {
  type ShopifyCartCreateResponse = {
    cartCreate: {
      cart: ShopifyCartNode | null;
      userErrors: Array<{ message: string }>;
    };
  };

  const data = await shopifyFetch<ShopifyCartCreateResponse>(
    `
      mutation CreateCart($input: CartInput) {
        cartCreate(input: $input) {
          cart {
            ${cartFields}
          }
          userErrors {
            message
          }
        }
      }
    `,
    { input: { lines } }
  );

  if (data.cartCreate.userErrors.length) {
    throw new Error(data.cartCreate.userErrors.map((error) => error.message).join(", "));
  }

  if (!data.cartCreate.cart) {
    throw new Error("Shopify did not return a cart.");
  }

  return normalizeShopifyCart(data.cartCreate.cart);
}

export async function addShopifyCartLines(cartId: string, lines: Array<{ merchandiseId: string; quantity: number }>) {
  type ShopifyCartLinesAddResponse = {
    cartLinesAdd: {
      cart: ShopifyCartNode | null;
      userErrors: Array<{ message: string }>;
    };
  };

  const data = await shopifyFetch<ShopifyCartLinesAddResponse>(
    `
      mutation AddCartLines($cartId: ID!, $lines: [CartLineInput!]!) {
        cartLinesAdd(cartId: $cartId, lines: $lines) {
          cart {
            ${cartFields}
          }
          userErrors {
            message
          }
        }
      }
    `,
    { cartId, lines }
  );

  if (data.cartLinesAdd.userErrors.length) {
    throw new Error(data.cartLinesAdd.userErrors.map((error) => error.message).join(", "));
  }

  if (!data.cartLinesAdd.cart) {
    throw new Error("Shopify did not return an updated cart.");
  }

  return normalizeShopifyCart(data.cartLinesAdd.cart);
}

export async function updateShopifyCartLines(cartId: string, lines: Array<{ id: string; quantity: number }>) {
  type ShopifyCartLinesUpdateResponse = {
    cartLinesUpdate: {
      cart: ShopifyCartNode | null;
      userErrors: Array<{ message: string }>;
    };
  };

  const data = await shopifyFetch<ShopifyCartLinesUpdateResponse>(
    `
      mutation UpdateCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
        cartLinesUpdate(cartId: $cartId, lines: $lines) {
          cart {
            ${cartFields}
          }
          userErrors {
            message
          }
        }
      }
    `,
    { cartId, lines }
  );

  if (data.cartLinesUpdate.userErrors.length) {
    throw new Error(data.cartLinesUpdate.userErrors.map((error) => error.message).join(", "));
  }

  if (!data.cartLinesUpdate.cart) {
    throw new Error("Shopify did not return an updated cart.");
  }

  return normalizeShopifyCart(data.cartLinesUpdate.cart);
}

export async function removeShopifyCartLines(cartId: string, lineIds: string[]) {
  type ShopifyCartLinesRemoveResponse = {
    cartLinesRemove: {
      cart: ShopifyCartNode | null;
      userErrors: Array<{ message: string }>;
    };
  };

  const data = await shopifyFetch<ShopifyCartLinesRemoveResponse>(
    `
      mutation RemoveCartLines($cartId: ID!, $lineIds: [ID!]!) {
        cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
          cart {
            ${cartFields}
          }
          userErrors {
            message
          }
        }
      }
    `,
    { cartId, lineIds }
  );

  if (data.cartLinesRemove.userErrors.length) {
    throw new Error(data.cartLinesRemove.userErrors.map((error) => error.message).join(", "));
  }

  if (!data.cartLinesRemove.cart) {
    throw new Error("Shopify did not return an updated cart.");
  }

  return normalizeShopifyCart(data.cartLinesRemove.cart);
}

export function isShopifyConfigured() {
  return Boolean(getShopifyConfig());
}

export function getFallbackProducts() {
  return fallbackProducts();
}

function normalizeShopifyCart(cart: ShopifyCartNode): StorefrontCart {
  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity,
    subtotal: formatMoney(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode),
    total: formatMoney(cart.cost.totalAmount.amount, cart.cost.totalAmount.currencyCode),
    currencyCode: cart.cost.totalAmount.currencyCode,
    mode: "shopify",
    lines: cart.lines.nodes.map((line) => {
      const image = line.merchandise.image ?? line.merchandise.product.featuredImage;
      return {
        id: line.id,
        merchandiseId: line.merchandise.id,
        productHandle: line.merchandise.product.handle,
        title: line.merchandise.product.title,
        vendor: line.merchandise.product.vendor,
        variantTitle: line.merchandise.title,
        quantity: line.quantity,
        price: formatMoney(line.merchandise.price.amount, line.merchandise.price.currencyCode),
        totalPrice: formatMoney(line.cost.totalAmount.amount, line.cost.totalAmount.currencyCode),
        image: image
          ? {
              url: image.url,
              alt: image.altText ?? line.merchandise.product.title,
            }
          : null,
      };
    }),
  };
}

function formatMoney(amount: string, currencyCode: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

const cartFields = `
  id
  checkoutUrl
  totalQuantity
  cost {
    subtotalAmount {
      amount
      currencyCode
    }
    totalAmount {
      amount
      currencyCode
    }
  }
  lines(first: 50) {
    nodes {
      id
      quantity
      merchandise {
        ... on ProductVariant {
          id
          title
          image {
            url
            altText
          }
          price {
            amount
            currencyCode
          }
          product {
            handle
            title
            vendor
            featuredImage {
              url
              altText
            }
          }
        }
      }
      cost {
        totalAmount {
          amount
          currencyCode
        }
      }
    }
  }
`;
