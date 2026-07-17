import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "ChatEra API",
    });
  } catch {
    return NextResponse.json(
      { status: "error", message: "Database unreachable" },
      { status: 503 }
    );
  }
}
