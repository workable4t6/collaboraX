from pathlib import Path

p = Path(r"e:\prijects\CollaboraX-final\src\pages\Tasks.tsx")
lines = p.read_text(encoding="utf-8").splitlines(keepends=True)

out = []
i = 0
while i < len(lines):
    line = lines[i]
    if 'type="date"' in line and i > 0 and 'newTask.dueDate' in lines[i + 1] if i + 1 < len(lines) else False:
        # skip back to calendar div start
        while i > 0 and 'CalendarIcon' not in lines[i]:
            i -= 1
        while i > 0 and '<div className="flex-1 min-w-[140px]' not in lines[i]:
            i -= 1
        # skip until after bell div closes and flex wrap closes
        depth = 0
        started = False
        while i < len(lines):
            if '<div' in lines[i]:
                depth += lines[i].count('<div') - lines[i].count('</div')
                started = True
            if '</div>' in lines[i]:
                depth -= lines[i].count('</motion.div>')
                depth -= lines[i].count('</motion.div>') if False else 0
                depth -= lines[i].count('</div>')
            i += 1
            if started and depth <= 0 and i < len(lines) and lines[i-1].strip() == '</div>':
                # consumed priority row's closing? careful
                break
        # simpler: find marker and slice
        break
    i += 1

text = ''.join(lines)
marker_start = '                      <div className="flex-1 min-w-[140px] flex items-center gap-2 px-3 py-2.5 bg-secondary-50 rounded-xl border border-secondary-100">\n                        <CalendarIcon'
marker_end = '                    </div>\n\n                    {/* Dependency Selector */}'
if marker_start not in text:
    raise SystemExit('start marker missing')
idx = text.find(marker_start)
idx2 = text.find(marker_end, idx)
if idx2 == -1:
    raise SystemExit('end marker missing')
insert = '''                    <TaskDateFields
                      dueDate={newTask.dueDate}
                      reminderAt={newTask.reminderAt}
                      onDueDateChange={v => setNewTask({ ...newTask, dueDate: v })}
                      onReminderChange={v => setNewTask({ ...newTask, reminderAt: v })}
                    />

'''
text = text[:idx] + insert + text[idx2:]
p.write_text(text, encoding='utf-8')
print('done')
