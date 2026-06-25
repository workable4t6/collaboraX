# CollaboraX — White Box Testing Report

**Project:** CollaboraX — Collaborative Task Management System  
**Document Section:** 5.3 White Box Test Cases & 5.3.1 Cyclomatic Complexity  
**University:** University of Lahore (Final Year Project)  
**Test Framework:** Vitest  
**Test Date:** May 2026  
**Total Test Cases:** 41  
**Test Result:** ✅ All 41 passed

---

## 5.3 White Box Test Cases

### 5.3.0 Introduction

**White box testing** (also called glass box, clear box, open box, logic-driven, path-driven, or structural testing) is a software testing technique that examines the **internal structure and logic of the program** and derives test data from the code paths, branches, and conditions.

Unlike black box testing (which tests inputs/outputs without knowing internal code), white box testing ensures that:

- Every decision branch (`if`, `else`, `switch`) is exercised
- Boundary conditions are tested
- Logic errors inside functions are detected early

For CollaboraX, white box testing was applied to **five main modules** that contain core business logic:

| # | Module | Source File | Purpose |
|---|--------|-------------|---------|
| 1 | File Upload Validation | `src/lib/fileUpload.ts` | Validates task/chat attachment types and sizes |
| 2 | Task Utilities | `src/lib/taskUtils.ts` | Priority styling and assignee name resolution |
| 3 | Task Filtering & Sorting | `src/lib/applyTaskFilters.ts` | Tasks page filter, search, and sort logic |
| 4 | Server Business Logic | `server/pureLogic.ts` | File validation, chat sanitization, notifications, AI fallback |
| 5 | Auth & Task Schemas | `server/schemas.ts` | Signup and task creation input validation (Zod) |

**How to run tests:**

```bash
npm test
```

---

## 5.3.1 Cyclomatic Complexity

### Definition

**Cyclomatic complexity** measures the structural complexity of a program by counting the number of **linearly independent paths** through the code. It is calculated using a **Control Flow Graph (CFG)**.

**Formula:**

```
V(G) = Number of decision points + 1
```

Where a **decision point** is each `if`, `else if`, `for`, `while`, `switch case`, `&&`, `||`, or loop condition.

**Interpretation:**

| V(G) Range | Complexity Level | Risk |
|------------|------------------|------|
| 1 – 10 | Low | Easy to test and maintain |
| 11 – 20 | Moderate | Needs careful testing |
| 21+ | High | Difficult to test; refactor recommended |

---

## Module 1 — File Upload Validation

**File:** `src/lib/fileUpload.ts`

### Source Code Logic

```typescript
function getExtension(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i).toLowerCase() : '';
}

export function validateTaskFile(filename: string, size: number): string | null {
  const ext = getExtension(filename);
  if (!ext || !(TASK_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
    return `Unsupported file type. Allowed: ${TASK_FILE_FORMATS_LABEL}.`;
  }
  if (size > TASK_FILE_MAX_BYTES) {
    return 'File must be under 5MB.';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
```

### Control Flow Graph — `validateTaskFile`

```
        [START]
           |
    [Get extension]
           |
    {Valid extension?} ----No----> [Return "Unsupported type"]
           |
          Yes
           |
    {Size > 5MB?} --------No----> [Return null (valid)]
           |
          Yes
           |
    [Return "File must be under 5MB"]
           |
         [END]
```

### Cyclomatic Complexity

| Decision Point | Description |
|----------------|-------------|
| D1 | `!ext \|\| !includes(ext)` — invalid extension |
| D2 | `size > TASK_FILE_MAX_BYTES` — file too large |

**V(G) = 2 + 1 = 3** → **Low complexity**

### White Box Test Cases — `validateTaskFile`

| Test ID | Input | Path Covered | Expected Output | Result |
|---------|-------|--------------|-----------------|--------|
| WB-01 | `report.pdf`, 1024 bytes | Valid ext → size OK | `null` | ✅ Pass |
| WB-02 | `malware.exe`, 1024 bytes | Invalid extension | Error message | ✅ Pass |
| WB-03 | `readme`, 1024 bytes | No extension | Error message | ✅ Pass |
| WB-04 | `large.pdf`, 5242881 bytes | Valid ext → size exceeded | "5MB" error | ✅ Pass |
| WB-05 | `Photo.JPG`, 500 bytes | Uppercase ext normalized | `null` | ✅ Pass |

### Test Code — `validateTaskFile`

```typescript
// tests/fileUpload.whitebox.test.ts
it('WB-01: valid PDF under size limit → success path', () => {
  expect(validateTaskFile('report.pdf', 1024)).toBeNull();
});

it('WB-02: unsupported extension → invalid type path', () => {
  expect(validateTaskFile('malware.exe', 1024)).toContain('Unsupported file type');
});

it('WB-03: missing extension → invalid type path', () => {
  expect(validateTaskFile('readme', 1024)).toContain('Unsupported file type');
});

it('WB-04: file exceeds 5MB → size limit path', () => {
  expect(validateTaskFile('large.pdf', TASK_FILE_MAX_BYTES + 1)).toContain('5MB');
});

it('WB-05: uppercase extension normalized → valid path', () => {
  expect(validateTaskFile('Photo.JPG', 500)).toBeNull();
});
```

### Function: `formatFileSize(bytes)`

**V(G) = 2 + 1 = 3** (two `if` conditions for B/KB/MB paths)

| Test ID | Input | Path | Expected | Result |
|---------|-------|------|----------|--------|
| WB-06 | 512 | Bytes path | `"512 B"` | ✅ Pass |
| WB-07 | 2048 | KB path | `"2.0 KB"` | ✅ Pass |
| WB-08 | 5242880 | MB path | `"5.0 MB"` | ✅ Pass |

### Test Code — `formatFileSize`

```typescript
it('WB-06: bytes path (< 1024)', () => {
  expect(formatFileSize(512)).toBe('512 B');
});

it('WB-07: kilobytes path (< 1 MB)', () => {
  expect(formatFileSize(2048)).toBe('2.0 KB');
});

it('WB-08: megabytes path (>= 1 MB)', () => {
  expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
});
```

---

## Module 2 — Task Utilities

**File:** `src/lib/taskUtils.ts`

### Source Code Logic

```typescript
export function getPriorityStyles(priority: string) {
  switch (priority) {
    case 'high':
      return { badge: 'text-error bg-error/10', border: 'border-l-error', icon: 'text-error' };
    case 'medium':
      return { badge: 'text-warning bg-warning/10', border: 'border-l-warning', icon: 'text-warning' };
    case 'low':
      return { badge: 'text-info bg-info/10', border: 'border-l-info', icon: 'text-info' };
    default:
      return { badge: 'text-secondary-400 bg-secondary-100', border: 'border-l-secondary-200', icon: 'text-secondary-400' };
  }
}

export function getAssigneeName(task: Task, teamMembers: TeamMember[]) {
  if (!task.assignedTo) return null;
  if (typeof task.assignedTo === 'object') return task.assignedTo.name;
  return teamMembers.find(m => m._id === task.assignedTo)?.name ?? null;
}
```

### Control Flow Graph — `getPriorityStyles`

```
[START] → {priority?} → high / medium / low / default → [Return styles] → [END]
```

### Cyclomatic Complexity

Switch with 4 cases (high, medium, low, default) = **4 decision points**

**V(G) = 4 + 1 = 5** → **Low complexity**

### White Box Test Cases — `getPriorityStyles`

| Test ID | Input | Branch | Expected | Result |
|---------|-------|--------|----------|--------|
| WB-09 | `"high"` | high case | error styling | ✅ Pass |
| WB-10 | `"medium"` | medium case | warning styling | ✅ Pass |
| WB-11 | `"low"` | low case | info styling | ✅ Pass |
| WB-12 | `"unknown"` | default case | secondary styling | ✅ Pass |

### Test Code — `getPriorityStyles`

```typescript
it('WB-09: high priority branch', () => {
  const styles = getPriorityStyles('high');
  expect(styles.badge).toContain('error');
});

it('WB-10: medium priority branch', () => {
  const styles = getPriorityStyles('medium');
  expect(styles.badge).toContain('warning');
});

it('WB-11: low priority branch', () => {
  const styles = getPriorityStyles('low');
  expect(styles.badge).toContain('info');
});

it('WB-12: unknown priority → default branch', () => {
  const styles = getPriorityStyles('unknown');
  expect(styles.badge).toContain('secondary');
});
```

### Function: `getAssigneeName(task, teamMembers)`

**V(G) = 3 + 1 = 4**

| Test ID | Input | Path | Expected | Result |
|---------|-------|------|----------|--------|
| WB-13 | No assignee | Early null return | `null` | ✅ Pass |
| WB-14 | Object assignee | Object name path | `"Ali"` | ✅ Pass |
| WB-15 | String ID `"u2"` | Team lookup path | `"Sara"` | ✅ Pass |
| WB-16 | Unknown ID | Lookup miss | `null` | ✅ Pass |

### Test Code — `getAssigneeName`

```typescript
const team: TeamMember[] = [
  { _id: 'u1', name: 'Ali', email: 'ali@test.com' },
  { _id: 'u2', name: 'Sara', email: 'sara@test.com' },
];

const base: Task = {
  _id: 't1', title: 'Test', completed: false, priority: 'medium', createdAt: '2026-01-01',
};

it('WB-13: no assignee → null path', () => {
  expect(getAssigneeName({ ...base, assignedTo: undefined }, team)).toBeNull();
});

it('WB-14: populated assignee object → name from object', () => {
  expect(getAssigneeName({ ...base, assignedTo: { _id: 'u1', name: 'Ali', email: 'a@b.com' } }, team)).toBe('Ali');
});

it('WB-15: assignee ID string → lookup in team', () => {
  expect(getAssigneeName({ ...base, assignedTo: 'u2' }, team)).toBe('Sara');
});

it('WB-16: unknown assignee ID → null fallback', () => {
  expect(getAssigneeName({ ...base, assignedTo: 'missing' }, team)).toBeNull();
});
```

---

## Module 3 — Task Filtering & Sorting

**File:** `src/lib/applyTaskFilters.ts`  
**Used by:** Tasks page (`useTaskFilters` hook)

### Source Code Logic

```typescript
export function applyTaskFilters(
  tasks: Task[],
  sortBy: SortOption,
  sortOrder: 'asc' | 'desc',
  filterBy: FilterOption,
  priorityFilter: PriorityFilter,
  dateFilter: DateFilter,
  searchQuery: string,
): Task[] {
  let result = [...tasks];

  // Path 1: Status filter (active / completed / all)
  if (filterBy === 'active') result = result.filter(t => !t.completed);
  else if (filterBy === 'completed') result = result.filter(t => t.completed);

  // Path 2: Priority filter
  if (priorityFilter !== 'all') {
    result = result.filter(t => t.priority === priorityFilter);
  }

  // Path 3: Date filter (due-today, due-this-week, created-this-week, created-last-month)
  if (dateFilter !== 'all') {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    result = result.filter(t => {
      if (dateFilter === 'due-today') { /* compare due date to today */ }
      if (dateFilter === 'due-this-week') { /* check week range */ }
      if (dateFilter === 'created-this-week') { /* check createdAt */ }
      if (dateFilter === 'created-last-month') { /* check last 30 days */ }
      return true;
    });
  }

  // Path 4: Search by title or description
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    result = result.filter(
      t => t.title.toLowerCase().includes(q) ||
           (t.description?.toLowerCase().includes(q) ?? false),
    );
  }

  // Path 5: Sort (dueDate / priority / status / createdAt)
  const priorityOrder = { high: 3, medium: 2, low: 1 };
  result.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'dueDate') { /* compare due dates */ }
    else if (sortBy === 'priority') { cmp = priorityOrder[a.priority] - priorityOrder[b.priority]; }
    else if (sortBy === 'status') { cmp = Number(a.completed) - Number(b.completed); }
    else { cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  return result;
}
```

> Full source with all date/sort branches: `src/lib/applyTaskFilters.ts` (86 lines)

### Cyclomatic Complexity

This module contains multiple nested decisions (status filter, priority filter, date filter with 4 sub-options, search, sort with 4 modes).

**Estimated V(G) ≈ 18** → **Moderate complexity**

### White Box Test Cases

| Test ID | Scenario | Path Covered | Result |
|---------|----------|--------------|--------|
| WB-17 | Filter `active` | Exclude completed tasks | ✅ Pass |
| WB-18 | Filter `completed` | Only completed tasks | ✅ Pass |
| WB-19 | Priority `high` | Priority filter branch | ✅ Pass |
| WB-20 | Search `"gamma"` | Title match path | ✅ Pass |
| WB-21 | Search `"notes"` | Description match path | ✅ Pass |
| WB-22 | Sort priority asc | Sort comparator branch | ✅ Pass |

### Test Code

```typescript
// tests/applyTaskFilters.whitebox.test.ts
const tasks: Task[] = [
  { _id: '1', title: 'Alpha task', completed: false, priority: 'high', createdAt: '2026-05-01', dueDate: '2026-05-25' },
  { _id: '2', title: 'Beta done', completed: true, priority: 'low', createdAt: '2026-05-10', description: 'notes' },
  { _id: '3', title: 'Gamma pending', completed: false, priority: 'medium', createdAt: '2026-05-15' },
];

it('WB-17: filter active → excludes completed', () => {
  const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'active', 'all', 'all', '');
  expect(result.every(t => !t.completed)).toBe(true);
  expect(result).toHaveLength(2);
});

it('WB-18: filter completed → only completed tasks', () => {
  const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'completed', 'all', 'all', '');
  expect(result).toHaveLength(1);
  expect(result[0].title).toBe('Beta done');
});

it('WB-19: priority filter high → single match', () => {
  const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'high', 'all', '');
  expect(result).toHaveLength(1);
  expect(result[0].priority).toBe('high');
});

it('WB-20: search query matches title', () => {
  const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'all', 'all', 'gamma');
  expect(result).toHaveLength(1);
  expect(result[0].title).toBe('Gamma pending');
});

it('WB-21: search query matches description', () => {
  const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'all', 'all', 'notes');
  expect(result).toHaveLength(1);
  expect(result[0].title).toBe('Beta done');
});

it('WB-22: sort by priority ascending → low before high', () => {
  const result = applyTaskFilters(tasks, 'priority', 'asc', 'all', 'all', 'all', '');
  expect(result[0].priority).toBe('low');
  expect(result[result.length - 1].priority).toBe('high');
});
```

---

## Module 4 — Server Business Logic

**File:** `server/pureLogic.ts`

### 4a. `validateTaskFileUpload(filename, size)`

#### Source Code Logic

```typescript
export function getFileExtension(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i >= 0 ? filename.slice(i).toLowerCase() : "";
}

export function validateTaskFileUpload(filename: string, size: number): string | null {
  const ext = getFileExtension(filename);
  if (!ext || !ALLOWED_TASK_FILE_EXTENSIONS.has(ext)) {
    return "Unsupported file type. Allowed: PDF, Office docs, images, ZIP, TXT, CSV, MD.";
  }
  if (size > MAX_FILE_BYTES) return "File exceeds 5MB limit";
  return null;
}
```

**V(G) = 3** → Low complexity

| Test ID | Input | Path | Result |
|---------|-------|------|--------|
| WB-23 | `slides.docx`, 1000 | Valid file | ✅ Pass |
| WB-24 | `script.bat`, 100 | Invalid type | ✅ Pass |
| WB-25 | `big.zip`, 6000000 | Size exceeded | ✅ Pass |
| WB-26 | `File.PDF` | Extension extraction | ✅ Pass |
| WB-27 | `filename` (no dot) | Empty extension | ✅ Pass |

#### Test Code

```typescript
it('WB-23: valid docx under limit', () => {
  expect(validateTaskFileUpload('slides.docx', 1000)).toBeNull();
});

it('WB-24: blocked extension', () => {
  expect(validateTaskFileUpload('script.bat', 100)).toContain('Unsupported');
});

it('WB-25: exceeds 5MB on server', () => {
  expect(validateTaskFileUpload('big.zip', 6_000_000)).toContain('5MB');
});

it('WB-26: extracts lowercase extension', () => {
  expect(getFileExtension('File.PDF')).toBe('.pdf');
});

it('WB-27: no dot → empty string', () => {
  expect(getFileExtension('filename')).toBe('');
});
```

---

### 4b. `userAllowsNotif(prefs, key)` — Notification Module

#### Source Code Logic

```typescript
export function userAllowsNotif(prefs: Record<string, unknown> | undefined, key: string): boolean {
  if (!prefs || typeof prefs !== "object") return true;
  return prefs[key] !== false;
}
```

**V(G) = 3**

```
[START] → {prefs missing?} → Yes: return true
                         → No: {key === false?} → return false / true
```

| Test ID | prefs | key | Expected | Result |
|---------|-------|-----|----------|--------|
| WB-28 | `undefined` | taskReminders | `true` | ✅ Pass |
| WB-29 | `{ taskReminders: false }` | taskReminders | `false` | ✅ Pass |
| WB-30 | `{ taskReminders: true }` | taskReminders | `true` | ✅ Pass |

#### Test Code

```typescript
it('WB-28: undefined prefs → allow (default on)', () => {
  expect(userAllowsNotif(undefined, 'taskReminders')).toBe(true);
});

it('WB-29: explicit false → block', () => {
  expect(userAllowsNotif({ taskReminders: false }, 'taskReminders')).toBe(false);
});

it('WB-30: explicit true → allow', () => {
  expect(userAllowsNotif({ taskReminders: true }, 'taskReminders')).toBe(true);
});
```

---

### 4c. `sanitizeChatMessage(msg)` — Chat Module

#### Source Code Logic

```typescript
export function sanitizeChatMessage(msg: any) {
  const obj = msg?.toObject ? msg.toObject() : { ...msg };
  if (obj.attachment?.storagePath) {
    const { storagePath: _, ...safeAttachment } = obj.attachment;
    obj.attachment = safeAttachment;
  }
  return obj;
}
```

**V(G) = 4** — removes server file path before sending to client (security)

| Test ID | Input | Path | Result |
|---------|-------|------|--------|
| WB-31 | Message with `storagePath` | Strip sensitive path | ✅ Pass |
| WB-32 | Text-only message | No attachment branch | ✅ Pass |

#### Test Code

```typescript
it('WB-31: strips storagePath from attachment', () => {
  const msg = {
    text: 'hi',
    attachment: { filename: 'a.pdf', storagePath: '/secret/path/a.pdf', size: 100 },
  };
  const safe = sanitizeChatMessage(msg);
  expect(safe.attachment.filename).toBe('a.pdf');
  expect(safe.attachment.storagePath).toBeUndefined();
});

it('WB-32: message without attachment unchanged', () => {
  const msg = { text: 'hello only' };
  expect(sanitizeChatMessage(msg).text).toBe('hello only');
});
```

---

### 4d. `buildLocalAiFallback(...)` — AI Assistant Module

#### Source Code Logic

```typescript
export function buildLocalAiFallback(tracking: TrackingSnapshot, tasks: any[], note?: string) {
  const suggestions = [];

  // Path A: Overdue tasks → suggest high priority
  for (const d of tracking.delayed) {
    const t = tasks.find(x => x._id === d.taskId || x._id?.toString() === d.taskId);
    if (t && t.priority !== "high") {
      suggestions.push({
        taskId: d.taskId, title: d.title,
        currentPriority: t.priority, suggestedPriority: "high",
        reason: `${d.daysLate} day(s) overdue — recommended high priority`,
      });
    }
  }

  // Path B: Due within 2 days + low priority → suggest medium
  const soonDue = tasks.filter(t => {
    if (t.completed || !t.dueDate) return false;
    const days = (new Date(t.dueDate).getTime() - Date.now()) / 86400000;
    return days >= 0 && days <= 2 && t.priority === "low";
  });
  for (const t of soonDue.slice(0, 3)) {
    if (!suggestions.some(s => s.taskId === t._id)) {
      suggestions.push({ /* medium priority suggestion */ });
    }
  }

  // Path C/D: Summary text based on overdue count
  const summary = tracking.progress.overdue > 0
    ? `Tracking shows ${tracking.progress.overdue} overdue...`
    : `Tracking shows ${tracking.progress.pending} pending...`;

  return { summary, suggestions: suggestions.slice(0, 5), tips: [...], tracking, aiFallback: true };
}
```

**V(G) ≈ 8** → Low–moderate

| Test ID | Scenario | Path | Result |
|---------|----------|------|--------|
| WB-33 | Overdue task, medium priority | Suggest high priority | ✅ Pass |
| WB-34 | No overdue tasks | Alternate summary/tips | ✅ Pass |

#### Test Code

```typescript
it('WB-33: overdue task gets high priority suggestion', () => {
  const tracking = {
    progress: { overdue: 1, pending: 2, completionRate: 50 },
    delayed: [{ taskId: 't1', title: 'Late task', daysLate: 3 }],
    upcomingReminders: [{}],
  };
  const tasks = [{ _id: 't1', title: 'Late task', priority: 'medium', completed: false }];
  const result = buildLocalAiFallback(tracking, tasks);
  expect(result.suggestions).toHaveLength(1);
  expect(result.suggestions[0].suggestedPriority).toBe('high');
  expect(result.aiFallback).toBe(true);
});

it('WB-34: no overdue → alternate summary path', () => {
  const clean = {
    progress: { overdue: 0, pending: 1, completionRate: 80 },
    delayed: [], upcomingReminders: [],
  };
  const result = buildLocalAiFallback(clean, []);
  expect(result.summary).toContain('80%');
  expect(result.tips[0]).toContain('No overdue');
});
```

---

## Module 5 — Authentication & Task Validation

**File:** `server/schemas.ts` (Zod validation)

### Source Code Logic

```typescript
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
```

### `signupSchema` — V(G) ≈ 4

| Test ID | Input | Path | Result |
|---------|-------|------|--------|
| WB-35 | Valid name, email, password | Success | ✅ Pass |
| WB-36 | Name too short (`"J"`) | Name validation fail | ✅ Pass |
| WB-37 | Invalid email | Email validation fail | ✅ Pass |
| WB-38 | Password < 8 chars | Password validation fail | ✅ Pass |

#### Test Code — `signupSchema`

```typescript
it('WB-35: valid signup data → pass path', () => {
  const result = signupSchema.safeParse({
    name: 'John Doe', email: 'john@example.com', password: 'password123',
  });
  expect(result.success).toBe(true);
});

it('WB-36: short name → validation fail path', () => {
  const result = signupSchema.safeParse({
    name: 'J', email: 'john@example.com', password: 'password123',
  });
  expect(result.success).toBe(false);
});

it('WB-37: invalid email → validation fail path', () => {
  const result = signupSchema.safeParse({
    name: 'John Doe', email: 'not-an-email', password: 'password123',
  });
  expect(result.success).toBe(false);
});

it('WB-38: short password → validation fail path', () => {
  const result = signupSchema.safeParse({
    name: 'John Doe', email: 'john@example.com', password: 'short',
  });
  expect(result.success).toBe(false);
});
```

### `taskCreateSchema`

| Test ID | Input | Path | Result |
|---------|-------|------|--------|
| WB-39 | Valid title + priority | Success | ✅ Pass |
| WB-40 | Empty title | Title required fail | ✅ Pass |
| WB-41 | Invalid priority `"urgent"` | Enum validation fail | ✅ Pass |

#### Test Code — `taskCreateSchema`

```typescript
it('WB-39: valid task → pass path', () => {
  const result = taskCreateSchema.safeParse({ title: 'New task', priority: 'high' });
  expect(result.success).toBe(true);
});

it('WB-40: empty title → fail path', () => {
  const result = taskCreateSchema.safeParse({ title: '' });
  expect(result.success).toBe(false);
});

it('WB-41: invalid priority enum → fail path', () => {
  const result = taskCreateSchema.safeParse({ title: 'Task', priority: 'urgent' });
  expect(result.success).toBe(false);
});
```

---

## 5.3.2 Test Execution Summary

```
 RUN  vitest run

 Test Files  5 passed (5)
      Tests  41 passed (41)
   Duration  ~2s
```

### Test Files

| File | Tests | Module |
|------|-------|--------|
| `tests/fileUpload.whitebox.test.ts` | 8 | File upload |
| `tests/taskUtils.whitebox.test.ts` | 8 | Task utilities |
| `tests/applyTaskFilters.whitebox.test.ts` | 6 | Task filtering |
| `tests/serverPureLogic.whitebox.test.ts` | 12 | Server logic |
| `tests/authSchemas.whitebox.test.ts` | 7 | Auth validation |

---

## 5.3.3 Conclusion

White box testing was successfully performed on the **main logical modules** of CollaboraX:

1. **File sharing** — client and server file validation  
2. **Tasks** — filtering, sorting, priority, assignee  
3. **Chat** — message sanitization (security path)  
4. **Notifications** — user preference checks  
5. **AI Assistant** — fallback logic when Gemini API unavailable  
6. **Authentication** — signup and task schema validation  

All modules showed **low to moderate cyclomatic complexity** (V(G) between 3 and 18), meaning the code is **testable and maintainable**. All **41 white box test cases passed**, confirming that every major decision path behaves as designed.

Each test case in this report maps directly to:
- **Source code logic** — the function under test  
- **Test code** — the Vitest assertion that exercises a specific path  
- **Test result** — pass/fail confirming correct behavior  

### Recommendations

- Run `npm test` before each demo or deployment
- Keep cyclomatic complexity below 20 for new functions
- Add white box tests when new validation logic is added

---

*This report can be copied directly into Chapter 5 (Testing) of the FYP documentation.*
