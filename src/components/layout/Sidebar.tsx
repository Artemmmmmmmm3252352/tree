import { NavLink, useNavigate } from 'react-router-dom';
import { TreePine, LayoutDashboard, GitBranch, Activity, Settings, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getLevelFromXp } from '../../lib/xp';

export default function Sidebar() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const levelInfo = getLevelFromXp(profile?.total_xp ?? 0);

  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Главная' },
    { to: '/tree', icon: GitBranch, label: 'Дерево навыков' },
    { to: '/progress', icon: Activity, label: 'Прогресс' },
    { to: '/settings', icon: Settings, label: 'Настройки' },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside className={`sidebar-root flex flex-col h-screen border-r transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      <div className="p-4 flex items-center gap-3 border-b sidebar-border">
        <div className="flex-shrink-0 w-10 h-10 rounded-xl sidebar-logo-bg flex items-center justify-center">
          <TreePine className="w-5 h-5 sidebar-logo-icon" />
        </div>
        {!collapsed && <span className="font-bold text-lg sidebar-text tracking-tight">SkillTree</span>}
      </div>

      {!collapsed && profile && (
        <div className="p-4 border-b sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full sidebar-avatar flex items-center justify-center text-sm font-bold">
              {levelInfo.level}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium sidebar-text truncate">{profile.display_name || 'Искатель'}</p>
              <p className="text-xs sidebar-text-muted">УР. {levelInfo.level}</p>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-xs sidebar-text-muted mb-1">
              <span>{levelInfo.currentXp} XP</span>
              <span>{levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="h-1.5 rounded-full sidebar-xp-track overflow-hidden">
              <div
                className="h-full rounded-full sidebar-xp-fill transition-all duration-500"
                style={{ width: `${levelInfo.progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 p-3 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive ? 'sidebar-nav-active' : 'sidebar-nav-inactive'
              } ${collapsed ? 'justify-center' : ''}`
            }
          >
            <link.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t sidebar-border space-y-1">
        <button
          onClick={handleSignOut}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium sidebar-nav-inactive w-full transition-all hover:bg-red-500/10 hover:text-red-400 ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Выйти</span>}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium sidebar-nav-inactive w-full transition-all ${collapsed ? 'justify-center' : ''}`}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          {!collapsed && <span>Свернуть</span>}
        </button>
      </div>
    </aside>
  );
}
