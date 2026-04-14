import { auth } from "@/auth";
import dbConnect from "@/lib/mongoose";
import { Chat } from "@/models/Chat";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId"); // null = all, "none" = no project, else filter by projectId

  try {
    await dbConnect();
    const query: any = { userId: session.user.id };
    if (projectId === "none") query.projectId = null;
    else if (projectId) query.projectId = projectId;

    const chats = await Chat.find(query)
      .sort({ updatedAt: -1 })
      .select('title _id updatedAt createdAt projectId');

    return NextResponse.json(chats);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
