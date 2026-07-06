import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Clock, CheckCircle2, Circle } from 'lucide-react';
import { ShalatLog } from '../types';
import confetti from 'canvas-confetti';
import { playSuccessSound, playFailSound, showPunishment } from '../utils/sound';

interface ShalatTrackerProps {
  child: string;
  onChange?: () => void;
  routines: string[];
  religion: string;
}

export const ShalatTracker: React.FC<ShalatTrackerProps> = ({ child, onChange, routines, religion }) => {
  const [schedule, setSchedule] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<ShalatLog[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  useEffect(() => {
    const fetchSchedule = async () => {
      // Only fetch Islamic prayer times for Islam religion
      if (religion !== 'Islam') return;

      try {
        // ID 1222 is Kota Bogor in API MyQuran
        const res = await fetch(`https://api.myquran.com/v2/sholat/jadwal/1222/${today}`);
        const data = await res.json();
        if (data.status) {
          const fetchedSchedule: Record<string, string> = {};
          // Map standard routines if they exist in the API
          routines.forEach(routine => {
            const key = routine.toLowerCase();
            if (data.data.jadwal[key]) {
              fetchedSchedule[routine] = data.data.jadwal[key];
            }
          });
          setSchedule(fetchedSchedule);
        }
      } catch (error) {
        console.error('Failed to fetch prayer schedule', error);
      }
    };
    fetchSchedule();
  }, [today, religion, routines]);

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/shalat-logs?date=${today}&child=${child}`);
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } catch (error) {
        console.error('Failed to fetch shalat logs', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [child, today]);

  const togglePrayer = async (prayer: string) => {
    const existingLog = logs.find(l => l.prayer === prayer);
    const newCompletedState = existingLog ? !existingLog.completed : true;

    if (newCompletedState) {
      playSuccessSound();
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else {
      playFailSound();
      showPunishment();
    }
    
    // Optimistic update
    if (existingLog) {
      setLogs(logs.map(l => l.id === existingLog.id ? { ...l, completed: newCompletedState } : l));
      try {
        await fetch(`/api/shalat-logs/${existingLog.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: newCompletedState })
        });
        onChange?.();
      } catch (error) {
        // Revert on error
        setLogs(logs.map(l => l.id === existingLog.id ? { ...l, completed: existingLog.completed } : l));
      }
    } else {
      const tempId = Math.random().toString();
      const newLog: ShalatLog = {
        id: tempId,
        child,
        date: today,
        prayer,
        completed: true
      };
      setLogs([...logs, newLog]);
      try {
        const res = await fetch('/api/shalat-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ child, date: today, prayer, completed: true })
        });
        if (res.ok) {
          const savedLog = await res.json();
          setLogs(prev => prev.map(l => l.id === tempId ? savedLog : l));
          onChange?.();
        }
      } catch (error) {
        setLogs(prev => prev.filter(l => l.id !== tempId));
      }
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border-2 border-indigo-50 mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-indigo-500" />
        <h2 className="font-bold text-indigo-900 text-lg">Rutinitas Ibadah ({child})</h2>
      </div>
      
      {religion === 'Islam' && (
        <div className="text-xs text-gray-500 mb-4 font-medium uppercase tracking-wider">
          Jadwal: Bogor, Jawa Barat
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {routines.map(prayer => {
          const time = schedule[prayer] || '--:--';
          const log = logs.find(l => l.prayer === prayer);
          const isCompleted = log?.completed || false;
          
          return (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              key={prayer}
              onClick={() => togglePrayer(prayer)}
              className={`flex items-center justify-between p-3 rounded-2xl border-2 transition-all ${
                isCompleted 
                  ? 'bg-green-50 border-green-200 text-green-700' 
                  : 'bg-white border-gray-100 hover:border-indigo-100'
              }`}
            >
              <div className="flex flex-col items-start">
                <span className={`font-bold ${isCompleted ? 'text-green-700' : 'text-gray-700'}`}>{prayer}</span>
                {religion === 'Islam' && schedule[prayer] && (
                  <span className={`text-sm ${isCompleted ? 'text-green-600/70' : 'text-gray-400'}`}>{time}</span>
                )}
              </div>
              <div>
                {isCompleted ? (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                ) : (
                  <Circle className="w-6 h-6 text-gray-300" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
