import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { applySessionCookies, authenticateUser, clearSessionCookies } from "@/lib/auth";
import { getServerSession } from "@/lib/server-session";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function GET() {
  const session = await getServerSession();
  return NextResponse.json({ session });
}

export async function POST(request: NextRequest) {
  try {
    const body = signInSchema.parse(await request.json());
    const user = await authenticateUser(body.email, body.password);

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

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
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
