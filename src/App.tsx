import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Star, Sparkles, User as UserIcon, UserCheck, Bot, Settings, LogOut, Shield } from 'lucide-react';
import { Task, Category, Priority, Role, ShalatLog, ChildConfig, User } from './types';
import { TaskItem } from './components/TaskItem';
import { TaskForm } from './components/TaskForm';
import { ShalatTracker } from './components/ShalatTracker';
import { ProgressChart } from './components/ProgressChart';
import { SettingsModal } from './components/SettingsModal';
import { Login } from './components/Login';
import { AdminPanel } from './components/AdminPanel';
import { SaranPanel } from './components/SaranPanel';
import confetti from 'canvas-confetti';
import { playClickSound, playSuccessSound, playFailSound, showPunishment } from './utils/sound';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allLogs, setAllLogs] = useState<ShalatLog[]>([]);
  const [childrenConfig, setChildrenConfig] = useState<ChildConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState<Role>('Anak');
  const [activeChild, setActiveChild] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [level, setLevel] = useState('Sekolah Dasar');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setRole(currentUser.role);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser?.role === 'Anak' && currentUser.childId && childrenConfig.length > 0) {
      const c = childrenConfig.find(x => x.id === currentUser.childId);
      if (c) setActiveChild(c.name);
    }
  }, [currentUser, childrenConfig]);

  useEffect(() => {
    // Add global click listener for click sound
    const handleClick = () => playClickSound();
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const fetchChildren = async () => {
    try {
      let url = '/api/children';
      if (currentUser) {
        if (currentUser.role === 'Orang Tua') {
          url = `/api/children?parentId=${currentUser.id}`;
        } else if (currentUser.role === 'Anak' && currentUser.childId) {
          url = `/api/children?childId=${currentUser.childId}`;
        }
      }
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setChildrenConfig(data);
        if (!activeChild) setActiveChild(data[0].name);
      } else {
        setChildrenConfig([]);
      }
      return data;
    } catch (error) {
      console.error('Failed to fetch children', error);
      return [];
    }
  };

  useEffect(() => {
    fetchChildren();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      setTasks([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const params = new URLSearchParams({
      userId: currentUser.id || '',
      role: currentUser.role || '',
      parentId: currentUser.parentId || '',
      childId: currentUser.childId || ''
    });

    fetch(`/api/tasks?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch tasks: ${res.status}`);
        }
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Expected JSON response from server');
        }
        return res.json();
      })
      .then((data) => {
        setTasks(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch tasks:', err);
        setTasks([]);
        setIsLoading(false);
      });
  }, [currentUser]);

  const fetchAllLogs = () => {
    if (!activeChild) return;
    fetch(`/api/shalat-logs?child=${activeChild}`)
      .then(res => res.json())
      .then(data => setAllLogs(Array.isArray(data) ? data : []))
      .catch(err => console.error('Failed to fetch all logs:', err));
  };

  useEffect(() => {
    fetchAllLogs();
  }, [activeChild]);

  const addTask = async (title: string, category: Category, priority: Priority, assignee: string) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title, 
          category, 
          priority, 
          completed: false, 
          assignee,
          parentId: currentUser?.id
        }),
      });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const newTask = await res.json();
        setTasks([newTask, ...tasks]);
      }
    } catch (error) {
      console.error('Failed to add task:', error);
    }
  };

  const generateSoal = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate-soal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          level,
          assignee: activeChild,
          parentId: currentUser?.id
        }),
      });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const newTasks = await res.json();
        setTasks([...newTasks, ...tasks]);
      }
    } catch (error) {
      console.error('Failed to generate soal:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    
    const newCompletedState = !task.completed;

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
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: newCompletedState } : t)));

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          completed: newCompletedState,
          userId: currentUser?.id,
          role: currentUser?.role,
          childId: currentUser?.childId
        }),
      });
      
      if (!res.ok) {
        // Revert on failure
        setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: task.completed } : t)));
      }
    } catch (error) {
      console.error('Failed to toggle task:', error);
      // Revert on failure
      setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: task.completed } : t)));
    }
  };

  const deleteTask = async (id: string) => {
    // Optimistic update
    const previousTasks = [...tasks];
    setTasks(tasks.filter((t) => t.id !== id));

    try {
      const queryParams = new URLSearchParams({
        userId: currentUser?.id || '',
        role: currentUser?.role || ''
      });
      const res = await fetch(`/api/tasks/${id}?${queryParams.toString()}`, { method: 'DELETE' });
      if (!res.ok) {
        // Revert on failure
        setTasks(previousTasks);
      }
    } catch (error) {
      console.error('Failed to delete task:', error);
      // Revert on failure
      setTasks(previousTasks);
    }
  };

  const handleConfigSave = async (newConfig: ChildConfig[]) => {
    try {
      for (const conf of newConfig) {
        const payload = {
          ...conf,
          parentId: currentUser && currentUser.role === 'Orang Tua' ? currentUser.id : conf.parentId
        };
        if (!payload.id || payload.id.includes('.')) {
          const { id, ...postPayload } = payload;
          await fetch('/api/children', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postPayload)
          });
        } else {
          await fetch(`/api/children/${conf.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        }
      }
      
      const newIds = newConfig.map(c => c.id);
      for (const old of childrenConfig) {
        if (old.id && !old.id.includes('.') && !newIds.includes(old.id)) {
          await fetch(`/api/children/${old.id}`, { method: 'DELETE' });
        }
      }
      
      return await fetchChildren();
    } catch (error) {
      console.error('Failed to update config', error);
      throw error;
    }
  };

  const filteredTasks = tasks.filter(t => t.assignee === 'Semua' || t.assignee === activeChild || !t.assignee);
  const completedCount = filteredTasks.filter(t => t.completed).length;
  const progress = filteredTasks.length === 0 ? 0 : (completedCount / filteredTasks.length) * 100;

  const priorityWeight = { 'Tinggi': 3, 'Sedang': 2, 'Rendah': 1 };
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.completed === b.completed) {
      return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
    }
    return a.completed ? 1 : -1;
  });

  const activeChildConfig = childrenConfig.find(c => c.name === activeChild);

  if (!currentUser) {
    return <Login onLogin={setCurrentUser} />;
  }

  return (
    <div className="min-h-screen bg-sky-50 font-sans selection:bg-indigo-200">
      <div className="w-full max-w-[1400px] mx-auto pt-8 px-4 md:px-8 pb-20">
        
        {/* Role Switcher & Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto scrollbar-hide">
            {(currentUser.role === 'Orang Tua' || currentUser.role === 'Admin' || !currentUser.childId) ? (
              childrenConfig.map(child => (
                <button
                  key={child.id}
                  onClick={() => setActiveChild(child.name)}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap shadow-sm ${
                    activeChild === child.name
                      ? 'bg-amber-400 text-amber-900 border-2 border-amber-400 ring-4 ring-amber-400/20'
                      : 'bg-white text-gray-400 border-2 border-transparent hover:border-gray-200 hover:text-gray-600'
                  }`}
                >
                  {child.name}
                </button>
              ))
            ) : (
              <button
                className="px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap shadow-sm bg-amber-400 text-amber-900 border-2 border-amber-400 ring-4 ring-amber-400/20"
              >
                {activeChild}
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div className="bg-white rounded-full px-4 py-2 shadow-sm border border-indigo-100 flex shrink-0 items-center gap-2">
              <span className="text-sm font-bold text-indigo-900">{currentUser.username}</span>
              <span className="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">{currentUser.role}</span>
            </div>
            
            {(currentUser.role === 'Orang Tua' || currentUser.role === 'Admin') && (
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="bg-white p-2.5 rounded-full shadow-sm border border-gray-200 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                title="Pengaturan Anak & Ibadah"
              >
                <Settings className="w-5 h-5" />
              </button>
            )}

            <button
              onClick={() => setCurrentUser(null)}
              className="bg-white p-2.5 rounded-full shadow-sm border border-red-100 text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {currentUser.role === 'Admin' ? (
          <div className="space-y-8">
             <header className="mb-10 relative">
              <h1 className="text-4xl sm:text-5xl font-black text-indigo-950 tracking-tight">Admin Dashboard</h1>
              <p className="text-indigo-400 font-bold mt-3 text-lg sm:text-xl">Kelola pengguna dan akses.</p>
            </header>
            <AdminPanel childrenConfig={childrenConfig} currentUser={currentUser} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column - Main Tasks */}
          <div className="lg:col-span-7 xl:col-span-8">
            <header className="mb-10 relative">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-indigo-500 text-white shadow-xl shadow-indigo-200 mb-6 rotate-3"
              >
                <Trophy className="w-8 h-8" />
              </motion.div>
              <h1 className="text-4xl sm:text-5xl font-black text-indigo-950 tracking-tight">Kiddo Tracker</h1>
              <p className="text-indigo-400 font-bold mt-3 text-lg sm:text-xl">
                {filteredTasks.length - completedCount === 0 
                  ? "Semua tugas selesai! 🎉" 
                  : `Masih ada ${filteredTasks.length - completedCount} tugas lagi!`}
              </p>

              {/* Progress Bar */}
              <div className="mt-8 bg-white p-4 rounded-3xl shadow-sm border border-indigo-50">
                <div className="flex justify-between items-end mb-2">
                  <span className="font-bold text-indigo-900 text-sm">Progress Hari Ini</span>
                  <span className="font-black text-indigo-500 text-xl">{Math.round(progress)}%</span>
                </div>
                <div className="h-4 bg-indigo-50 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-indigo-500 rounded-full"
                    transition={{ type: 'spring', bounce: 0, duration: 1 }}
                  />
                </div>
              </div>
              
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-50 rounded-full opacity-50 z-0 pointer-events-none hidden sm:block"></div>
            </header>

            <AnimatePresence>
              {role === 'Orang Tua' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <TaskForm onAdd={addTask} activeChild={activeChild} childrenConfig={childrenConfig} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-8 space-y-4">
              {isLoading ? (
                <div className="text-center py-12 text-indigo-300 font-bold animate-pulse">
                  Memuat tugas...
                </div>
              ) : sortedTasks.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16 px-6 bg-white rounded-3xl border-2 border-dashed border-indigo-100"
                >
                  <Sparkles className="w-12 h-12 text-indigo-200 mx-auto mb-4" />
                  <p className="text-indigo-400 font-bold text-lg">Belum ada tugas hari ini.</p>
                  {role === 'Orang Tua' && (
                    <p className="text-sm text-indigo-300 mt-2">Tambahkan tugas pertama di atas!</p>
                  )}
                </motion.div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {sortedTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={() => toggleTask(task.id)}
                      onDelete={role === 'Orang Tua' ? () => deleteTask(task.id) : undefined}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>

          {/* Right Column - Side Widgets */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-8">
            {/* Shalat Tracker (Dynamic Routines) */}
            {activeChildConfig && (
              <ShalatTracker 
                child={activeChild} 
                onChange={fetchAllLogs}
                routines={activeChildConfig.routines}
                religion={activeChildConfig.religion}
              />
            )}

            {/* Progress Chart */}
            <ProgressChart tasks={filteredTasks} logs={allLogs} />

            {/* Saran & Apresiasi Orang Tua */}
            <SaranPanel activeChild={activeChild} currentUser={currentUser} />

            {/* Generate Soal Feature for Parents */}
            <AnimatePresence>
              {role === 'Orang Tua' && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-3xl p-6 shadow-xl shadow-indigo-200 text-white relative overflow-hidden"
                >
                  <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                  
                  <div className="flex items-center gap-3 mb-4 relative z-10">
                    <Bot className="w-6 h-6 text-indigo-200" />
                    <h2 className="font-bold text-lg">Buat Soal PR dengan AI</h2>
                  </div>
                  
                  <p className="text-indigo-100 text-sm mb-6 relative z-10">
                    AI akan membuatkan 3 soal latihan yang menyenangkan sesuai tingkat pendidikan anak.
                  </p>

                  <div className="space-y-4 relative z-10">
                    <select 
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 text-white text-sm rounded-xl focus:ring-white focus:border-white block p-3 outline-none backdrop-blur-sm transition-all"
                    >
                      <option value="TK">Taman Kanak-Kanak (TK)</option>
                      <option value="Sekolah Dasar (Kelas 1-3)">SD (Kelas 1-3)</option>
                      <option value="Sekolah Dasar (Kelas 4-6)">SD (Kelas 4-6)</option>
                      <option value="SMP">SMP</option>
                    </select>

                    <button
                      onClick={generateSoal}
                      disabled={isGenerating}
                      className="w-full bg-white text-indigo-600 font-bold py-3 px-4 rounded-xl hover:bg-indigo-50 transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                          Membuat Soal...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Generate Soal Sekarang
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        )}

      </div>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        childrenConfig={childrenConfig}
        onConfigChange={handleConfigSave}
        currentUser={currentUser}
      />
    </div>
  );
}
