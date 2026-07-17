import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import dbConnect from "@/lib/mongoose";
import mongoose from "mongoose";
import { Chat } from "@/models/Chat";
import { Project } from "@/models/Project";

// PATCH /api/users/profile — update display name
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
    if (!db) throw new Error("Database connection not established");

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

// DELETE /api/users/profile — permanently delete account and all associated data
export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = session.user.id;

    // Delete all user data in parallel
    await Promise.all([
      Chat.deleteMany({ userId }),
      Project.deleteMany({ userId }),
    ]);

    // Delete the user account itself (NextAuth MongoDB adapter collections)
    const db = mongoose.connection.db;
    if (db) {
      const objectId = new mongoose.Types.ObjectId(userId);
      await Promise.all([
        db.collection("users").deleteOne({ _id: objectId }),
        db.collection("accounts").deleteMany({ userId: objectId }),
        db.collection("sessions").deleteMany({ userId: objectId }),
      ]);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Account deletion error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
