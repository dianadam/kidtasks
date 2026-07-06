import React from 'react';
import { motion } from 'motion/react';
import { Check, BookOpen, Star, Bell, X } from 'lucide-react';
import { Task, Category } from '../types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

const categoryConfig: Record<Category | 'Homework' | 'Chore' | 'Reminder', { icon: any; color: string; bg: string }> = {
  Homework: { icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-100' },
  Chore: { icon: Star, color: 'text-amber-600', bg: 'bg-amber-100' },
  Reminder: { icon: Bell, color: 'text-purple-600', bg: 'bg-purple-100' },
  'PR': { icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-100' },
  'Tugas Rumah': { icon: Star, color: 'text-amber-600', bg: 'bg-amber-100' },
  'Pengingat': { icon: Bell, color: 'text-purple-600', bg: 'bg-purple-100' },
  'Shalat': { icon: Star, color: 'text-emerald-600', bg: 'bg-emerald-100' },
};

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete }) => {
  const Icon = categoryConfig[task.category].icon;
  
  return (
    <motion.div
       layout
       initial={{ opacity: 0, y: 20, scale: 0.95 }}
       animate={{ opacity: 1, y: 0, scale: 1 }}
       exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
       whileHover={{ scale: 1.02 }}
       className={`group flex items-center justify-between p-4 bg-white rounded-3xl shadow-sm border-2 ${
         task.completed ? 'border-green-400 bg-green-50/30' : 'border-indigo-50'
       } transition-all duration-300`}
    >
      <div className="flex items-center gap-4 cursor-pointer flex-1" onClick={() => onToggle(task.id)}>
         <button
           className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
             task.completed 
               ? 'bg-green-400 border-green-400 scale-110' 
               : 'border-indigo-100 hover:border-green-300 hover:scale-105'
           }`}
         >
           <motion.div
             initial={false}
             animate={{ scale: task.completed ? 1 : 0 }}
             transition={{ type: "spring", stiffness: 500, damping: 30 }}
           >
             <Check className="text-white w-5 h-5" strokeWidth={4} />
           </motion.div>
         </button>
         <div>
           <h3 className={`text-lg font-bold transition-all duration-300 ${
             task.completed ? 'line-through text-green-600/60' : 'text-indigo-950'
           }`}>
             {task.title}
           </h3>
           <div className="flex items-center gap-2 mt-1 flex-wrap">
             <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
               task.completed ? 'opacity-50 grayscale' : ''
             } ${categoryConfig[task.category]?.bg || 'bg-gray-100'} ${categoryConfig[task.category]?.color || 'text-gray-600'}`}>
               <Icon className="w-3 h-3" strokeWidth={3} />
               {task.category}
             </div>
             {task.priority && (
               <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
                 task.completed ? 'opacity-50 grayscale' : ''
               } ${
                 task.priority === 'Tinggi' ? 'bg-red-100 text-red-600' 
                 : task.priority === 'Sedang' ? 'bg-amber-100 text-amber-600'
                 : 'bg-blue-100 text-blue-600'
               }`}>
                 {task.priority}
               </div>
             )}
             {task.assignee && task.assignee !== 'Semua' && (
               <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
                 task.completed ? 'opacity-50 grayscale' : ''
               } bg-gray-100 text-gray-600`}>
                 {task.assignee}
               </div>
             )}
           </div>
         </div>
      </div>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          onDelete(task.id);
        }} 
        className="text-gray-300 hover:text-red-400 hover:bg-red-50 p-2 rounded-full transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <X className="w-5 h-5" strokeWidth={3} />
      </button>
    </motion.div>
  )
}
