import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const allowedTypes = [
      "application/pdf",
      "text/plain",
      "text/csv",
      "text/markdown",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|txt|csv|md|xlsx)$/i)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF, TXT, CSV, or MD file." },
        { status: 400 }
      );
    }

    // For text-based files (CSV, TXT, MD), read content directly as text
    if (file.type !== "application/pdf" && !file.name.endsWith(".xlsx")) {
      const text = await file.text();
      const truncated = text.length > 50000 ? text.slice(0, 50000) + "\n\n[File truncated due to length]" : text;
      return NextResponse.json({
        type: "text",
        content: truncated,
        name: file.name,
        size: file.size,
      });
    }

    // For PDF files — upload to Gemini File API
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Step 1: Initiate resumable upload
    const initResponse = await fetch(
      `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "X-Goog-Upload-Protocol": "resumable",
          "X-Goog-Upload-Command": "start",
          "X-Goog-Upload-Header-Content-Length": bytes.length.toString(),
          "X-Goog-Upload-Header-Content-Type": file.type,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ file: { display_name: file.name } }),
      }
    );

    if (!initResponse.ok) {
      const errText = await initResponse.text();
      console.error("Gemini File API init error:", errText);
      return NextResponse.json({ error: "Failed to initiate file upload" }, { status: 500 });
    }

    const uploadUrl = initResponse.headers.get("x-goog-upload-url");
    if (!uploadUrl) {
      return NextResponse.json({ error: "No upload URL returned from Gemini" }, { status: 500 });
    }

    // Step 2: Upload the actual bytes
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Command": "upload, finalize",
        "X-Goog-Upload-Offset": "0",
        "Content-Type": file.type,
        "Content-Length": bytes.length.toString(),
      },
      body: bytes,
    });

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      console.error("Gemini File upload error:", errText);
      return NextResponse.json({ error: "Failed to upload file to Gemini" }, { status: 500 });
    }

    const uploadedFile = await uploadResponse.json();
    const fileUri = uploadedFile?.file?.uri;
    const mimeType = uploadedFile?.file?.mimeType || file.type;

    if (!fileUri) {
      return NextResponse.json({ error: "No file URI returned from Gemini" }, { status: 500 });
    }

    return NextResponse.json({
      type: "pdf",
      fileUri,
      mimeType,
      name: file.name,
      size: file.size,
    });
  } catch (err: any) {
    console.error("PDF upload error:", err);
    return NextResponse.json({ error: err.message || "Upload failed" }, { status: 500 });
  }
}
