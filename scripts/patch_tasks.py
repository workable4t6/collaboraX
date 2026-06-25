from pathlib import Path

p = Path(r"e:\prijects\CollaboraX-final\src\pages\Tasks.tsx")
text = p.read_text(encoding="utf-8")

start = text.find("          <div className=\"flex items-center gap-3\">")
end = text.find("            <motion.button", start)
if start == -1 or end == -1:
    raise SystemExit(f"markers not found start={start} end={end}")

replacement = """          <motion.div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <TaskViewSwitcher viewMode={viewMode} onChange={setViewMode} />
"""
# fix motion.div -> div in replacement
replacement = replacement.replace("motion.div", "div")

text = text[:start] + replacement + text[end:]
p.write_text(text, encoding="utf-8")
print("patched view switcher")
