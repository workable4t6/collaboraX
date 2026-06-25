import 'dotenv/config';
import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer as createHttpServer } from "http";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import cors from "cors";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import { signupSchema, taskCreateSchema } from "./server/schemas.js";
import {
  validateTaskFileUpload,
  sanitizeChatMessage,
  normalizeParticipantIds,
  userIsInPrivateChat,
  userAllowsNotif,
  buildLocalAiFallback,
} from "./server/pureLogic.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash-lite";
const GEMINI_FALLBACK_MODELS = ["gemini-2.0-flash-lite", "gemini-1.5-flash", "gemini-2.0-flash"];
let genai: any = null;
if (GEMINI_API_KEY) {
  try { genai = new GoogleGenAI({ apiKey: GEMINI_API_KEY }); } catch {}
}

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/collaborax";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const JWT_SECRET = process.env.JWT_SECRET || (IS_PRODUCTION ? "" : "fallback_secret_for_dev");
if (IS_PRODUCTION && !JWT_SECRET) {
  console.error("❌ JWT_SECRET is required when NODE_ENV=production");
  process.exit(1);
}

/** sameSite=none requires secure; browsers reject that combo on http://localhost */
function authCookieOptions(maxAge?: number): express.CookieOptions {
  const opts: express.CookieOptions = {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: IS_PRODUCTION ? "none" : "lax",
    path: "/",
  };
  if (maxAge !== undefined) opts.maxAge = maxAge;
  return opts;
}

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// --- Schemas ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  role: { type: String, default: "user", enum: ["user", "admin", "manager"] },
  googleId: { type: String },
  notifPrefs: { type: mongoose.Schema.Types.Mixed, default: {} },
  plan: { type: String, enum: ["free", "pro", "business"], default: "free" },
  planExpiresAt: { type: Date },
  trialActive: { type: Boolean, default: false },
  /** The admin who created this member account (null for self-registered admins) */
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  /** Base64 data-URL of profile picture */
  avatar: { type: String, default: "" },
  integrations: {
    type: mongoose.Schema.Types.Mixed,
    default: () => ({
      slackWebhook: "",
      githubUsername: "",
      googleDriveFolderUrl: "",
      enabled: { slack: false, github: false, gdrive: false },
    }),
  },
  createdAt: { type: Date, default: Date.now },
});
const User = mongoose.model("User", userSchema);

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  completed: { type: Boolean, default: false },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  dueDate: { type: Date },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
  reminderAt: { type: Date },
  reminderSent: { type: Boolean, default: false },
  overdueNotified: { type: Boolean, default: false },
  boardStatus: { type: String, enum: ["todo", "in_progress", "review", "done"], default: "todo" },
  /** File attached by admin when creating/assigning the task */
  taskAttachment: {
    filename: String,
    mimeType: String,
    size: Number,
    storagePath: String,
  },
  /** Work submitted by the assigned member */
  submission: {
    text: { type: String },
    filename: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    storagePath: { type: String },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    submittedAt: { type: Date },
    /** Admin's rating of the submission */
    rating: { type: String, enum: ["bad", "good", "best"], default: null },
    ratedAt: { type: Date },
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
const Task = mongoose.model("Task", taskSchema);

const commentSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Comment = mongoose.model("Comment", commentSchema);

const taskFileSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  filename: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  storagePath: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const TaskFile = mongoose.model("TaskFile", taskFileSchema);

const chatMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  /** Exactly two users in this private conversation (sorted ids). */
  participantIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  text: { type: String, default: "" },
  messageType: { type: String, enum: ["text", "file"], default: "text" },
  attachment: {
    filename: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    storagePath: { type: String },
  },
  readBy: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    readAt: { type: Date, default: Date.now },
  }],
  /** Soft-delete: users who chose "Delete for Me" */
  deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  /** Soft-delete: sender chose "Delete for Everyone" */
  deletedForEveryone: { type: Boolean, default: false },
  deletedForEveryoneAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});
chatMessageSchema.index({ participantIds: 1, createdAt: 1 });
const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);

function buildParticipantObjectIds(userA: string, userB: string) {
  const [id1, id2] = normalizeParticipantIds(userA, userB);
  return [new mongoose.Types.ObjectId(id1), new mongoose.Types.ObjectId(id2)];
}

async function notifyChatMessageRecipient(
  recipientId: mongoose.Types.ObjectId,
  senderId: mongoose.Types.ObjectId,
  senderName: string,
  preview: string,
) {
  const recipient = await User.findById(recipientId).select("notifPrefs");
  if (!userAllowsNotif(recipient?.notifPrefs as Record<string, unknown>, "chatMessages")) return;
  const snippet = preview.length > 80 ? `${preview.slice(0, 80)}…` : preview;
  await new Notification({
    userId: recipientId,
    fromUserId: senderId,
    type: "chat",
    message: `💬 ${senderName}: ${snippet}`,
  }).save();
}

async function resolveChatRecipient(req: any, res: express.Response, recipientId: unknown) {
  const rid = typeof recipientId === "string" ? recipientId.trim() : "";
  if (!rid) {
    res.status(400).json({ error: "recipientId is required" });
    return null;
  }
  if (rid === req.user._id.toString()) {
    res.status(400).json({ error: "Cannot chat with yourself" });
    return null;
  }
  const recipient = await User.findById(rid).select("_id name email role");
  if (!recipient) {
    res.status(404).json({ error: "User not found" });
    return null;
  }
  return recipient;
}

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  type: { type: String, default: "general" },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
const Notification = mongoose.model("Notification", notificationSchema);

// --- Validation schemas imported from server/schemas.ts ---

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const MAX_FILE_BYTES = 5 * 1024 * 1024;

async function notifyTaskStakeholders(
  task: { _id: mongoose.Types.ObjectId; userId: mongoose.Types.ObjectId; assignedTo?: mongoose.Types.ObjectId | null; title: string },
  actorId: mongoose.Types.ObjectId,
  actorName: string,
  action: string
) {
  const message = `${actorName} ${action} on "${task.title}".`;
  const recipientIds = new Set<string>();
  if (task.userId.toString() !== actorId.toString()) recipientIds.add(task.userId.toString());
  if (task.assignedTo && task.assignedTo.toString() !== actorId.toString()) {
    recipientIds.add(task.assignedTo.toString());
  }
  for (const userId of recipientIds) {
    await new Notification({ userId, taskId: task._id, message }).save();
  }
}

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}


async function findAccessibleTask(taskId: string, userId: mongoose.Types.ObjectId) {
  return Task.findOne({
    _id: taskId,
    $or: [{ userId }, { assignedTo: userId }],
  });
}

async function buildTaskTracking(userId: mongoose.Types.ObjectId) {
  const now = new Date();
  const tasks = await Task.find({
    $or: [{ userId }, { assignedTo: userId }],
  }).sort({ updatedAt: -1 });

  const completedCount = tasks.filter(t => t.completed).length;
  const pendingTasks = tasks.filter(t => !t.completed);
  const overdueTasks = pendingTasks.filter(t => t.dueDate && new Date(t.dueDate) < now);

  const delayed = overdueTasks.map(t => {
    const due = new Date(t.dueDate!);
    const daysLate = Math.max(1, Math.floor((now.getTime() - due.getTime()) / 86400000));
    return {
      taskId: t._id.toString(),
      title: t.title,
      dueDate: t.dueDate,
      daysLate,
      priority: t.priority,
      boardStatus: t.boardStatus,
    };
  }).sort((a, b) => b.daysLate - a.daysLate);

  const pending = pendingTasks
    .filter(t => !t.dueDate || new Date(t.dueDate) >= now)
    .map(t => ({
      taskId: t._id.toString(),
      title: t.title,
      dueDate: t.dueDate || null,
      priority: t.priority,
      boardStatus: t.boardStatus,
      hasReminder: !!t.reminderAt,
    }));

  const upcomingReminders = pendingTasks
    .filter(t => t.reminderAt && !t.reminderSent && new Date(t.reminderAt) > now)
    .map(t => ({
      taskId: t._id.toString(),
      title: t.title,
      reminderAt: t.reminderAt,
    }))
    .sort((a, b) => new Date(a.reminderAt!).getTime() - new Date(b.reminderAt!).getTime());

  const notifications = await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(30);

  const history: { type: string; taskId?: string; title?: string; message?: string; at: Date }[] = [];

  for (const t of tasks) {
    history.push({
      type: "created",
      taskId: t._id.toString(),
      title: t.title,
      at: t.createdAt,
    });
    if (t.updatedAt && new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime() > 60000) {
      history.push({
        type: t.completed ? "completed" : "updated",
        taskId: t._id.toString(),
        title: t.title,
        at: t.updatedAt,
      });
    }
    if (!t.completed && t.dueDate && new Date(t.dueDate) < now) {
      history.push({
        type: "overdue",
        taskId: t._id.toString(),
        title: t.title,
        message: `Overdue since ${new Date(t.dueDate).toLocaleDateString()}`,
        at: t.dueDate,
      });
    }
  }

  for (const n of notifications) {
    if (!n.taskId) continue;
    history.push({
      type: "notification",
      taskId: n.taskId.toString(),
      message: n.message,
      at: n.createdAt,
    });
  }

  history.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return {
    progress: {
      total: tasks.length,
      completed: completedCount,
      pending: pendingTasks.length,
      overdue: overdueTasks.length,
      completionRate: tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0,
    },
    delayed,
    pending,
    upcomingReminders,
    history: history.slice(0, 25).map(h => ({
      ...h,
      at: h.at instanceof Date ? h.at.toISOString() : h.at,
    })),
    trackedAt: now.toISOString(),
  };
}

async function callGeminiGenerate(prompt: string) {
  const models = [GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS.filter(m => m !== GEMINI_MODEL)];
  let lastError: unknown;
  for (const model of models) {
    try {
      const response = await genai.models.generateContent({ model, contents: prompt });
      return { response, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("404") || msg.includes("NOT_FOUND");
      if (!retryable) throw err;
      console.warn(`Gemini model ${model} unavailable, trying next...`);
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));
  ensureUploadsDir();
  app.use(cookieParser());
  app.use(cors({ origin: process.env.APP_URL || true, credentials: true }));

  const authenticate = async (req: any, res: any, next: any) => {
    try {
      const token = req.cookies.token;
      if (!token) return res.status(401).json({ error: "Not authenticated" });
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = await User.findById(decoded.userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      req.user = user;
      next();
    } catch {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");
  } catch (err) {
    console.warn("⚠️  MongoDB connection failed:", err);
  }

  // ─── AUTH ROUTES ───────────────────────────────────────────────────────────

  app.post("/api/auth/signup", async (req, res) => {
    try {
      const data = signupSchema.parse(req.body);
      if (await User.findOne({ email: data.email }))
        return res.status(400).json({ error: "Email already in use" });
      const hashed = await bcrypt.hash(data.password, 10);
      const { plan, trial } = req.body as { plan?: string; trial?: boolean };
      const allowedPlan = ["pro", "business"].includes(plan || "") ? plan : "free";
      const now = new Date();
      const trialActive = trial === true && allowedPlan === "pro";
      const planExpiresAt = trialActive ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) : undefined;
      // Self-registered users are always admins — members are created by admins via /api/team/invite
      const user = await new User({
        name: data.name, email: data.email, password: hashed,
        role: "admin",
        plan: allowedPlan, trialActive, ...(planExpiresAt ? { planExpiresAt } : {}),
      }).save();
      const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: "7d" });
      res.cookie("token", token, authCookieOptions(7 * 86400000));
      res.status(201).json({ user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar || "", plan: user.plan, trialActive: user.trialActive, planExpiresAt: user.planExpiresAt } });
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ error: e.issues[0].message });
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password, rememberMe } = req.body;
      const user = await User.findOne({ email });
      if (!user || !user.password) return res.status(401).json({ error: "Invalid credentials" });
      if (!(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: "Invalid credentials" });
      const expiresIn = rememberMe ? "30d" : "1d";
      const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn });
      res.cookie("token", token, authCookieOptions(rememberMe ? 30 * 86400000 : 86400000));
      res.json({ user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar || "", plan: user.plan, trialActive: user.trialActive, planExpiresAt: user.planExpiresAt } });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/google", async (req, res) => {
    try {
      const { credential } = req.body;
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
      const payload = ticket.getPayload();
      if (!payload?.email) return res.status(400).json({ error: "Invalid Google token" });
      let user = await User.findOne({ email: payload.email });
      if (!user) user = await new User({ name: payload.name || "Google User", email: payload.email, googleId: payload.sub, role: "admin" }).save();
      const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: "7d" });
      res.cookie("token", token, authCookieOptions(7 * 86400000));
      res.json({ user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar || "", plan: user.plan, trialActive: user.trialActive, planExpiresAt: user.planExpiresAt } });
    } catch {
      res.status(500).json({ error: "Google authentication failed" });
    }
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ error: "User not found" });
    console.log(`Password reset requested for: ${req.body.email}`);
    res.json({ message: "Reset link sent to your email" });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie("token", authCookieOptions());
    res.json({ message: "Logged out" });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      const token = req.cookies.token;
      if (!token) return res.status(401).json({ error: "Not authenticated" });
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = await User.findById(decoded.userId).select("-password");
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json({ user });
    } catch {
      res.status(401).json({ error: "Invalid token" });
    }
  });

  // ─── TASK ROUTES ───────────────────────────────────────────────────────────

  app.get("/api/tasks", authenticate, async (req: any, res) => {
    try {
      const tasks = await Task.find({
        $or: [{ userId: req.user._id }, { assignedTo: req.user._id }],
      })
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 });
      res.json({ tasks });
    } catch { res.status(500).json({ error: "Failed to fetch tasks" }); }
  });

  app.post("/api/tasks", authenticate, async (req: any, res) => {
    try {
      const body = req.body ?? {};
      const data = taskCreateSchema.parse({
        ...body,
        dueDate: body.dueDate || null,
        reminderAt: body.reminderAt || null,
        assignedTo: body.assignedTo || null,
      });

      let taskAttachment: Record<string, unknown> | undefined;
      if (body.attachment?.filename && body.attachment?.data) {
        const buffer = Buffer.from(body.attachment.data, "base64");
        const validErr = validateTaskFileUpload(body.attachment.filename, buffer.length);
        if (validErr) return res.status(400).json({ error: validErr });
        const safeName = `task-attach-${Date.now()}-${body.attachment.filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const storagePath = path.join(UPLOADS_DIR, safeName);
        fs.writeFileSync(storagePath, buffer);
        taskAttachment = {
          filename: body.attachment.filename,
          mimeType: body.attachment.mimeType || "application/octet-stream",
          size: buffer.length,
          storagePath,
        };
      }

      const task = await new Task({
        title: data.title,
        description: data.description,
        priority: data.priority,
        dependencies: data.dependencies,
        boardStatus: data.boardStatus,
        userId: req.user._id,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        reminderAt: data.reminderAt ? new Date(data.reminderAt) : undefined,
        assignedTo: data.assignedTo || undefined,
        ...(taskAttachment ? { taskAttachment } : {}),
      }).save();

      await new Notification({ userId: req.user._id, taskId: task._id, message: `Task "${task.title}" was created.` }).save();
      if (data.assignedTo && data.assignedTo !== req.user._id.toString()) {
        await new Notification({
          userId: data.assignedTo,
          taskId: task._id,
          message: `📋 ${req.user.name} assigned you a task: "${task.title}".`,
        }).save();
      }
      const populated = await Task.findById(task._id).populate("assignedTo", "name email");
      res.status(201).json({ task: populated });
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ error: e.issues[0].message });
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.patch("/api/tasks/bulk/update", authenticate, async (req: any, res) => {
    try {
      const { ids, updates } = req.body;
      if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: "No IDs provided" });
      const result = await Task.updateMany({ _id: { $in: ids }, userId: req.user._id }, { ...updates, updatedAt: Date.now() });
      res.json({ message: `${result.modifiedCount} tasks updated` });
    } catch { res.status(500).json({ error: "Bulk update failed" }); }
  });

  app.delete("/api/tasks/bulk/delete", authenticate, async (req: any, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: "No IDs provided" });
      const result = await Task.deleteMany({ _id: { $in: ids }, userId: req.user._id });
      res.json({ message: `${result.deletedCount} tasks deleted` });
    } catch { res.status(500).json({ error: "Bulk delete failed" }); }
  });

  app.patch("/api/tasks/:id", authenticate, async (req: any, res) => {
    try {
      const existing = await findAccessibleTask(req.params.id, req.user._id);
      if (!existing) return res.status(404).json({ error: "Task not found" });
      const isOwner = existing.userId.toString() === req.user._id.toString();

      const { title, description, completed, priority, dueDate, dependencies, reminderAt, assignedTo, boardStatus } = req.body;
      const updates: Record<string, unknown> = { updatedAt: Date.now() };

      if (isOwner) {
        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (priority !== undefined) updates.priority = priority;
        if (dueDate !== undefined) updates.dueDate = dueDate;
        if (dependencies !== undefined) updates.dependencies = dependencies;
        if (reminderAt !== undefined) {
          updates.reminderAt = reminderAt;
          updates.reminderSent = false;
        }
        if (assignedTo !== undefined) {
          updates.assignedTo = assignedTo || null;
          if (assignedTo && assignedTo !== req.user._id.toString()) {
            await new Notification({
              userId: assignedTo,
              taskId: existing._id,
              message: `${req.user.name} assigned you task "${existing.title}".`,
            }).save();
          }
        }
      }

      if (completed !== undefined) {
        updates.completed = completed;
        updates.boardStatus = completed ? "done" : (boardStatus || (existing.boardStatus === "done" ? "todo" : existing.boardStatus));
        if (completed) updates.overdueNotified = false;
      } else if (boardStatus !== undefined) {
        updates.boardStatus = boardStatus;
        if (boardStatus === "done") {
          updates.completed = true;
          updates.overdueNotified = false;
        } else if (existing.completed) updates.completed = false;
      }

      if (dueDate !== undefined && isOwner) {
        const newDue = dueDate ? new Date(dueDate) : null;
        if (!newDue || newDue >= new Date()) updates.overdueNotified = false;
      }

      const task = await Task.findByIdAndUpdate(existing._id, updates, { new: true }).populate("assignedTo", "name email");
      res.json({ task });
    } catch { res.status(500).json({ error: "Failed to update task" }); }
  });

  app.delete("/api/tasks/:id", authenticate, async (req: any, res) => {
    try {
      const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
      if (!task) return res.status(404).json({ error: "Task not found" });
      const files = await TaskFile.find({ taskId: task._id });
      for (const f of files) {
        try { fs.unlinkSync(f.storagePath); } catch {}
      }
      if (task.taskAttachment?.storagePath) { try { fs.unlinkSync(task.taskAttachment.storagePath); } catch {} }
      if (task.submission?.storagePath) { try { fs.unlinkSync(task.submission.storagePath); } catch {} }
      await TaskFile.deleteMany({ taskId: task._id });
      await Comment.deleteMany({ taskId: task._id });
      res.json({ message: "Task deleted" });
    } catch { res.status(500).json({ error: "Failed to delete task" }); }
  });

  // ─── TASK ATTACHMENT (admin-uploaded file) ──────────────────────────────────
  app.get("/api/tasks/:id/attachment", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const att = task.taskAttachment;
      if (!att?.storagePath) return res.status(404).json({ error: "No attachment" });
      if (!fs.existsSync(att.storagePath)) return res.status(404).json({ error: "File not found" });
      res.setHeader("Content-Disposition", `attachment; filename="${att.filename}"`);
      res.setHeader("Content-Type", att.mimeType || "application/octet-stream");
      res.sendFile(path.resolve(att.storagePath));
    } catch { res.status(500).json({ error: "Failed to download attachment" }); }
  });

  // ─── TASK SUBMISSION (member submits work) ──────────────────────────────────
  app.post("/api/tasks/:id/submit", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const assignedId = task.assignedTo?.toString();
      if (assignedId !== req.user._id.toString())
        return res.status(403).json({ error: "Only the assigned member can submit this task" });

      const { text, filename, mimeType, data: fileData } = req.body;
      if (!text?.trim() && !filename)
        return res.status(400).json({ error: "Please provide a text answer or upload a file." });

      const submission: Record<string, unknown> = {
        text: text?.trim() || "",
        submittedBy: req.user._id,
        submittedAt: new Date(),
      };

      if (filename && fileData) {
        const buffer = Buffer.from(fileData, "base64");
        const validErr = validateTaskFileUpload(filename, buffer.length);
        if (validErr) return res.status(400).json({ error: validErr });
        // remove old submission file if any
        if (task.submission?.storagePath) { try { fs.unlinkSync(task.submission.storagePath); } catch {} }
        const safeName = `task-sub-${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const storagePath = path.join(UPLOADS_DIR, safeName);
        fs.writeFileSync(storagePath, buffer);
        submission.filename = filename;
        submission.mimeType = mimeType || "application/octet-stream";
        submission.size = buffer.length;
        submission.storagePath = storagePath;
      }

      const updated = await Task.findByIdAndUpdate(
        task._id,
        { submission, completed: true, boardStatus: "done", updatedAt: Date.now() },
        { new: true }
      ).populate("assignedTo", "name email");

      // Notify task owner (admin)
      if (task.userId.toString() !== req.user._id.toString()) {
        await new Notification({
          userId: task.userId,
          taskId: task._id,
          message: `✅ ${req.user.name} submitted work for task "${task.title}".`,
        }).save();
      }

      res.json({ task: updated });
    } catch { res.status(500).json({ error: "Failed to submit task" }); }
  });

  app.get("/api/tasks/:id/submission-file", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const sub = task.submission;
      if (!sub?.storagePath) return res.status(404).json({ error: "No submission file" });
      if (!fs.existsSync(sub.storagePath)) return res.status(404).json({ error: "File not found" });
      res.setHeader("Content-Disposition", `attachment; filename="${sub.filename}"`);
      res.setHeader("Content-Type", sub.mimeType || "application/octet-stream");
      res.sendFile(path.resolve(sub.storagePath));
    } catch { res.status(500).json({ error: "Failed to download submission file" }); }
  });

  // Rate a submitted task (owner/admin only)
  app.patch("/api/tasks/:id/rate", authenticate, async (req: any, res) => {
    try {
      const { rating } = req.body as { rating: "bad" | "good" | "best" };
      if (!["bad", "good", "best"].includes(rating))
        return res.status(400).json({ error: "Rating must be bad, good, or best" });
      const task = await Task.findOne({ _id: req.params.id, userId: req.user._id })
        .populate("assignedTo", "name email role");
      if (!task) return res.status(403).json({ error: "Task not found or you are not the owner" });
      if (!task.submission?.submittedAt)
        return res.status(400).json({ error: "Cannot rate a task that has not been submitted yet" });
      task.submission.rating = rating as any;
      task.submission.ratedAt = new Date();
      await task.save();
      // Notify the member about the rating
      if (task.submission.submittedBy) {
        const ratingLabel = rating === "best" ? "⭐ Best" : rating === "good" ? "👍 Good" : "👎 Bad";
        await new Notification({
          userId: task.submission.submittedBy,
          message: `Your submission for "${task.title}" was rated: ${ratingLabel}`,
          type: "task",
        }).save();
      }
      res.json({ task });
    } catch { res.status(500).json({ error: "Failed to rate task" }); }
  });

  // ─── TASK COMMENTS ─────────────────────────────────────────────────────────

  app.get("/api/tasks/:id/comments", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const comments = await Comment.find({ taskId: task._id })
        .populate("userId", "name email")
        .sort({ createdAt: 1 });
      res.json({ comments });
    } catch { res.status(500).json({ error: "Failed to fetch comments" }); }
  });

  app.post("/api/tasks/:id/comments", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const text = (req.body.text || "").trim();
      if (!text) return res.status(400).json({ error: "Comment text required" });
      const comment = await new Comment({ taskId: task._id, userId: req.user._id, text }).save();
      const populated = await Comment.findById(comment._id).populate("userId", "name email");
      await notifyTaskStakeholders(task, req.user._id, req.user.name, "commented");
      res.status(201).json({ comment: populated });
    } catch { res.status(500).json({ error: "Failed to add comment" }); }
  });

  app.delete("/api/tasks/:taskId/comments/:commentId", authenticate, async (req: any, res) => {
    try {
      const comment = await Comment.findOne({ _id: req.params.commentId, userId: req.user._id });
      if (!comment) return res.status(404).json({ error: "Comment not found" });
      await comment.deleteOne();
      res.json({ message: "Deleted" });
    } catch { res.status(500).json({ error: "Failed to delete comment" }); }
  });

  // ─── TASK FILES ────────────────────────────────────────────────────────────

  app.get("/api/tasks/:id/files", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const files = await TaskFile.find({ taskId: task._id }).populate("userId", "name").sort({ createdAt: -1 });
      res.json({ files });
    } catch { res.status(500).json({ error: "Failed to fetch files" }); }
  });

  app.post("/api/tasks/:id/files", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.id, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const { filename, mimeType, data } = req.body;
      if (!filename || !data) return res.status(400).json({ error: "filename and data required" });
      const buffer = Buffer.from(data, "base64");
      const validationError = validateTaskFileUpload(filename, buffer.length);
      if (validationError) return res.status(400).json({ error: validationError });
      const safeName = `task-${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = path.join(UPLOADS_DIR, safeName);
      fs.writeFileSync(storagePath, buffer);
      const file = await new TaskFile({
        taskId: task._id,
        userId: req.user._id,
        filename,
        mimeType: mimeType || "application/octet-stream",
        size: buffer.length,
        storagePath,
      }).save();
      await notifyTaskStakeholders(
        task,
        req.user._id,
        req.user.name,
        `attached "${filename}"`
      );
      const populated = await TaskFile.findById(file._id).populate("userId", "name email");
      res.status(201).json({ file: populated });
    } catch { res.status(500).json({ error: "Failed to upload file" }); }
  });

  app.get("/api/tasks/:taskId/files/:fileId/download", authenticate, async (req: any, res) => {
    try {
      const task = await findAccessibleTask(req.params.taskId, req.user._id);
      if (!task) return res.status(404).json({ error: "Task not found" });
      const file = await TaskFile.findOne({ _id: req.params.fileId, taskId: task._id });
      if (!file || !fs.existsSync(file.storagePath)) return res.status(404).json({ error: "File not found" });
      res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
      res.setHeader("Content-Type", file.mimeType);
      res.sendFile(path.resolve(file.storagePath));
    } catch { res.status(500).json({ error: "Failed to download file" }); }
  });

  app.delete("/api/tasks/:taskId/files/:fileId", authenticate, async (req: any, res) => {
    try {
      const file = await TaskFile.findOne({ _id: req.params.fileId, userId: req.user._id });
      if (!file) return res.status(404).json({ error: "File not found" });
      try { fs.unlinkSync(file.storagePath); } catch {}
      await file.deleteOne();
      res.json({ message: "Deleted" });
    } catch { res.status(500).json({ error: "Failed to delete file" }); }
  });

  // ─── PRIVATE 1-ON-1 CHAT ───────────────────────────────────────────────────

  app.get("/api/chat/unread-total", authenticate, async (req: any, res) => {
    try {
      const total = await ChatMessage.countDocuments({
        participantIds: req.user._id,
        userId: { $ne: req.user._id },
        readBy: { $not: { $elemMatch: { userId: req.user._id } } },
      });
      res.json({ total });
    } catch { res.status(500).json({ error: "Failed to count unread messages" }); }
  });

  app.get("/api/chat/conversations", authenticate, async (req: any, res) => {
    try {
      const myId = req.user._id;
      const myIdStr = myId.toString();

      // fetch all messages for this user (newest first), excluding hard-deleted-for-me
      const messages = await ChatMessage.find({
        participantIds: myId,
        deletedFor: { $ne: myId },
      }).sort({ createdAt: -1 }).limit(1000);

      // group by partner; pick the most-recent visible message per partner
      const partnerLastMsg = new Map<string, typeof messages[0]>();
      for (const m of messages) {
        const ids = (m.participantIds || []).map((p: mongoose.Types.ObjectId) => p.toString());
        if (ids.length !== 2) continue;
        const partnerId = ids.find(id => id !== myIdStr);
        if (!partnerId) continue;
        if (!partnerLastMsg.has(partnerId)) partnerLastMsg.set(partnerId, m);
      }

      const conversations: {
        partnerId: string;
        partnerName: string;
        partnerEmail: string;
        partnerRole: string;
        lastText: string;
        lastAt: string;
        unreadCount: number;
      }[] = [];

      for (const [partnerId, m] of partnerLastMsg) {
        const partner = await User.findById(partnerId).select("name email role");
        const unreadCount = await ChatMessage.countDocuments({
          participantIds: m.participantIds,
          userId: { $ne: myId },
          deletedFor: { $ne: myId },
          readBy: { $not: { $elemMatch: { userId: myId } } },
        });

        // compute preview text — deleted-for-everyone messages show nothing in sidebar
        let lastText: string;
        if (m.deletedForEveryone) {
          lastText = "";
        } else if (m.messageType === "file") {
          lastText = m.text || "📎 File";
        } else {
          lastText = m.text || "";
        }

        conversations.push({
          partnerId,
          partnerName: partner?.name || "Unknown",
          partnerEmail: partner?.email || "",
          partnerRole: (partner as any)?.role || "user",
          lastText,
          lastAt: m.createdAt.toISOString(),
          unreadCount,
        });
      }

      // sort by most-recent first
      conversations.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
      res.json({ conversations });
    } catch { res.status(500).json({ error: "Failed to fetch conversations" }); }
  });

  app.get("/api/chat/messages", authenticate, async (req: any, res) => {
    try {
      const recipient = await resolveChatRecipient(req, res, req.query.with);
      if (!recipient) return;
      const myId = req.user._id;
      const participantIds = buildParticipantObjectIds(myId.toString(), recipient._id.toString());
      const since = req.query.since ? new Date(req.query.since as string) : null;
      const filter: Record<string, unknown> = {
        participantIds,
        deletedFor: { $ne: myId },
      };
      if (since && !isNaN(since.getTime())) filter.createdAt = { $gt: since };
      const messages = await ChatMessage.find(filter)
        .populate("userId", "name email role")
        .populate("readBy.userId", "name email role")
        .sort({ createdAt: 1 })
        .limit(since ? 100 : 200);
      const sanitized = messages.map(m => {
        const obj = sanitizeChatMessage(m);
        if (obj.deletedForEveryone) {
          obj.text = "This message was deleted.";
          obj.messageType = "text";
          obj.attachment = undefined;
        }
        delete obj.deletedFor;
        return obj;
      });
      res.json({ messages: sanitized });
    } catch { res.status(500).json({ error: "Failed to fetch messages" }); }
  });

  app.post("/api/chat/messages/delete-for-me", authenticate, async (req: any, res) => {
    try {
      const { messageIds } = req.body;
      if (!Array.isArray(messageIds) || messageIds.length === 0)
        return res.status(400).json({ error: "messageIds array required" });
      const myId = req.user._id;
      const result = await ChatMessage.updateMany(
        { _id: { $in: messageIds }, participantIds: myId },
        { $addToSet: { deletedFor: myId } }
      );
      res.json({ deleted: result.modifiedCount });
    } catch { res.status(500).json({ error: "Failed to delete messages" }); }
  });

  app.post("/api/chat/messages/delete-for-everyone", authenticate, async (req: any, res) => {
    try {
      const { messageIds } = req.body;
      if (!Array.isArray(messageIds) || messageIds.length === 0)
        return res.status(400).json({ error: "messageIds array required" });
      const myId = req.user._id;
      const messages = await ChatMessage.find({ _id: { $in: messageIds } });
      const notOwned = messages.filter(m => m.userId.toString() !== myId.toString());
      if (notOwned.length > 0)
        return res.status(403).json({ error: "You can only delete your own messages for everyone" });
      const now = new Date();
      await ChatMessage.updateMany(
        { _id: { $in: messageIds }, userId: myId },
        { $set: { deletedForEveryone: true, deletedForEveryoneAt: now } }
      );
      res.json({ deleted: messageIds.length });
    } catch { res.status(500).json({ error: "Failed to delete messages" }); }
  });

  app.post("/api/chat/mark-read", authenticate, async (req: any, res) => {
    try {
      const recipient = await resolveChatRecipient(req, res, req.body.recipientId);
      if (!recipient) return;
      const userId = req.user._id;
      const now = new Date();
      const participantIds = buildParticipantObjectIds(userId.toString(), recipient._id.toString());
      await ChatMessage.updateMany(
        {
          participantIds,
          userId: { $ne: userId },
          readBy: { $not: { $elemMatch: { userId } } },
        },
        { $push: { readBy: { userId, readAt: now } } }
      );
      res.json({ message: "Marked as read" });
    } catch { res.status(500).json({ error: "Failed to mark messages as read" }); }
  });

  app.post("/api/chat/messages", authenticate, async (req: any, res) => {
    try {
      const recipient = await resolveChatRecipient(req, res, req.body.recipientId);
      if (!recipient) return;
      const text = (req.body.text || "").trim();
      if (!text) return res.status(400).json({ error: "Message required" });
      const participantIds = buildParticipantObjectIds(req.user._id.toString(), recipient._id.toString());
      const msg = await new ChatMessage({
        userId: req.user._id,
        participantIds,
        text,
        messageType: "text",
      }).save();
      const populated = await ChatMessage.findById(msg._id)
        .populate("userId", "name email role")
        .populate("readBy.userId", "name email role");
      res.status(201).json({ message: sanitizeChatMessage(populated) });
    } catch { res.status(500).json({ error: "Failed to send message" }); }
  });

  app.post("/api/chat/files", authenticate, async (req: any, res) => {
    try {
      const recipient = await resolveChatRecipient(req, res, req.body.recipientId);
      if (!recipient) return;
      const { filename, mimeType, data, caption } = req.body;
      if (!filename || !data) return res.status(400).json({ error: "filename and data required" });
      const buffer = Buffer.from(data, "base64");
      if (buffer.length > MAX_FILE_BYTES) return res.status(400).json({ error: "File exceeds 5MB limit" });
      const safeName = `chat-${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = path.join(UPLOADS_DIR, safeName);
      fs.writeFileSync(storagePath, buffer);
      const text = (caption || "").trim() || `📎 ${filename}`;
      const participantIds = buildParticipantObjectIds(req.user._id.toString(), recipient._id.toString());
      const msg = await new ChatMessage({
        userId: req.user._id,
        participantIds,
        text,
        messageType: "file",
        attachment: {
          filename,
          mimeType: mimeType || "application/octet-stream",
          size: buffer.length,
          storagePath,
        },
      }).save();
      const populated = await ChatMessage.findById(msg._id)
        .populate("userId", "name email role")
        .populate("readBy.userId", "name email role");
      res.status(201).json({ message: sanitizeChatMessage(populated) });
    } catch { res.status(500).json({ error: "Failed to upload file" }); }
  });

  app.get("/api/chat/messages/:id/file", authenticate, async (req: any, res) => {
    try {
      const msg = await ChatMessage.findById(req.params.id);
      if (!msg || msg.messageType !== "file" || !msg.attachment?.storagePath) {
        return res.status(404).json({ error: "File not found" });
      }
      if (!userIsInPrivateChat(msg.participantIds, req.user._id.toString())) {
        return res.status(403).json({ error: "Access denied" });
      }
      if (!fs.existsSync(msg.attachment.storagePath)) {
        return res.status(404).json({ error: "File not found" });
      }
      res.setHeader("Content-Disposition", `inline; filename="${msg.attachment.filename}"`);
      res.setHeader("Content-Type", msg.attachment.mimeType || "application/octet-stream");
      res.sendFile(path.resolve(msg.attachment.storagePath));
    } catch { res.status(500).json({ error: "Failed to download file" }); }
  });

  // ─── NOTIFICATION ROUTES ───────────────────────────────────────────────────

  app.get("/api/notifications", authenticate, async (req: any, res) => {
    try {
      const notifications = await Notification.find({ userId: req.user._id, type: { $ne: "chat" } }).sort({ createdAt: -1 }).limit(50);
      res.json({ notifications });
    } catch { res.status(500).json({ error: "Failed to fetch notifications" }); }
  });

  app.patch("/api/notifications/:id/read", authenticate, async (req: any, res) => {
    try {
      await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read: true });
      res.json({ message: "Marked as read" });
    } catch { res.status(500).json({ error: "Failed to update" }); }
  });

  app.patch("/api/notifications/read-all", authenticate, async (req: any, res) => {
    try {
      await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
      res.json({ message: "All marked as read" });
    } catch { res.status(500).json({ error: "Failed to update" }); }
  });

  app.delete("/api/notifications/:id", authenticate, async (req: any, res) => {
    try {
      await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
      res.json({ message: "Deleted" });
    } catch { res.status(500).json({ error: "Failed to delete" }); }
  });

  // ─── TEAM ROUTES ───────────────────────────────────────────────────────────

  app.get("/api/team", authenticate, async (req: any, res) => {
    try {
      const me = req.user;
      let members;
      if (me.role === "admin") {
        // Admin sees only themselves + members they personally created
        members = await User.find({
          $or: [{ _id: me._id }, { createdBy: me._id }],
        }).select("-password").sort({ createdAt: 1 });
      } else {
        // Non-admin sees themselves + the admin who created them + fellow members in the same group
        const myDoc = await User.findById(me._id).select("createdBy");
        const adminId = myDoc?.createdBy;
        if (adminId) {
          members = await User.find({
            $or: [{ _id: me._id }, { _id: adminId }, { createdBy: adminId }],
          }).select("-password").sort({ createdAt: 1 });
        } else {
          members = await User.find({ _id: me._id }).select("-password");
        }
      }
      res.json({ members });
    } catch { res.status(500).json({ error: "Failed to fetch team" }); }
  });

  app.post("/api/team/invite", authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== "admin") return res.status(403).json({ error: "Only admins can invite" });
      const { email, role, name, password } = req.body;
      if (!email) return res.status(400).json({ error: "Email required" });
      if (!password || password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });
      if (await User.findOne({ email })) return res.status(400).json({ error: "A user with this email already exists" });

      // Enforce member limits — count only members this admin created
      const adminUser = await User.findById(req.user._id).select("plan");
      const plan = adminUser?.plan || "free";
      const memberLimit = plan === "business" ? Infinity : plan === "pro" ? 15 : 3;
      const currentCount = await User.countDocuments({ createdBy: req.user._id });
      if (currentCount >= memberLimit) {
        return res.status(403).json({ error: `Your ${plan} plan allows a maximum of ${memberLimit} team members. Upgrade to add more.` });
      }

      const memberName = name?.trim() || email.split("@")[0];
      const hashed = await bcrypt.hash(password, 10);
      const user = await new User({ name: memberName, email, password: hashed, role: role || "user", createdBy: req.user._id }).save();
      await new Notification({ userId: req.user._id, message: `You added ${memberName} (${email}) to the team.` }).save();
      res.json({
        message: "Member created successfully.",
        user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        credentials: { email, password },
      });
    } catch { res.status(500).json({ error: "Failed to create member" }); }
  });

  app.patch("/api/team/:id/role", authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== "admin") return res.status(403).json({ error: "Only admins can change roles" });
      const { role } = req.body;
      if (!["user", "manager", "admin"].includes(role)) return res.status(400).json({ error: "Invalid role" });
      // Only allow changing roles of members this admin created
      const member = await User.findOne({ _id: req.params.id, createdBy: req.user._id });
      if (!member) return res.status(403).json({ error: "You can only manage members you created" });
      await User.findByIdAndUpdate(req.params.id, { role });
      res.json({ member: { ...member.toObject(), role, password: undefined } });
    } catch { res.status(500).json({ error: "Failed to update role" }); }
  });

  app.delete("/api/team/:id", authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== "admin") return res.status(403).json({ error: "Only admins can remove members" });
      if (req.params.id === req.user._id.toString()) return res.status(400).json({ error: "Cannot remove yourself" });
      // Only allow deleting members this admin created
      const member = await User.findOne({ _id: req.params.id, createdBy: req.user._id });
      if (!member) return res.status(403).json({ error: "You can only remove members you created" });
      await User.findByIdAndDelete(req.params.id);
      await Task.deleteMany({ userId: req.params.id });
      await Notification.deleteMany({ userId: req.params.id });
      res.json({ message: "Member removed" });
    } catch { res.status(500).json({ error: "Failed to remove member" }); }
  });

  // Bulk delete members (admin only, only own members)
  app.delete("/api/team", authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== "admin") return res.status(403).json({ error: "Only admins can remove members" });
      const { ids } = req.body as { ids: string[] };
      if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: "ids array required" });
      // Filter to only ids this admin created
      const owned = await User.find({ _id: { $in: ids }, createdBy: req.user._id }).select("_id");
      const ownedIds = owned.map(u => u._id);
      if (ownedIds.length === 0) return res.status(403).json({ error: "None of the selected members belong to you" });
      await User.deleteMany({ _id: { $in: ownedIds } });
      await Task.deleteMany({ userId: { $in: ownedIds } });
      await Notification.deleteMany({ userId: { $in: ownedIds } });
      res.json({ deleted: ownedIds.length });
    } catch { res.status(500).json({ error: "Failed to remove members" }); }
  });

  // ─── USER SETTINGS ROUTES ──────────────────────────────────────────────────

  app.patch("/api/user/profile", authenticate, async (req: any, res) => {
    try {
      const { name, email, avatar } = req.body;
      if (!name || !email) return res.status(400).json({ error: "Name and email required" });
      if (email !== req.user.email && await User.findOne({ email, _id: { $ne: req.user._id } }))
        return res.status(400).json({ error: "Email already in use" });
      const updates: Record<string, unknown> = { name, email };
      if (typeof avatar === "string") {
        // Allow clearing (empty string) or setting a new data-URL (max ~2 MB base64)
        if (avatar && avatar.length > 3 * 1024 * 1024)
          return res.status(400).json({ error: "Avatar image too large (max 2 MB)" });
        updates.avatar = avatar;
      }
      const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select("-password");
      res.json({ user });
    } catch { res.status(500).json({ error: "Failed to update profile" }); }
  });

  app.patch("/api/user/password", authenticate, async (req: any, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) return res.status(400).json({ error: "Both passwords required" });
      if (newPassword.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
      const user = await User.findById(req.user._id);
      if (!user?.password) return res.status(400).json({ error: "Cannot change password for Google accounts" });
      if (!(await bcrypt.compare(currentPassword, user.password))) return res.status(401).json({ error: "Current password incorrect" });
      await User.findByIdAndUpdate(req.user._id, { password: await bcrypt.hash(newPassword, 10) });
      res.json({ message: "Password updated" });
    } catch { res.status(500).json({ error: "Failed to update password" }); }
  });

  app.patch("/api/user/notifications", authenticate, async (req: any, res) => {
    try {
      await User.findByIdAndUpdate(req.user._id, { notifPrefs: req.body });
      res.json({ message: "Preferences saved" });
    } catch { res.status(500).json({ error: "Failed to save preferences" }); }
  });

  app.get("/api/user/integrations", authenticate, async (req: any, res) => {
    try {
      const user = await User.findById(req.user._id).select("integrations");
      res.json({ integrations: user?.integrations || {} });
    } catch { res.status(500).json({ error: "Failed to fetch integrations" }); }
  });

  app.patch("/api/user/integrations", authenticate, async (req: any, res) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.user._id,
        { integrations: req.body },
        { new: true }
      ).select("integrations");
      res.json({ integrations: user?.integrations });
    } catch { res.status(500).json({ error: "Failed to save integrations" }); }
  });

  app.post("/api/integrations/test-slack", authenticate, async (req: any, res) => {
    try {
      const { webhookUrl } = req.body;
      if (!webhookUrl) return res.status(400).json({ error: "Webhook URL required" });
      const r = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `CollaboraX test from ${req.user.name}` }),
      });
      if (!r.ok) return res.status(400).json({ error: "Slack webhook rejected the request" });
      res.json({ message: "Test message sent to Slack" });
    } catch { res.status(500).json({ error: "Failed to reach Slack webhook" }); }
  });

  // ─── DASHBOARD STATS ───────────────────────────────────────────────────────

  app.get("/api/dashboard/stats", authenticate, async (req: any, res) => {
    try {
      const [tasks, teamCount, notifications] = await Promise.all([
        Task.find({ userId: req.user._id }),
        User.countDocuments({ createdBy: req.user._id }),
        Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5),
      ]);
      const now = new Date();
      const completed = tasks.filter(t => t.completed).length;
      const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now).length;
      res.json({
        totalTasks: tasks.length, completedTasks: completed,
        pendingTasks: tasks.length - completed, overdueTasks: overdue,
        teamMembers: teamCount, recentActivity: notifications,
      });
    } catch { res.status(500).json({ error: "Failed to fetch stats" }); }
  });


  // ─── AI TRACKING & ANALYSIS ───────────────────────────────────────────────

  app.get("/api/ai/track", authenticate, async (req: any, res) => {
    try {
      const tracking = await buildTaskTracking(req.user._id);
      res.json({ tracking });
    } catch {
      res.status(500).json({ error: "Failed to track tasks" });
    }
  });

  app.post("/api/ai/analyze", authenticate, async (req: any, res) => {
    try {
      const { tasks } = req.body;
      const tracking = await buildTaskTracking(req.user._id);

      if (!tasks || !tasks.length) {
        return res.json({
          summary: `Tracking ${tracking.progress.total} tasks: ${tracking.progress.completed} completed, ${tracking.progress.pending} pending, ${tracking.progress.overdue} overdue.`,
          suggestions: [],
          tips: tracking.progress.overdue > 0
            ? ["Focus on overdue tasks first.", "Set reminders on pending items without due dates.", "Review task priorities weekly."]
            : ["Keep up the good progress!", "Set due dates on open tasks.", "Use reminders before deadlines."],
          tracking,
        });
      }

      const delayContext = tracking.delayed.length
        ? `\nOverdue tasks (days late): ${tracking.delayed.map(d => `"${d.title}" (${d.daysLate}d)`).join(", ")}`
        : "\nNo overdue tasks.";

      if (!genai) {
        return res.json({
          summary: `Task tracking: ${tracking.progress.completionRate}% complete. ${tracking.progress.overdue} overdue, ${tracking.progress.pending} pending.${delayContext.replace("\n", " ")}`,
          suggestions: [],
          tips: [
            tracking.progress.overdue > 0 ? "Address overdue tasks immediately." : "No overdue tasks — maintain momentum.",
            `${tracking.upcomingReminders.length} upcoming reminder(s) scheduled.`,
            "Add GEMINI_API_KEY for AI priority suggestions.",
          ],
          tracking,
        });
      }

      const taskList = tasks.map((t: any, i: number) =>
        `${i + 1}. id:${t._id} | Title: "${t.title}" | Priority: ${t.priority} | Due: ${t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "not set"} | Completed: ${t.completed}`
      ).join("\n");

      const prompt = `You are a productivity AI assistant for CollaboraX task management app.
Analyze these tasks for prioritization AND progress tracking. Respond ONLY with valid JSON, no markdown.

Tasks:
${taskList}
${delayContext}
Progress: ${tracking.progress.completed}/${tracking.progress.total} completed (${tracking.progress.completionRate}%).

Respond with this exact JSON structure:
{
  "summary": "2-3 sentence overview including progress, delays, and main observations",
  "suggestions": [
    {
      "taskId": "<task _id from input>",
      "title": "<task title>",
      "currentPriority": "<low|medium|high>",
      "suggestedPriority": "<low|medium|high>",
      "reason": "brief reason for the change"
    }
  ],
  "tips": ["tip 1", "tip 2", "tip 3"]
}
Only include suggestions where the priority should actually change. Mention overdue/delayed tasks in summary when relevant. Keep tips concise.`;

      const response = await callGeminiGenerate(prompt);

      const text = response.response.text?.replace(/```json|```/g, "").trim() || "";
      const parsed = JSON.parse(text);

      const taskArr = tasks as any[];
      if (parsed.suggestions) {
        parsed.suggestions = parsed.suggestions.map((s: any) => {
          const match = taskArr.find(t => t.title === s.title || t._id === s.taskId);
          return { ...s, taskId: match?._id || s.taskId };
        });
      }

      res.json({ ...parsed, tracking });
    } catch (err: any) {
      console.error("AI error:", err.message || err);
      const tracking = await buildTaskTracking(req.user._id).catch(() => null);
      const tasks = req.body?.tasks || [];
      if (tracking) {
        const msg = String(err.message || err);
        const note = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")
          ? "Gemini quota reached — showing tracking-based suggestions instead."
          : "AI unavailable — showing tracking-based suggestions instead.";
        return res.json(buildLocalAiFallback(tracking, tasks, note));
      }
      res.status(500).json({ error: "AI analysis failed. Task tracking is still available when you open the assistant." });
    }
  });

  // ─── REMINDER JOB ─────────────────────────────────────────────────────────

  setInterval(async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      const now = new Date();

      const reminderTasks = await Task.find({ reminderAt: { $lte: now }, reminderSent: false, completed: false });
      for (const task of reminderTasks) {
        const owner = await User.findById(task.userId).select("notifPrefs");
        if (!userAllowsNotif(owner?.notifPrefs as Record<string, unknown>, "taskReminders")) continue;
        await new Notification({ userId: task.userId, taskId: task._id, message: `⏰ Reminder: "${task.title}" is due soon!` }).save();
        task.reminderSent = true;
        await task.save();
      }

      const overdueTasks = await Task.find({
        completed: false,
        dueDate: { $lt: now },
        overdueNotified: { $ne: true },
      });
      for (const task of overdueTasks) {
        const owner = await User.findById(task.userId).select("notifPrefs");
        if (!userAllowsNotif(owner?.notifPrefs as Record<string, unknown>, "overdueAlerts")) continue;
        const daysLate = Math.max(1, Math.floor((now.getTime() - new Date(task.dueDate!).getTime()) / 86400000));
        await new Notification({
          userId: task.userId,
          taskId: task._id,
          message: `⚠️ Overdue (${daysLate}d): "${task.title}" needs attention.`,
        }).save();
        task.overdueNotified = true;
        await task.save();
      }
    } catch (e) { console.error("Reminder job error:", e); }
  }, 60000);

  // ─── VITE / STATIC ────────────────────────────────────────────────────────

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 CollaboraX running on port ${PORT} (${IS_PRODUCTION ? "production" : "development"})`);
  });
}

startServer();
