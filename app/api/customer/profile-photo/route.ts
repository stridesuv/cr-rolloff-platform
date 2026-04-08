import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: "Legacy profile photo uploads are disabled in this roll-off platform build.",
    },
    { status: 410 },
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      error: "Legacy profile photo uploads are disabled in this roll-off platform build.",
    },
    { status: 410 },
  );
}
