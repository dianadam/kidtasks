import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, Plus, Trash2, Shield } from 'lucide-react';
import { User, ChildConfig } from '../types';

interface AdminPanelProps {
  childrenConfig: ChildConfig[];
  currentUser: User;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ childrenConfig, currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [childId, setChildId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const targetRole = currentUser.role === 'Admin' ? 'Orang Tua' : 'Anak';

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const url = currentUser.role === 'Orang Tua' ? `/api/users?parentId=${currentUser.id}` : '/api/users';
      const res = await fetch(url);
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username, 
          password, 
          role: targetRole, 
          childId: targetRole === 'Anak' ? childId : undefined,
          parentId: currentUser.role === 'Orang Tua' ? currentUser.id : undefined
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsername('');
        setPassword('');
        setChildId('');
        setError('');
        fetchUsers();
      } else {
        setError(data.error || 'Gagal menambahkan akun login anak.');
      }
    } catch (err) {
      console.error('Failed to add user', err);
      setError('Terjadi kesalahan koneksi jaringan.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchUsers();
      }
    } catch (error) {
      console.error('Failed to delete user', error);
    }
  };

  if (loading) return <div className="p-8 text-center text-indigo-400 font-bold">Memuat data pengguna...</div>;

  const filteredUsers = users.filter(u => u.role === targetRole);

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-50 mb-8">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="w-6 h-6 text-indigo-600" />
        <h2 className="font-bold text-xl text-indigo-950">
          {currentUser.role === 'Admin' ? 'Kelola Akses Orang Tua' : 'Kelola Akses Anak'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 className="font-bold text-gray-700 mb-4">Tambah Pengguna ({targetRole})</h3>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold border border-red-100 flex items-center gap-1.5">
              <span>⚠️</span> {error}
            </div>
          )}

          {targetRole === 'Anak' && childrenConfig.filter(c => c.id && !c.id.includes('.')).length === 0 && (
            <div className="mb-4 p-3 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold border border-amber-200">
              ⚠️ Silakan tambahkan dan simpan profil anak terlebih dahulu di tab "Profil & Rutinitas Anak" sebelum membuat akun login.
            </div>
          )}

          <form onSubmit={handleAddUser} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-xl p-2.5 outline-none focus:border-indigo-500"
                required
                disabled={isSaving}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-xl p-2.5 outline-none focus:border-indigo-500"
                required
                disabled={isSaving}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Role</label>
              <div className="w-full bg-indigo-50 text-indigo-800 font-bold px-4 py-3 rounded-xl border border-indigo-100">
                {targetRole}
              </div>
            </div>
            
            {targetRole === 'Anak' && (
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Pilih Anak</label>
                <select
                  value={childId}
                  onChange={e => setChildId(e.target.value)}
                  className="w-full border-2 border-gray-100 rounded-xl p-2.5 outline-none focus:border-indigo-500"
                  required
                  disabled={isSaving || childrenConfig.filter(c => c.id && !c.id.includes('.')).length === 0}
                >
                  <option value="">-- Pilih Anak --</option>
                  {childrenConfig.filter(c => c.id && !c.id.includes('.')).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <button 
              type="submit" 
              disabled={isSaving || (targetRole === 'Anak' && childrenConfig.filter(c => c.id && !c.id.includes('.')).length === 0)}
              className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 flex justify-center items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Tambah Pengguna
                </>
              )}
            </button>
          </form>
        </div>

        <div>
          <h3 className="font-bold text-gray-700 mb-4">Daftar Pengguna ({targetRole})</h3>
          <div className="space-y-3">
            {filteredUsers.map(u => {
              const childName = u.role === 'Anak' ? childrenConfig.find(c => c.id === u.childId)?.name : null;
              
              return (
                <div key={u.id} className="flex items-center justify-between p-3 border-2 border-gray-50 rounded-xl">
                  <div>
                    <div className="font-bold text-indigo-900">{u.username}</div>
                    <div className="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full inline-block mt-1">
                      {u.role} {childName ? `- ${childName}` : ''}
                    </div>
                  </div>
                  <button onClick={() => handleDeleteUser(u.id)} className="text-red-400 hover:text-red-600 p-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
            
            {filteredUsers.length === 0 && (
              <div className="text-sm text-gray-400 italic py-4 text-center">
                Belum ada pengguna tambahan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
