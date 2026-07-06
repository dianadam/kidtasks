import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Task, ShalatLog } from '../types';

interface ProgressChartProps {
  tasks: Task[];
  logs: ShalatLog[];
}

export const ProgressChart: React.FC<ProgressChartProps> = ({ tasks, logs }) => {
  const data = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    return last7Days.map(date => {
      // Completed tasks on this date
      const completedTasks = tasks.filter(t => {
        if (!t.completed) return false;
        const taskDate = new Date(t.createdAt).toISOString().split('T')[0];
        return taskDate === date;
      }).length;

      // Completed shalat on this date
      const completedShalat = logs.filter(l => l.date === date && l.completed).length;

      return {
        name: date.slice(5), // MM-DD
        'Tugas Selesai': completedTasks,
        'Shalat Selesai': completedShalat
      };
    });
  }, [tasks, logs]);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border-2 border-indigo-50 mb-8 overflow-hidden">
      <h2 className="font-bold text-indigo-900 text-lg mb-4">Statistik 7 Hari Terakhir</h2>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorTugas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorShalat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0e7ff" />
            <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip 
              contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Area type="monotone" dataKey="Tugas Selesai" stroke="#6366f1" fillOpacity={1} fill="url(#colorTugas)" />
            <Area type="monotone" dataKey="Shalat Selesai" stroke="#10b981" fillOpacity={1} fill="url(#colorShalat)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
