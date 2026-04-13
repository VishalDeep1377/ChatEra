import mongoose, { Schema, model, models } from "mongoose";

const ProjectSchema = new Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  color: { type: String, default: "#10a37f" },
  description: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export const Project = models.Project || model("Project", ProjectSchema);
