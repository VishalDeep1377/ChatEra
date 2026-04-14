import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import dbConnect from "@/lib/mongoose";
import mongoose from "mongoose";

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name } = await req.json();

    if (!name || typeof name !== "string" || name.trim() === "") {
      return NextResponse.json({ error: "Invalid name" }, { status: 400 });
    }

    await dbConnect();
    
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection not established");
    }

    // NextAuth stores user Id as ObjectId or string depending on adapter version
    // We use the raw user collection
    const objectId = new mongoose.Types.ObjectId(session.user.id);
    
    await db.collection("users").updateOne(
      { _id: objectId },
      { $set: { name: name.trim() } }
    );

    return NextResponse.json({ success: true, name: name.trim() });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
