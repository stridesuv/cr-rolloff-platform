import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { addToCart, cookieOptions, getCartFromCookies, removeCartLine, updateCartLine } from "@/lib/storefront-cart";

const addToCartSchema = z.object({
  merchandiseId: z.string().min(1),
  quantity: z.number().int().positive().default(1),
});

const updateCartLineSchema = z.object({
  lineId: z.string().min(1),
  quantity: z.number().int().nonnegative(),
});

const removeCartLineSchema = z.object({
  lineId: z.string().min(1),
});

export async function GET() {
  const cookieStore = await cookies();
  const cart = await getCartFromCookies(cookieStore);
  return NextResponse.json({ cart });
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const input = addToCartSchema.parse(await request.json());
    const result = await addToCart(cookieStore, input);
    const response = NextResponse.json({ cart: result.cart });
    response.cookies.set(result.cookie.name, result.cookie.value, cookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not add to cart." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cookieStore = await cookies();
    const input = updateCartLineSchema.parse(await request.json());
    const result = await updateCartLine(cookieStore, input);
    const response = NextResponse.json({ cart: result.cart });
    response.cookies.set(result.cookie.name, result.cookie.value, cookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update cart." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies();
    const input = removeCartLineSchema.parse(await request.json());
    const result = await removeCartLine(cookieStore, input);
    const response = NextResponse.json({ cart: result.cart });
    response.cookies.set(result.cookie.name, result.cookie.value, cookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not remove cart item." }, { status: 400 });
  }
}
