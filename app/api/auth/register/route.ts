import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { applySessionCookies, registerCustomerAccount } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  password: z.string().min(8),
  city: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = registerSchema.parse(await request.json());
    const user = await registerCustomerAccount(body);

    const response = NextResponse.json(
      {
        ok: true,
        account: {
          userId: user.id,
          email: user.email,
          role: user.role,
          name: user.fullName,
        },
      },
      { status: 201 },
    );

    applySessionCookies(response, {
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create account.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
