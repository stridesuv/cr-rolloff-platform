import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error: "Legacy customer profile API has been retired. Use the dumpster customer portal endpoints instead.",
    },
    { status: 410 },
  );
}

export async function PATCH() {
  return NextResponse.json(
    {
      error: "Legacy customer profile API has been retired. Use the dumpster customer portal endpoints instead.",
    },
    { status: 410 },
  );
}
