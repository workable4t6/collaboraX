import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const taskCreateSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  dueDate: z.string().optional().nullable(),
  dependencies: z.array(z.string()).optional(),
  reminderAt: z.string().optional().nullable(),
  assignedTo: z.string().optional().nullable(),
  boardStatus: z.enum(["todo", "in_progress", "review", "done"]).optional(),
});
