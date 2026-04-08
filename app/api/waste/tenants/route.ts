import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Workspace creation is disabled in the live C&R booking app." },
    { status: 403 },
  );
}
