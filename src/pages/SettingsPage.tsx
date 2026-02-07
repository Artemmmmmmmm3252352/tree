import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { User, Palette, Save, Check, Scroll, Cpu, Minimize2 } from 'lucide-react';

const themes = [
  { id: 'minimal' as const, name: 'Минимализм', description: 'Чистый дизайн в стиле Apple', icon: Minimize2, preview: 'bg-white border-slate-200' },
  { id: 'scroll' as const, name: 'Древний свиток', description: 'Пергамент и чернила', icon: Scroll, preview: 'bg-amber-50 border-amber-300' },
  { id: 'cyber' as const, name: 'Киберпанк', description: 'Неоновый тёмный интерфейс', icon: Cpu, preview: 'bg-slate-950 border-cyan-500' },
];

export default function SettingsPage() {
  const { profile, user, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await supabase
      .from('profiles')
      .update({ display_name: displayName, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    await refreshProfile();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold page-title">Настройки</h1>

      <div className="card-surface rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <User className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h2 className="font-semibold page-title">Профиль</h2>
            <p className="text-sm page-subtitle">Управление вашим аккаунтом</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5">Имя</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium page-subtitle mb-1.5">Почта</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-4 py-3 rounded-xl input-field opacity-60 cursor-not-allowed"
            />
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={saving}
            className="btn-primary px-6 py-2.5 rounded-xl font-medium flex items-center gap-2 transition-all"
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Сохранено!' : saving ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>

      <div className="card-surface rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center">
            <Palette className="w-5 h-5 text-teal-500" />
          </div>
          <div>
            <h2 className="font-semibold page-title">Визуальная тема</h2>
            <p className="text-sm page-subtitle">Выберите стиль оформления</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {themes.map(t => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                theme === t.id
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-transparent card-surface hover:scale-[1.02]'
              }`}
            >
              <div className={`w-full h-16 rounded-lg mb-3 border ${t.preview}`} />
              <div className="flex items-center gap-2">
                <t.icon className="w-4 h-4 page-subtitle" />
                <span className="font-medium text-sm page-title">{t.name}</span>
              </div>
              <p className="text-xs page-subtitle mt-1">{t.description}</p>
              {theme === t.id && (
                <div className="mt-2 flex items-center gap-1 text-emerald-500 text-xs font-medium">
                  <Check className="w-3 h-3" /> Активна
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
