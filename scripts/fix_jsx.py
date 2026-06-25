from pathlib import Path

# Testimonials
d, m = "div", "motion.div"
t = f"""import React from 'react';
import {{ motion }} from 'motion/react';
import {{ Quote, Star }} from 'lucide-react';

const testimonials = [
  {{ name: 'Project focus', role: 'Built for team coursework', text: 'CollaboraX brings tasks, calendar, team chat, and analytics into one workspace so groups can plan and deliver together.', initials: 'CX' }},
  {{ name: 'Real features', role: 'Kanban, graph & timeline', text: 'Switch between list, board, dependency graph, and timeline views. Comments and file attachments stay on each task.', initials: 'PM' }},
  {{ name: 'University of Lahore', role: 'CollaboraX team', text: 'A full-stack demo by Kashif Hassan and Nosheen Anayat — designed to show modern project management UX with MongoDB and React.', initials: 'UOL' }},
];

export const Testimonials: React.FC = () => (
  <section className="py-24 bg-white overflow-hidden">
    <{d} className="max-w-7xl mx-auto px-6">
      <{d} className="text-center max-w-3xl mx-auto mb-20">
        <{m} initial={{{{ opacity: 0, y: 20 }}}} whileInView={{{{ opacity: 1, y: 0 }}}} viewport={{{{ once: true }}}} transition={{{{ duration: 0.5 }}}}>
          <h2 className="text-4xl lg:text-5xl font-black text-secondary-900 tracking-tighter italic mb-6">
            Built for <span className="text-primary-600">Student Teams</span>
          </h2>
          <p className="text-xl text-secondary-600 leading-relaxed">
            Honest highlights from what CollaboraX actually delivers in this project.
          </p>
        </{m}>
      </{d}>
      <{d} className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {{testimonials.map((testimonial, index) => (
          <{m}
            key={{testimonial.name}}
            initial={{{{ opacity: 0, scale: 0.9 }}}}
            whileInView={{{{ opacity: 1, scale: 1 }}}}
            viewport={{{{ once: true }}}}
            transition={{{{ duration: 0.5, delay: index * 0.1 }}}}
            className="p-8 rounded-3xl border border-secondary-100 bg-secondary-50 hover:bg-white hover:shadow-xl hover:shadow-primary-100/50 transition-all group"
          >
            <{d} className="flex items-center gap-1 mb-6">
              {{[1, 2, 3, 4, 5].map(i => (
                <Star key={{i}} className="w-4 h-4 text-warning fill-warning" />
              ))}}
            </{d}>
            <Quote className="w-10 h-10 text-primary-200 mb-6 group-hover:text-primary-400 transition-colors" />
            <p className="text-lg text-secondary-700 italic leading-relaxed mb-8">&ldquo;{{testimonial.text}}&rdquo;</p>
            <{d} className="flex items-center gap-4">
              <{d} className="w-12 h-12 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm border-2 border-white shadow-md">
                {{testimonial.initials}}
              </{d}>
              <{d}>
                <h4 className="font-bold text-secondary-900">{{testimonial.name}}</h4>
                <p className="text-sm text-secondary-500">{{testimonial.role}}</p>
              </{d}>
            </{d}>
          </{m}>
        ))}}
      </{d}>
    </{d}>
  </section>
);
"""
Path(r"e:\prijects\CollaboraX-final\src\components\Landing\Testimonials.tsx").write_text(t, encoding="utf-8")

# TaskBoard - fix closing tag line 130
tb = Path(r"e:\prijects\CollaboraX-final\src\components\TaskBoard.tsx").read_text(encoding="utf-8")
tb = tb.replace("                    </div>\n                  </motion.div>\n                );", f"                    </{d}>\n                  </{m}>\n                );", 1)
# if motion.div card closes with wrong tag:
tb = tb.replace("                    </div>\n                  </div>\n                );", f"                    </{d}>\n                  </{m}>\n                );")
Path(r"e:\prijects\CollaboraX-final\src\components\TaskBoard.tsx").write_text(tb, encoding="utf-8")
print("fixed")
