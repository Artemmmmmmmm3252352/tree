import { useState } from 'react';
import { Plus, X, Pencil, Check, Trash2 } from 'lucide-react';
import type { Branch } from '../../types/database';
import * as Icons from 'lucide-react';

const BRANCH_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#06b6d4', '#ec4899', '#8b5cf6', '#f97316'];
const BRANCH_ICONS = ['Zap', 'Heart', 'Code', 'Palette', 'BookOpen', 'Dumbbell', 'Music', 'Globe', 'Brain', 'Rocket', 'Shield', 'Flame'];

interface BranchManagerProps {
  branches: Branch[];
  activeBranchId: string | null;
  onSelectBranch: (id: string) => void;
  onCreateBranch: (name: string, icon: string, color: string) => Promise<void>;
  onUpdateBranch: (id: string, name: string, icon: string, color: string) => Promise<void>;
  onDeleteBranch: (id: string) => Promise<void>;
}

export default function BranchManager({
  branches,
  activeBranchId,
  onSelectBranch,
  onCreateBranch,
  onUpdateBranch,
  onDeleteBranch,
}: BranchManagerProps) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Zap');
  const [color, setColor] = useState(BRANCH_COLORS[0]);

  const getIcon = (iconName: string) => {
    const IconComp = (Icons as unknown as Record<string, Icons.LucideIcon>)[iconName];
    return IconComp || Icons.Zap;
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    await onCreateBranch(name.trim(), icon, color);
    setName('');
    setIcon('Zap');
    setColor(BRANCH_COLORS[0]);
    setCreating(false);
  };

  const startEdit = (branch: Branch) => {
    setEditingId(branch.id);
    setName(branch.name);
    setIcon(branch.icon);
    setColor(branch.color);
  };

  const handleUpdate = async () => {
    if (!editingId || !name.trim()) return;
    await onUpdateBranch(editingId, name.trim(), icon, color);
    setEditingId(null);
    setName('');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 mb-1">
        <span className="text-xs font-semibold uppercase tracking-wider page-subtitle">Ветки</span>
        <button
          onClick={() => { setCreating(true); setEditingId(null); setName(''); setIcon('Zap'); setColor(BRANCH_COLORS[0]); }}
          className="p-1 rounded-lg hover:bg-emerald-500/10 text-emerald-500 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {branches.map(branch => {
        const Icon = getIcon(branch.icon);
        const isActive = branch.id === activeBranchId;
        const isEditing = branch.id === editingId;

        if (isEditing) {
          return (
            <div key={branch.id} className="card-surface rounded-xl p-3 space-y-3">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-field text-sm"
                autoFocus
              />
              <div className="flex flex-wrap gap-1.5">
                {BRANCH_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full transition-all ${color === c ? 'ring-2 ring-offset-2 ring-offset-slate-800 ring-white scale-110' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BRANCH_ICONS.map(i => {
                  const I = getIcon(i);
                  return (
                    <button
                      key={i}
                      onClick={() => setIcon(i)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${icon === i ? 'bg-emerald-500/20 text-emerald-400' : 'page-subtitle hover:page-title'}`}
                    >
                      <I className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button onClick={handleUpdate} className="btn-primary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
                  <Check className="w-3 h-3" /> Сохранить
                </button>
                <button onClick={() => setEditingId(null)} className="px-3 py-1.5 rounded-lg text-xs page-subtitle hover:page-title">
                  Отмена
                </button>
                <button
                  onClick={() => { onDeleteBranch(branch.id); setEditingId(null); }}
                  className="ml-auto px-3 py-1.5 rounded-lg text-xs text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        }

        return (
          <button
            key={branch.id}
            onClick={() => onSelectBranch(branch.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all group ${
              isActive ? 'sidebar-nav-active' : 'sidebar-nav-inactive'
            }`}
          >
            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${branch.color}20` }}>
              <Icon className="w-4 h-4" style={{ color: branch.color }} />
            </div>
            <span className="flex-1 text-left truncate">{branch.name}</span>
            <button
              onClick={e => { e.stopPropagation(); startEdit(branch); }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all"
            >
              <Pencil className="w-3 h-3" />
            </button>
          </button>
        );
      })}

      {creating && (
        <div className="card-surface rounded-xl p-3 space-y-3">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Название ветки..."
            className="w-full px-3 py-2 rounded-lg input-field text-sm"
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <div className="flex flex-wrap gap-1.5">
            {BRANCH_COLORS.map(c => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-6 h-6 rounded-full transition-all ${color === c ? 'ring-2 ring-offset-2 ring-offset-slate-800 ring-white scale-110' : ''}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BRANCH_ICONS.map(i => {
              const I = getIcon(i);
              return (
                <button
                  key={i}
                  onClick={() => setIcon(i)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${icon === i ? 'bg-emerald-500/20 text-emerald-400' : 'page-subtitle hover:page-title'}`}
                >
                  <I className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} className="btn-primary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
              <Check className="w-3 h-3" /> Создать
            </button>
            <button onClick={() => setCreating(false)} className="px-3 py-1.5 rounded-lg text-xs page-subtitle hover:page-title">
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {branches.length === 0 && !creating && (
        <button
          onClick={() => setCreating(true)}
          className="w-full p-4 rounded-xl border-2 border-dashed border-slate-700 text-sm page-subtitle hover:border-emerald-500/50 hover:text-emerald-400 transition-all"
        >
          Создайте первую ветку
        </button>
      )}
    </div>
  );
}
