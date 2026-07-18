import { auth } from "@/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import { Chat } from "@/models/Chat";
import { checkRateLimit } from "@/lib/rateLimit";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);

const DEFAULT_SYSTEM_PROMPT = `You are a helpful, harmless, and honest AI assistant. 
You are knowledgeable across many domains and can help with writing, analysis, coding, math, and more.
Format your responses using Markdown where appropriate (code blocks, lists, bold/italic text).
Be concise but thorough. If you don't know something, say so clearly.`;

// Fallback model chain — tried in order if the requested model hits quota
const FALLBACK_MODELS = [
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.5-flash",
];

async function tryStreamWithFallback(
  requestedModel: string,
  systemPrompt: string,
  history: any[],
  parts: any[]
) {
  const modelsToTry = [
    requestedModel,
    ...FALLBACK_MODELS.filter((m) => m !== requestedModel),
  ];

  let lastError: any;
  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemPrompt,
      });
      const chatSession = model.startChat({ history });
      const result = await chatSession.sendMessageStream(parts);
      return { result, modelName };
    } catch (err: any) {
      const is429 = err.message?.includes("429") || err.status === 429;
      const is404 = err.message?.includes("404") || err.status === 404;
      const is503 = err.message?.includes("503") || err.status === 503;
      if (is429 || is404 || is503) {
        console.warn(`Model ${modelName} failed (${is429 ? "429" : is404 ? "404" : "503"}), trying next...`);
        lastError = err;
        continue;
      }
      throw err; // Non-quota error, throw immediately
    }
  }
  throw lastError;
}

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // --- Rate limiting: 30 messages per minute per user ---
  const rateCheck = checkRateLimit(session.user.id);
  if (!rateCheck.allowed) {
    const seconds = Math.ceil(rateCheck.resetInMs / 1000);
    return NextResponse.json(
      { error: `Too many messages. Please wait ${seconds} seconds before sending again.` },
      { status: 429 }
    );
  }

  const { messages, chatId, model: requestedModel, systemPrompt, image, projectId, pdfUri, pdfMimeType, fileContext } = await req.json();

  if (!messages || messages.length === 0) {
    return NextResponse.json({ error: "No messages provided" }, { status: 400 });
  }

  const modelName = requestedModel || "gemini-flash-latest";
  const finalSystemPrompt = systemPrompt || DEFAULT_SYSTEM_PROMPT;

  // Build history (all but last message)
  const history = messages.slice(0, -1).map((msg: any) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const lastMessage = messages[messages.length - 1];
  const parts: any[] = [];

  // Inject text file context (CSV, TXT, MD) as a leading text part
  if (fileContext) {
    parts.push({ text: `The user has uploaded a file with the following content:\n\n---\n${fileContext}\n---\n\n` });
  }

  // Add the main user message text
  parts.push({ text: lastMessage.content || " " });

  // Inject image if provided
  if (image) parts.unshift({ inlineData: { mimeType: "image/jpeg", data: image } });

  // Inject PDF via Gemini File API URI
  if (pdfUri) {
    parts.unshift({ fileData: { mimeType: pdfMimeType || "application/pdf", fileUri: pdfUri } });
  }

  try {
    const { result, modelName: usedModel } = await tryStreamWithFallback(
      modelName, finalSystemPrompt, history, parts
    );

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            controller.enqueue(encoder.encode(chunk.text()));
          }
          await saveChatToDb(session.user!.id!, chatId, messages, result, usedModel, projectId || null);
        } catch (streamError: any) {
          console.error("Stream error:", streamError);
          controller.error(streamError);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error: any) {
    console.error("API Error:", error.message);
    const is429 = error.message?.includes("429");
    const friendlyMsg = is429
      ? "Rate limit reached for all available models. Please wait 30 seconds and try again."
      : error.message || "AI API failed";
    return NextResponse.json({ error: friendlyMsg }, { status: is429 ? 429 : 500 });
  }
}

async function saveChatToDb(
  userId: string,
  chatId: string | undefined,
  messages: any[],
  result: any,
  modelName: string,
  projectId?: string | null
) {
  try {
    await dbConnect();
    const fullResponse = (await result.response).text();

    const newMessages = [
      ...messages,
      { role: "assistant", content: fullResponse },
    ];

    if (chatId) {
      await Chat.findByIdAndUpdate(chatId, {
        messages: newMessages,
        updatedAt: Date.now(),
      });
    } else {
      // Auto-generate title (best-effort, no quota failure)
      let title = messages[0].content.substring(0, 40) + "...";
      try {
        const titleModel = genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });
        const titleResult = await titleModel.generateContent(
          `Generate a concise 4-6 word title for this conversation. Reply with ONLY the title, no quotes or punctuation.\n\nUser: ${messages[0].content}`
        );
        const aiTitle = titleResult.response.text().trim();
        if (aiTitle && aiTitle.length < 60) title = aiTitle;
      } catch {
        // fallback to truncated user message
      }

      await Chat.create({
        userId,
        messages: newMessages,
        title,
        model: modelName,
        projectId: projectId || null,
      });
    }
  } catch (err) {
    console.error("Database Save Error:", err);
  }
}
