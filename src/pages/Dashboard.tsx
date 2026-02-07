import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitBranch, Trophy, Zap, Target, ArrowRight, Clock, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getLevelFromXp } from '../lib/xp';
import type { Branch, SkillNode, Artifact } from '../types/database';
import * as Icons from 'lucide-react';

interface BranchWithStats extends Branch {
  totalNodes: number;
  completedNodes: number;
}

export default function Dashboard() {
  const { profile, user } = useAuth();
  const [branches, setBranches] = useState<BranchWithStats[]>([]);
  const [recentNodes, setRecentNodes] = useState<(SkillNode & { artifacts: Artifact[]; branchName: string; branchColor: string })[]>([]);
  const [totalNodes, setTotalNodes] = useState(0);
  const [completedNodes, setCompletedNodes] = useState(0);

  const levelInfo = getLevelFromXp(profile?.total_xp ?? 0);

  useEffect(() => {
    if (!user) return;

    async function loadData() {
      const { data: branchData } = await supabase
        .from('branches')
        .select('*')
        .eq('user_id', user!.id)
        .order('sort_order');

      const { data: nodeData } = await supabase
        .from('nodes')
        .select('*')
        .eq('user_id', user!.id);

      if (branchData && nodeData) {
        const withStats: BranchWithStats[] = branchData.map(b => {
          const branchNodes = nodeData.filter(n => n.branch_id === b.id);
          return {
            ...b,
            totalNodes: branchNodes.length,
            completedNodes: branchNodes.filter(n => n.status === 'completed').length,
          };
        });
        setBranches(withStats);
        setTotalNodes(nodeData.length);
        setCompletedNodes(nodeData.filter(n => n.status === 'completed').length);

        const completed = nodeData
          .filter(n => n.status === 'completed' && n.completed_at)
          .sort((a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime())
          .slice(0, 5);

        const withArtifacts = await Promise.all(
          completed.map(async (node) => {
            const { data: arts } = await supabase
              .from('artifacts')
              .select('*')
              .eq('node_id', node.id)
              .limit(3);
            const branch = branchData.find(b => b.id === node.branch_id);
            return {
              ...node,
              artifacts: arts || [],
              branchName: branch?.name || '',
              branchColor: branch?.color || '#3b82f6',
            };
          })
        );
        setRecentNodes(withArtifacts);
      }
    }

    loadData();
  }, [user]);

  const getIcon = (iconName: string) => {
    const IconComponent = (Icons as unknown as Record<string, Icons.LucideIcon>)[iconName];
    return IconComponent || Zap;
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <div className="card-surface rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 opacity-5">
          <Trophy className="w-full h-full" />
        </div>
        <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-20 h-20 rounded-2xl level-badge flex items-center justify-center">
            <span className="text-2xl font-bold">{levelInfo.level}</span>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold page-title">
              {profile?.display_name || 'Искатель'}
            </h1>
            <p className="page-subtitle mt-1">Уровень {levelInfo.level} -- Исследователь</p>
            <div className="mt-3 max-w-md">
              <div className="flex justify-between text-xs page-subtitle mb-1.5">
                <span>{levelInfo.currentXp} / {levelInfo.nextLevelXp} XP</span>
                <span>{Math.round(levelInfo.progress)}%</span>
              </div>
              <div className="h-2.5 rounded-full xp-track overflow-hidden">
                <div
                  className="h-full rounded-full xp-fill transition-all duration-700 ease-out"
                  style={{ width: `${levelInfo.progress}%` }}
                />
              </div>
            </div>
          </div>
          <Link
            to="/tree"
            className="btn-primary px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-all"
          >
            Открыть дерево
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-surface rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <Target className="w-6 h-6 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold page-title">{totalNodes}</p>
            <p className="text-sm page-subtitle">Всего навыков</p>
          </div>
        </div>
        <div className="card-surface rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <Star className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <p className="text-2xl font-bold page-title">{completedNodes}</p>
            <p className="text-sm page-subtitle">Освоено</p>
          </div>
        </div>
        <div className="card-surface rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
            <Zap className="w-6 h-6 text-blue-500" />
          </div>
          <div>
            <p className="text-2xl font-bold page-title">{profile?.total_xp ?? 0}</p>
            <p className="text-sm page-subtitle">Всего XP</p>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold page-title">Ветки навыков</h2>
          <Link to="/tree" className="text-sm btn-link flex items-center gap-1">
            Управление <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {branches.length === 0 ? (
          <div className="card-surface rounded-xl p-12 text-center">
            <GitBranch className="w-12 h-12 mx-auto page-subtitle opacity-50 mb-3" />
            <p className="page-subtitle">Веток навыков пока нет</p>
            <Link to="/tree" className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg mt-4 text-sm">
              Создать первую ветку <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map(branch => {
              const Icon = getIcon(branch.icon);
              const pct = branch.totalNodes > 0 ? Math.round((branch.completedNodes / branch.totalNodes) * 100) : 0;
              return (
                <Link
                  key={branch.id}
                  to="/tree"
                  className="card-surface rounded-xl p-5 hover:scale-[1.02] transition-all group"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${branch.color}20` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: branch.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium page-title truncate">{branch.name}</h3>
                      <p className="text-xs page-subtitle">{branch.completedNodes}/{branch.totalNodes} навыков</p>
                    </div>
                    <span className="text-sm font-semibold" style={{ color: branch.color }}>{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: branch.color }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {recentNodes.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold page-title mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Недавно освоенные
          </h2>
          <div className="space-y-3">
            {recentNodes.map(node => (
              <div key={node.id} className="card-surface rounded-xl p-4 flex items-center gap-4">
                <div
                  className="w-2 h-10 rounded-full flex-shrink-0"
                  style={{ backgroundColor: node.branchColor }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium page-title">{node.title}</p>
                  <p className="text-xs page-subtitle">{node.branchName} &middot; +{node.xp_reward} XP</p>
                </div>
                {node.artifacts.length > 0 && (
                  <div className="flex -space-x-2">
                    {node.artifacts.slice(0, 3).map(art => (
                      <div key={art.id} className="w-8 h-8 rounded-lg border-2 border-slate-800 bg-slate-700 overflow-hidden">
                        {art.file_type === 'image' ? (
                          <img src={art.file_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs page-subtitle">
                            {art.file_type === 'link' ? '#' : '~'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
