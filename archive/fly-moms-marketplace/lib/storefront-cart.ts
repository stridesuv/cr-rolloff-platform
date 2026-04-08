import type { StorefrontCart } from "@/types/storefront";
import {
  addShopifyCartLines,
  createShopifyCart,
  getFallbackProducts,
  getShopifyCart,
  isShopifyConfigured,
  removeShopifyCartLines,
  updateShopifyCartLines,
} from "@/lib/shopify";

const SHOPIFY_CART_COOKIE = "flymoms_shopify_cart";
const DEMO_CART_COOKIE = "flymoms_demo_cart";

type CookieReader = {
  get(name: string): { value: string } | undefined;
};

type DemoCartCookie = {
  id: string;
  lines: Array<{
    id: string;
    merchandiseId: string;
    quantity: number;
  }>;
};

export async function getCartFromCookies(cookieStore: CookieReader): Promise<StorefrontCart> {
  if (isShopifyConfigured()) {
    const cartId = cookieStore.get(SHOPIFY_CART_COOKIE)?.value;
    if (!cartId) {
      return emptyCart("shopify");
    }

    const cart = await getShopifyCart(cartId);
    return cart ?? emptyCart("shopify");
  }

  return getDemoCart(cookieStore);
}

export async function addToCart(
  cookieStore: CookieReader,
  input: { merchandiseId: string; quantity: number }
) {
  if (isShopifyConfigured()) {
    const cartId = cookieStore.get(SHOPIFY_CART_COOKIE)?.value;
    const cart = cartId
      ? await addShopifyCartLines(cartId, [{ merchandiseId: input.merchandiseId, quantity: input.quantity }])
      : await createShopifyCart([{ merchandiseId: input.merchandiseId, quantity: input.quantity }]);

    return { cart, cookie: { name: SHOPIFY_CART_COOKIE, value: cart.id } };
  }

  const cart = getDemoCart(cookieStore);
  const existingLine = cart.lines.find((line) => line.merchandiseId === input.merchandiseId);

  const nextCookie: DemoCartCookie = readDemoCartCookie(cookieStore);
  if (existingLine) {
    nextCookie.lines = nextCookie.lines.map((line) =>
      line.merchandiseId === input.merchandiseId ? { ...line, quantity: line.quantity + input.quantity } : line
    );
  } else {
    nextCookie.lines.push({
      id: `demo-line-${crypto.randomUUID()}`,
      merchandiseId: input.merchandiseId,
      quantity: input.quantity,
    });
  }

  return { cart: getDemoCartFromState(nextCookie), cookie: { name: DEMO_CART_COOKIE, value: JSON.stringify(nextCookie) } };
}

export async function updateCartLine(
  cookieStore: CookieReader,
  input: { lineId: string; quantity: number }
) {
  if (isShopifyConfigured()) {
    const cartId = cookieStore.get(SHOPIFY_CART_COOKIE)?.value;
    if (!cartId) {
      return { cart: emptyCart("shopify"), cookie: { name: SHOPIFY_CART_COOKIE, value: "" } };
    }

    const cart =
      input.quantity <= 0
        ? await removeShopifyCartLines(cartId, [input.lineId])
        : await updateShopifyCartLines(cartId, [{ id: input.lineId, quantity: input.quantity }]);

    return { cart, cookie: { name: SHOPIFY_CART_COOKIE, value: cart.id } };
  }

  const nextCookie = readDemoCartCookie(cookieStore);
  nextCookie.lines = nextCookie.lines
    .map((line) => (line.id === input.lineId ? { ...line, quantity: input.quantity } : line))
    .filter((line) => line.quantity > 0);

  return { cart: getDemoCartFromState(nextCookie), cookie: { name: DEMO_CART_COOKIE, value: JSON.stringify(nextCookie) } };
}

export async function removeCartLine(
  cookieStore: CookieReader,
  input: { lineId: string }
) {
  if (isShopifyConfigured()) {
    const cartId = cookieStore.get(SHOPIFY_CART_COOKIE)?.value;
    if (!cartId) {
      return { cart: emptyCart("shopify"), cookie: { name: SHOPIFY_CART_COOKIE, value: "" } };
    }

    const cart = await removeShopifyCartLines(cartId, [input.lineId]);
    return { cart, cookie: { name: SHOPIFY_CART_COOKIE, value: cart.id } };
  }

  const nextCookie = readDemoCartCookie(cookieStore);
  nextCookie.lines = nextCookie.lines.filter((line) => line.id !== input.lineId);
  return { cart: getDemoCartFromState(nextCookie), cookie: { name: DEMO_CART_COOKIE, value: JSON.stringify(nextCookie) } };
}

function getDemoCart(cookieStore: CookieReader) {
  return getDemoCartFromState(readDemoCartCookie(cookieStore));
}

function readDemoCartCookie(cookieStore: CookieReader): DemoCartCookie {
  const raw = cookieStore.get(DEMO_CART_COOKIE)?.value;
  if (!raw) {
    return { id: "demo-cart", lines: [] };
  }

  try {
    return JSON.parse(raw) as DemoCartCookie;
  } catch {
    return { id: "demo-cart", lines: [] };
  }
}

function getDemoCartFromState(state: DemoCartCookie): StorefrontCart {
  const products = getFallbackProducts();
  const lines = state.lines.reduce<StorefrontCart["lines"]>((accumulator, line) => {
      const product = products.find((item) => item.variantId === line.merchandiseId);
      if (!product) {
        return accumulator;
      }

      const totalAmount = (product.priceAmount ?? 0) * line.quantity;

      accumulator.push({
        id: line.id,
        merchandiseId: line.merchandiseId,
        productHandle: product.handle,
        title: product.title,
        vendor: product.vendor,
        variantTitle: "Default",
        quantity: line.quantity,
        price: product.price,
        totalPrice: new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: product.currencyCode ?? "USD",
          maximumFractionDigits: 0,
        }).format(totalAmount),
        image: product.image ?? null,
      });

      return accumulator;
    }, []);

  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalAmount = lines.reduce((sum, line) => sum + Number(line.totalPrice.replace(/[^0-9.]/g, "")), 0);
  const formattedTotal = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(totalAmount);

  return {
    id: state.id,
    checkoutUrl: null,
    totalQuantity,
    subtotal: formattedTotal,
    total: formattedTotal,
    currencyCode: "USD",
    lines,
    mode: "demo",
  };
}

function emptyCart(mode: "shopify" | "demo"): StorefrontCart {
  return {
    id: mode === "shopify" ? "" : "demo-cart",
    checkoutUrl: null,
    totalQuantity: 0,
    subtotal: "$0",
    total: "$0",
    currencyCode: "USD",
    lines: [],
    mode,
  };
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export { cookieOptions };
