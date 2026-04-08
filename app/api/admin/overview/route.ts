import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error: "Legacy admin overview API has been retired. Use /admin-portal and the waste APIs instead.",
    },
    { status: 410 },
  );
}
