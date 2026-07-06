import React, { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { Category, Priority, ChildConfig } from '../types';

interface TaskFormProps {
  onAdd: (title: string, category: Category, priority: Priority, assignee: string) => void;
  activeChild: string;
  childrenConfig: ChildConfig[];
}

export function TaskForm({ onAdd, activeChild, childrenConfig }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('PR');
  const [priority, setPriority] = useState<Priority>('Sedang');
  const [assignee, setAssignee] = useState<string>('Semua');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), category, priority, assignee);
    setTitle('');
  };

  const childrenNames = childrenConfig.map(c => c.name);

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded-[2rem] shadow-sm border-2 border-indigo-50 flex flex-col gap-4 mb-8">
      <input
        type="text"
        placeholder="Ada tugas apa hari ini?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full text-xl font-bold text-indigo-900 placeholder-indigo-200 outline-none p-2 bg-transparent focus:ring-2 focus:ring-indigo-100 rounded-xl transition-all"
      />
      
      {/* Assignee Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <Users className="w-4 h-4 text-indigo-400 shrink-0" />
        {['Semua', ...childrenNames].map((person) => (
          <button
            key={person}
            type="button"
            onClick={() => setAssignee(person)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
              assignee === person
                ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                : 'bg-gray-50 text-gray-400 border border-transparent hover:bg-gray-100'
            }`}
          >
            {person}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {(['PR', 'Tugas Rumah', 'Pengingat'] as Category[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition-all border-2 ${
                category === cat
                  ? 'bg-indigo-500 border-indigo-500 text-white shadow-md transform scale-105'
                  : 'bg-white border-indigo-100 text-indigo-400 hover:border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {(['Rendah', 'Sedang', 'Tinggi'] as Priority[]).map((prio) => (
              <button
                key={prio}
                type="button"
                onClick={() => setPriority(prio)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border-2 ${
                  priority === prio
                    ? prio === 'Tinggi' ? 'bg-red-500 border-red-500 text-white shadow-md transform scale-105' 
                      : prio === 'Sedang' ? 'bg-amber-500 border-amber-500 text-white shadow-md transform scale-105'
                      : 'bg-blue-500 border-blue-500 text-white shadow-md transform scale-105'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {prio}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={!title.trim()}
            className="bg-green-400 hover:bg-green-500 disabled:opacity-50 disabled:hover:bg-green-400 disabled:transform-none text-white p-3 rounded-full shadow-md transition-all active:scale-95 hover:scale-105 flex items-center justify-center"
          >
            <Plus className="w-6 h-6" strokeWidth={4} />
          </button>
        </div>
      </div>
    </form>
  );
}
