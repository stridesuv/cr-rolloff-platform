import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { applySessionCookies, authenticateGoogleCustomer } from "@/lib/auth";

const schema = z.object({
  credential: z.string().min(20),
  intent: z.enum(["sign-in", "sign-up"]).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = schema.parse(await request.json());
    const user = await authenticateGoogleCustomer(body.credential);

    const response = NextResponse.json({
      ok: true,
      session: {
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.fullName,
      },
    });

    applySessionCookies(response, {
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to continue with Google.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
