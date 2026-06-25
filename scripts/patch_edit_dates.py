from pathlib import Path

p = Path("src/pages/Tasks.tsx")
text = p.read_text(encoding="utf-8")
marker = "                        {/* Edit Dependency Selector */}"
idx = text.find(marker)
if idx < 0:
    raise SystemExit("marker not found")
start = text.rfind("                        <motion.div", 0, idx)
if start < 0:
    start = text.rfind("                        <motion.div", 0, idx)
if start < 0:
    start = text.rfind('                        <div className="flex items-center gap-3">\n', 0, idx)
    # find the one right before Edit Dependency - last occurrence before idx
    pos = 0
    start = -1
    needle = '                        <div className="flex items-center gap-3">\n'
    while True:
        i = text.find(needle, pos)
        if i < 0 or i >= idx:
            break
        start = i
        pos = i + 1

snippet_start = text.rfind("                        <div className=\"flex items-center gap-3\">", 0, idx)
# get last div with gap-3 before marker that's the reminder block
candidates = []
needle = '                        <div className="flex items-center gap-3">'
pos = 0
while True:
    i = text.find(needle, pos)
    if i < 0 or i >= idx:
        break
    candidates.append(i)
    pos = i + 1

if not candidates:
    raise SystemExit("no candidates")
start = candidates[-1]
end = idx
old = text[start:end]
new = """                        <TaskDateFields
                          size="sm"
                          dueDate={editingTask.dueDate ? new Date(editingTask.dueDate).toISOString().split('T')[0] : ''}
                          reminderAt={editingTask.reminderAt ? new Date(editingTask.reminderAt).toISOString().slice(0, 16) : ''}
                          onDueDateChange={v => setEditingTask({ ...editingTask, dueDate: v })}
                          onReminderChange={v => setEditingTask({ ...editingTask, reminderAt: v })}
                        />

"""
print("OLD block repr:", repr(old[:120]))
text = text[:start] + new + text[end:]
p.write_text(text, encoding="utf-8")
print("patched")
