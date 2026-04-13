import { auth } from "@/auth";
import dbConnect from "@/lib/mongoose";
import { Project } from "@/models/Project";
import { NextRequest, NextResponse } from "next/server";

// GET /api/projects — list all projects for the current user
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const projects = await Project.find({ userId: session.user.id }).sort({ createdAt: -1 });
    return NextResponse.json(projects);
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/projects — create a new project
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, color, description } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });

  try {
    await dbConnect();
    const project = await Project.create({
      userId: session.user.id,
      name: name.trim(),
      color: color || "#10a37f",
      description: description || "",
    });
    return NextResponse.json(project, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
