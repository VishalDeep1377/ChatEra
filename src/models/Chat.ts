import mongoose, { Schema, model, models } from "mongoose";

const MessageSchema = new Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const ChatSchema = new Schema({
  userId: { type: String, required: true, index: true },
  projectId: { type: String, default: null, index: true },
  title: { type: String, default: "New Chat" },
  model: { type: String, default: "gemini-flash-latest" },
  messages: [MessageSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Full-text search index on title and message content
ChatSchema.index({ title: "text", "messages.content": "text" });

export const Chat = models.Chat || model("Chat", ChatSchema);
export const Message = models.Message || model("Message", MessageSchema);
