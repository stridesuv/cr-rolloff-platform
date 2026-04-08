import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error: "Legacy dispatch API has been retired. Use /dispatch and the waste APIs instead.",
    },
    { status: 410 },
  );
}
