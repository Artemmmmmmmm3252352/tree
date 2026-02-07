import { useEffect, useState } from 'react';
import { Activity, Image, Link as LinkIcon, FileText, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { ProgressLogEntry, Artifact, SkillNode, Branch } from '../types/database';

interface EnrichedLog extends ProgressLogEntry {
  nodeTitle: string;
  branchName: string;
  branchColor: string;
}

interface EnrichedArtifact extends Artifact {
  nodeTitle: string;
  branchColor: string;
}

export default function ProgressPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<EnrichedLog[]>([]);
  const [artifacts, setArtifacts] = useState<EnrichedArtifact[]>([]);
  const [tab, setTab] = useState<'feed' | 'gallery'>('feed');

  useEffect(() => {
    if (!user) return;

    async function load() {
      const [{ data: logData }, { data: nodeData }, { data: branchData }, { data: artData }] = await Promise.all([
        supabase.from('progress_log').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('nodes').select('*').eq('user_id', user!.id),
        supabase.from('branches').select('*').eq('user_id', user!.id),
        supabase.from('artifacts').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }),
      ]);

      const nodes = (nodeData || []) as SkillNode[];
      const branchList = (branchData || []) as Branch[];

      const enrichedLogs = (logData || []).map(log => {
        const node = nodes.find(n => n.id === log.node_id);
        const branch = branchList.find(b => b.id === node?.branch_id);
        return {
          ...log,
          nodeTitle: node?.title || 'Неизвестно',
          branchName: branch?.name || '',
          branchColor: branch?.color || '#3b82f6',
        };
      });

      const enrichedArts = (artData || []).map(art => {
        const node = nodes.find(n => n.id === art.node_id);
        const branch = branchList.find(b => b.id === node?.branch_id);
        return {
          ...art,
          nodeTitle: node?.title || 'Неизвестно',
          branchColor: branch?.color || '#3b82f6',
        };
      });

      setLogs(enrichedLogs);
      setArtifacts(enrichedArts);
    }

    load();
  }, [user]);

  const actionLabel = (action: string) => {
    switch (action) {
      case 'started': return 'Начал изучение';
      case 'artifact_uploaded': return 'Загрузил доказательство для';
      case 'completed': return 'Освоил';
      default: return action;
    }
  };

  const actionColor = (action: string) => {
    switch (action) {
      case 'started': return 'text-blue-400';
      case 'artifact_uploaded': return 'text-amber-400';
      case 'completed': return 'text-emerald-400';
      default: return 'page-subtitle';
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins} мин. назад`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} ч. назад`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} дн. назад`;
    return d.toLocaleDateString('ru-RU');
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold page-title flex items-center gap-3">
          <Activity className="w-6 h-6" />
          Прогресс
        </h1>
      </div>

      <div className="flex gap-1 p-1 rounded-xl card-surface w-fit">
        <button
          onClick={() => setTab('feed')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'feed' ? 'btn-primary' : 'page-subtitle hover:page-title'}`}
        >
          Лента активности
        </button>
        <button
          onClick={() => setTab('gallery')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'gallery' ? 'btn-primary' : 'page-subtitle hover:page-title'}`}
        >
          Галерея артефактов
        </button>
      </div>

      {tab === 'feed' && (
        <div className="space-y-3">
          {logs.length === 0 ? (
            <div className="card-surface rounded-xl p-12 text-center">
              <Activity className="w-12 h-12 mx-auto page-subtitle opacity-50 mb-3" />
              <p className="page-subtitle">Пока нет активности. Начните осваивать навыки!</p>
            </div>
          ) : (
            logs.map(log => (
              <div key={log.id} className="card-surface rounded-xl p-4 flex items-start gap-4">
                <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ backgroundColor: log.branchColor }} />
                <div className="flex-1">
                  <p className="text-sm page-title">
                    <span className={actionColor(log.action)}>{actionLabel(log.action)}</span>{' '}
                    <span className="font-medium">{log.nodeTitle}</span>
                  </p>
                  {log.details && <p className="text-xs page-subtitle mt-1">{log.details}</p>}
                  <p className="text-xs page-subtitle mt-1">{log.branchName} &middot; {formatDate(log.created_at)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'gallery' && (
        <div>
          {artifacts.length === 0 ? (
            <div className="card-surface rounded-xl p-12 text-center">
              <Image className="w-12 h-12 mx-auto page-subtitle opacity-50 mb-3" />
              <p className="page-subtitle">Артефактов пока нет</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {artifacts.map(art => (
                <div key={art.id} className="card-surface rounded-xl overflow-hidden group">
                  {art.file_type === 'image' ? (
                    <div className="aspect-video bg-slate-800 overflow-hidden">
                      <img src={art.file_url} alt={art.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    </div>
                  ) : (
                    <div className="aspect-video bg-slate-800 flex items-center justify-center">
                      {art.file_type === 'link' ? (
                        <LinkIcon className="w-8 h-8 page-subtitle" />
                      ) : art.file_type === 'video' ? (
                        <FileText className="w-8 h-8 page-subtitle" />
                      ) : (
                        <FileText className="w-8 h-8 page-subtitle" />
                      )}
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: art.branchColor }} />
                      <span className="text-xs font-medium page-title">{art.nodeTitle}</span>
                    </div>
                    {art.caption && <p className="text-xs page-subtitle">{art.caption}</p>}
                    {art.file_type === 'link' && (
                      <a
                        href={art.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs btn-link mt-2"
                      >
                        Открыть ссылку <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <p className="text-xs page-subtitle mt-2">{formatDate(art.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
