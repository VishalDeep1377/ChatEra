import { auth } from "@/auth";
import dbConnect from "@/lib/mongoose";
import { Project } from "@/models/Project";
import { Chat } from "@/models/Chat";
import { NextRequest, NextResponse } from "next/server";

// PATCH /api/projects/[id] — rename / update project
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  try {
    await dbConnect();
    const project = await Project.findOneAndUpdate(
      { _id: id, userId: session.user.id },
      { ...body, updatedAt: Date.now() },
      { new: true }
    );
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(project);
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/projects/[id] — delete project and unassign its chats
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    await dbConnect();
    const project = await Project.findOneAndDelete({ _id: id, userId: session.user.id });
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Unassign all chats from this project
    await Chat.updateMany(
      { userId: session.user.id, projectId: id },
      { $set: { projectId: null } }
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
