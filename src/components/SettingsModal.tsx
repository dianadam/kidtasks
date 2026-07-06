import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Trash2, Settings } from 'lucide-react';
import { ChildConfig, User } from '../types';
import { AdminPanel } from './AdminPanel';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  childrenConfig: ChildConfig[];
  onConfigChange: (newConfig: ChildConfig[]) => Promise<any>;
  currentUser: User;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, childrenConfig, onConfigChange, currentUser }) => {
  const [localConfig, setLocalConfig] = useState<ChildConfig[]>(childrenConfig);
  const [activeTab, setActiveTab] = useState<'profil' | 'akun'>('profil');
  const [isSaving, setIsSaving] = useState(false);

  // Update local state when prop changes
  React.useEffect(() => {
    setLocalConfig(childrenConfig);
  }, [childrenConfig]);

  const handleTabChange = async (tab: 'profil' | 'akun') => {
    if (tab === 'akun' && activeTab === 'profil') {
      setIsSaving(true);
      try {
        const saved = await onConfigChange(localConfig);
        if (saved && Array.isArray(saved)) {
          setLocalConfig(saved);
        }
      } catch (err) {
        console.error('Failed to auto-save child configs on tab change:', err);
      } finally {
        setIsSaving(false);
      }
    }
    setActiveTab(tab);
  };

  const handleAddChild = () => {
    const newChild: ChildConfig = {
      id: Math.random().toString(), // temporary id before save
      name: `Anak ${localConfig.length + 1}`,
      religion: 'Islam',
      routines: ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya']
    };
    setLocalConfig([...localConfig, newChild]);
  };

  const handleUpdateChild = (id: string, field: keyof ChildConfig, value: any) => {
    setLocalConfig(localConfig.map(c => {
      if (c.id === id) {
        let updatedChild = { ...c, [field]: value };
        if (field === 'religion') {
          // Set default routines based on religion
          if (value === 'Islam') {
            updatedChild.routines = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
          } else if (value === 'Kristen' || value === 'Katolik') {
            updatedChild.routines = ['Doa Pagi', 'Doa Makan', 'Doa Malam', 'Ibadah Minggu'];
          } else if (value === 'Hindu') {
            updatedChild.routines = ['Tri Sandhya Pagi', 'Tri Sandhya Siang', 'Tri Sandhya Sore'];
          } else if (value === 'Buddha') {
            updatedChild.routines = ['Puja Bakti Pagi', 'Puja Bakti Malam'];
          } else if (value === 'Konghucu') {
            updatedChild.routines = ['Sembahyang Pagi', 'Sembahyang Malam'];
          } else {
            updatedChild.routines = [];
          }
        }
        return updatedChild;
      }
      return c;
    }));
  };

  const handleRemoveChild = (id: string) => {
    setLocalConfig(localConfig.filter(c => c.id !== id));
  };

  const handleAddRoutine = (childId: string) => {
    setLocalConfig(localConfig.map(c => {
      if (c.id === childId) {
        return { ...c, routines: [...c.routines, 'Ibadah Baru'] };
      }
      return c;
    }));
  };

  const handleUpdateRoutine = (childId: string, index: number, value: string) => {
    setLocalConfig(localConfig.map(c => {
      if (c.id === childId) {
        const newRoutines = [...c.routines];
        newRoutines[index] = value;
        return { ...c, routines: newRoutines };
      }
      return c;
    }));
  };

  const handleRemoveRoutine = (childId: string, index: number) => {
    setLocalConfig(localConfig.map(c => {
      if (c.id === childId) {
        const newRoutines = c.routines.filter((_, i) => i !== index);
        return { ...c, routines: newRoutines };
      }
      return c;
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onConfigChange(localConfig);
      onClose();
    } catch (err) {
      console.error('Failed to save configs:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/40 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl flex flex-col"
      >
        <div className="sticky top-0 bg-white/80 backdrop-blur border-b border-gray-100 p-5 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-indigo-950">Pengaturan Anak & Ibadah</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {currentUser.role === 'Orang Tua' && (
          <div className="flex border-b border-gray-100 px-6 bg-slate-50/50 sticky top-[73px] z-10 backdrop-blur">
            <button
              onClick={() => handleTabChange('profil')}
              disabled={isSaving}
              className={`py-3.5 px-4 font-bold text-sm border-b-2 transition-all ${
                activeTab === 'profil'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              } ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Profil & Rutinitas Anak
            </button>
            <button
              onClick={() => handleTabChange('akun')}
              disabled={isSaving}
              className={`py-3.5 px-4 font-bold text-sm border-b-2 transition-all ${
                activeTab === 'akun'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              } ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isSaving ? 'Menyimpan...' : 'Akun Login Anak'}
            </button>
          </div>
        )}

        <div className="p-6 flex-1 overflow-y-auto">
          {activeTab === 'profil' || currentUser.role !== 'Orang Tua' ? (
            <div className="space-y-8">
              {localConfig.map((child, idx) => (
                <div key={child.id} className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <input
                      type="text"
                      value={child.name}
                      onChange={(e) => handleUpdateChild(child.id, 'name', e.target.value)}
                      className="text-lg font-bold text-gray-900 bg-transparent border-b-2 border-indigo-200 focus:border-indigo-500 outline-none px-1 py-0.5"
                      placeholder="Nama Anak"
                    />
                    <button 
                      onClick={() => handleRemoveChild(child.id)}
                      className="text-red-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="mb-4 flex items-center gap-2">
                    <label className="text-sm font-semibold text-gray-600">Kepercayaan / Agama:</label>
                    <select 
                      value={child.religion}
                      onChange={(e) => handleUpdateChild(child.id, 'religion', e.target.value)}
                      className="bg-white border border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-1.5 outline-none"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-semibold text-gray-600">Rutinitas Ibadah:</label>
                      <button 
                        onClick={() => handleAddRoutine(child.id)}
                        className="text-xs flex items-center gap-1 text-indigo-600 font-bold hover:bg-indigo-50 px-2 py-1 rounded-full transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Tambah
                      </button>
                    </div>
                    <div className="space-y-2">
                      {child.routines.map((routine, rIdx) => (
                        <div key={rIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={routine}
                            onChange={(e) => handleUpdateRoutine(child.id, rIdx, e.target.value)}
                            className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                            placeholder="Nama Ibadah"
                          />
                          <button 
                            onClick={() => handleRemoveRoutine(child.id, rIdx)}
                            className="text-gray-400 hover:text-red-500 p-1.5"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      {child.routines.length === 0 && (
                        <div className="text-xs text-gray-400 italic">Belum ada rutinitas.</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <button 
                onClick={handleAddChild}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-indigo-200 text-indigo-600 font-bold hover:bg-indigo-50 hover:border-indigo-300 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" /> Tambah Anak
              </button>
            </div>
          ) : (
            <AdminPanel childrenConfig={localConfig} currentUser={currentUser} />
          )}
        </div>

        {(activeTab === 'profil' || currentUser.role !== 'Orang Tua') && (
          <div className="sticky bottom-0 bg-white/90 backdrop-blur border-t border-gray-100 p-5 flex justify-end gap-3 z-10">
            <button 
              onClick={onClose}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
