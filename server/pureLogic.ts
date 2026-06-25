/** Pure server-side logic extracted for white box testing (behavior unchanged). */

export function getFileExtension(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i >= 0 ? filename.slice(i).toLowerCase() : "";
}

const ALLOWED_TASK_FILE_EXTENSIONS = new Set([
  ".pdf", ".doc", ".docx", ".txt", ".rtf",
  ".xls", ".xlsx", ".csv", ".ppt", ".pptx",
  ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg",
  ".zip", ".rar",
  ".md", ".json", ".xml",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function validateTaskFileUpload(filename: string, size: number): string | null {
  const ext = getFileExtension(filename);
  if (!ext || !ALLOWED_TASK_FILE_EXTENSIONS.has(ext)) {
    return "Unsupported file type. Allowed: PDF, Office docs, images, ZIP, TXT, CSV, MD.";
  }
  if (size > MAX_FILE_BYTES) return "File exceeds 5MB limit";
  return null;
}

export function sanitizeChatMessage(msg: any) {
  const obj = msg?.toObject ? msg.toObject() : { ...msg };
  if (obj.attachment?.storagePath) {
    const { storagePath: _, ...safeAttachment } = obj.attachment;
    obj.attachment = safeAttachment;
  }
  return obj;
}

/** Canonical pair of user ids for a private two-person chat (sorted for stable DB queries). */
export function normalizeParticipantIds(userA: string, userB: string): [string, string] {
  const a = String(userA);
  const b = String(userB);
  return a < b ? [a, b] : [b, a];
}

export function userIsInPrivateChat(
  participantIds: { toString(): string }[] | undefined,
  userId: string,
): boolean {
  if (!participantIds || participantIds.length !== 2) return false;
  const uid = String(userId);
  return participantIds.some((p) => p.toString() === uid);
}

export function userAllowsNotif(prefs: Record<string, unknown> | undefined, key: string): boolean {
  if (!prefs || typeof prefs !== "object") return true;
  return prefs[key] !== false;
}

export interface TrackingSnapshot {
  progress: { overdue: number; pending: number; completionRate: number };
  delayed: { taskId: string; title: string; daysLate: number }[];
  upcomingReminders: unknown[];
}

export function buildLocalAiFallback(tracking: TrackingSnapshot, tasks: any[], note?: string) {
  const suggestions: { taskId: string; title: string; currentPriority: string; suggestedPriority: string; reason: string }[] = [];

  for (const d of tracking.delayed) {
    const t = tasks.find((x: any) => x._id === d.taskId || x._id?.toString() === d.taskId);
    if (t && t.priority !== "high") {
      suggestions.push({
        taskId: d.taskId,
        title: d.title,
        currentPriority: t.priority,
        suggestedPriority: "high",
        reason: `${d.daysLate} day(s) overdue — recommended high priority`,
      });
    }
  }

  const soonDue = tasks.filter((t: any) => {
    if (t.completed || !t.dueDate) return false;
    const days = (new Date(t.dueDate).getTime() - Date.now()) / 86400000;
    return days >= 0 && days <= 2 && t.priority === "low";
  });
  for (const t of soonDue.slice(0, 3)) {
    if (!suggestions.some(s => s.taskId === t._id)) {
      suggestions.push({
        taskId: t._id,
        title: t.title,
        currentPriority: t.priority,
        suggestedPriority: "medium",
        reason: "Due within 2 days — consider raising priority",
      });
    }
  }

  const summary = tracking.progress.overdue > 0
    ? `Tracking shows ${tracking.progress.overdue} overdue and ${tracking.progress.pending} pending task(s) (${tracking.progress.completionRate}% complete). Focus on delayed items first.`
    : `Tracking shows ${tracking.progress.pending} pending task(s) with ${tracking.progress.completionRate}% completion rate.`;

  return {
    summary: note ? `${summary} ${note}` : summary,
    suggestions: suggestions.slice(0, 5),
    tips: [
      tracking.progress.overdue > 0 ? "Complete or reschedule overdue tasks today." : "No overdue tasks — keep scheduling ahead.",
      `${tracking.upcomingReminders.length} reminder(s) scheduled — check notification bell.`,
      note || "Smart suggestions generated from task tracking data.",
    ],
    tracking,
    aiFallback: true,
  };
}
