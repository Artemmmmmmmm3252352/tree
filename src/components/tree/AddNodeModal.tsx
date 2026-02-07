import { useState } from 'react';
import { X, Plus, Zap } from 'lucide-react';

interface AddNodeModalProps {
  onClose: () => void;
  onAdd: (title: string, description: string, xpReward: number, unlockCriteria: string) => Promise<void>;
}

export default function AddNodeModal({ onClose, onAdd }: AddNodeModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [xpReward, setXpReward] = useState(50);
  const [unlockCriteria, setUnlockCriteria] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    await onAdd(title.trim(), description.trim(), xpReward, unlockCriteria.trim());
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card-surface rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b sidebar-border">
          <h2 className="font-semibold page-title flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-500" /> Новый навык
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 page-subtitle">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5">Название навыка</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="напр. Flexbox и Grid"
              className="w-full px-4 py-3 rounded-xl input-field"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5">Описание</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Что значит освоить этот навык?"
              rows={3}
              className="w-full px-4 py-3 rounded-xl input-field resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5">Критерий разблокировки</label>
            <input
              type="text"
              value={unlockCriteria}
              onChange={e => setUnlockCriteria(e.target.value)}
              placeholder="напр. Сверстать адаптивный макет с нуля"
              className="w-full px-4 py-3 rounded-xl input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" /> Награда XP
            </label>
            <div className="flex gap-2">
              {[25, 50, 100, 200, 500].map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setXpReward(v)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    xpReward === v ? 'btn-primary' : 'input-field hover:border-emerald-500/30'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!title.trim() || loading}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" />
            ) : (
              <>
                <Plus className="w-4 h-4" /> Добавить навык
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
