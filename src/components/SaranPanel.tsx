import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Star, MessageSquare, Plus, Trash2, Heart, Award, CheckCircle } from 'lucide-react';
import { User, Feedback } from '../types';

interface SaranPanelProps {
  activeChild: string;
  currentUser: User;
}

export const SaranPanel: React.FC<SaranPanelProps> = ({ activeChild, currentUser }) => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [content, setContent] = useState('');
  const [type, setType] = useState<'prestasi' | 'opini'>('opini');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isParent = currentUser.role === 'Orang Tua';

  const fetchFeedbacks = async () => {
    if (!activeChild) return;
    try {
      setLoading(true);
      const url = `/api/feedbacks?childName=${encodeURIComponent(activeChild)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setFeedbacks(data);
      }
    } catch (error) {
      console.error('Failed to fetch feedbacks', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [activeChild]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !activeChild) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/feedbacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parentId: currentUser.id,
          childName: activeChild,
          content: content.trim(),
          type,
        }),
      });

      if (res.ok) {
        setContent('');
        fetchFeedbacks();
      }
    } catch (error) {
      console.error('Failed to save feedback', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/feedbacks/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFeedbacks(feedbacks.filter((f) => f.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete feedback', error);
    }
  };

  if (!activeChild) {
    return (
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-50 text-center py-12 text-gray-400 italic">
        Silakan pilih anak terlebih dahulu untuk melihat saran.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-50">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          {isParent ? (
            <Heart className="w-6 h-6 text-pink-500 fill-pink-500 animate-pulse" />
          ) : (
            <Sparkles className="w-6 h-6 text-amber-500 animate-spin-slow" />
          )}
          <h2 className="font-bold text-xl text-indigo-950">
            {isParent ? `Saran & Apresiasi untuk ${activeChild}` : 'Saran Spesial dari Orang Tua'}
          </h2>
        </div>
      </div>

      {isParent && (
        <form onSubmit={handleSubmit} className="mb-8 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 space-y-4">
          <h3 className="text-sm font-bold text-indigo-900 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Kirim Saran Baru
          </h3>
          
          <div>
            <label className="block text-xs font-bold text-indigo-700 mb-1">Kategori Pesan</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('prestasi')}
                className={`py-2 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  type === 'prestasi'
                    ? 'bg-amber-400 border-amber-400 text-amber-950 shadow-sm'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Award className="w-4 h-4" /> Prestasi 🎉
              </button>
              <button
                type="button"
                onClick={() => setType('opini')}
                className={`py-2 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  type === 'opini'
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <MessageSquare className="w-4 h-4" /> Evaluasi / Opini 💬
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-700 mb-1">Isi Saran / Opini Kegiatan</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                type === 'prestasi'
                  ? `Contoh: Hebat sekali hari ini shalat Subuhnya tepat waktu! Teruskan ya...`
                  : `Contoh: Rapikan tempat tidur setelah bangun tidur ya agar kamarmu selalu nyaman.`
              }
              rows={3}
              className="w-full bg-white border-2 border-gray-100 rounded-xl p-3 text-sm outline-none focus:border-indigo-500 placeholder:text-gray-400 resize-none transition-all"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
          >
            {isSubmitting ? 'Mengirim...' : 'Kirim Saran Sekarang'}
          </button>
        </form>
      )}

      <div>
        <h3 className="text-sm font-black text-indigo-950 mb-4 flex items-center gap-1.5">
          {isParent ? 'Riwayat Saran yang Diberikan' : 'Kotak Saran & Evaluasimu'}
        </h3>

        {loading ? (
          <div className="text-center py-6 text-indigo-300 font-bold animate-pulse text-sm">
            Memuat saran...
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="text-center py-8 px-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-sm text-gray-400">
            {isParent ? (
              <p>Belum ada saran yang dikirim untuk {activeChild}.</p>
            ) : (
              <div className="space-y-1">
                <CheckCircle className="w-8 h-8 text-indigo-200 mx-auto mb-2" />
                <p className="font-bold text-gray-600">Belum ada saran masuk!</p>
                <p className="text-xs text-gray-400">Terus lakukan hal baik hari ini ya!</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            <AnimatePresence mode="popLayout">
              {feedbacks.map((f) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`p-4 rounded-2xl border flex gap-3 relative group transition-all duration-200 ${
                    f.type === 'prestasi'
                      ? 'bg-amber-50/50 border-amber-200/60'
                      : 'bg-indigo-50/30 border-indigo-100/60'
                  }`}
                >
                  <div className="mt-0.5">
                    {f.type === 'prestasi' ? (
                      <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold shadow-sm">
                        🎉
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold shadow-sm">
                        💬
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          f.type === 'prestasi'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {f.type === 'prestasi' ? 'Prestasi' : 'Opini / Evaluasi'}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(f.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed break-words font-medium">
                      {f.content}
                    </p>
                  </div>

                  {isParent && (
                    <button
                      onClick={() => handleDelete(f.id)}
                      className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 top-2 self-start"
                      title="Hapus Saran"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};
