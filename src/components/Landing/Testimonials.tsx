import React from 'react';
import { motion } from 'motion/react';
import { Quote, Star } from 'lucide-react';

const testimonials = [
  { name: 'Project focus', role: 'Built for team coursework', text: 'CollaboraX brings tasks, calendar, team chat, and analytics into one workspace so groups can plan and deliver together.', initials: 'CX' },
  { name: 'Real features', role: 'Kanban, graph & timeline', text: 'Switch between list, board, dependency graph, and timeline views. Comments and file attachments stay on each task.', initials: 'PM' },
  { name: 'University of Lahore', role: 'CollaboraX team', text: 'A full-stack demo by Kashif Hassan and Nosheen Anayat — designed to show modern project management UX with MongoDB and React.', initials: 'UOL' },
];

export const Testimonials: React.FC = () => (
  <section className="py-24 bg-white overflow-hidden">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-3xl mx-auto mb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
          <h2 className="text-4xl lg:text-5xl font-black text-secondary-900 tracking-tighter italic mb-6">
            Built for <span className="text-primary-600">Student Teams</span>
          </h2>
          <p className="text-xl text-secondary-600 leading-relaxed">
            Honest highlights from what CollaboraX actually delivers in this project.
          </p>
        </motion.div>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {testimonials.map((testimonial, index) => (
          <motion.div
            key={testimonial.name}
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            className="p-8 rounded-3xl border border-secondary-100 bg-secondary-50 hover:bg-white hover:shadow-xl hover:shadow-primary-100/50 transition-all group"
          >
            <div className="flex items-center gap-1 mb-6">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} className="w-4 h-4 text-warning fill-warning" />
              ))}
            </div>
            <Quote className="w-10 h-10 text-primary-200 mb-6 group-hover:text-primary-400 transition-colors" />
            <p className="text-lg text-secondary-700 italic leading-relaxed mb-8">&ldquo;{testimonial.text}&rdquo;</p>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm border-2 border-white shadow-md">
                {testimonial.initials}
              </div>
              <div>
                <h4 className="font-bold text-secondary-900">{testimonial.name}</h4>
                <p className="text-sm text-secondary-500">{testimonial.role}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);
