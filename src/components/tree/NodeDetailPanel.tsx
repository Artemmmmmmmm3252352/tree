import { useState, useEffect } from 'react';
import {
  X, Lock, Play, CheckCircle2, Upload, Link as LinkIcon,
  ExternalLink, Trash2, Award, AlertCircle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { SkillNode, Artifact, NodePrerequisite } from '../../types/database';

interface NodeDetailPanelProps {
  node: SkillNode;
  allNodes: SkillNode[];
  prerequisites: NodePrerequisite[];
  onClose: () => void;
  onNodeUpdated: () => void;
  onDelete?: (nodeId: string) => void;
}

export default function NodeDetailPanel({ node, allNodes, prerequisites, onClose, onNodeUpdated, onDelete }: NodeDetailPanelProps) {
  const { user, refreshProfile } = useAuth();
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadType, setUploadType] = useState<'link' | 'image'>('link');
  const [linkUrl, setLinkUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showPrereqs, setShowPrereqs] = useState(true);

  const prereqIds = prerequisites
    .filter(p => p.node_id === node.id)
    .map(p => p.prerequisite_id);
  const prereqNodes = allNodes.filter(n => prereqIds.includes(n.id));
  const childPrereqs = prerequisites.filter(p => p.prerequisite_id === node.id);
  const childNodes = allNodes.filter(n => childPrereqs.some(cp => cp.node_id === n.id));

  const allPrereqsCompleted = prereqNodes.every(n => n.status === 'completed');
  const hasArtifacts = artifacts.length > 0;
  const canComplete = allPrereqsCompleted && hasArtifacts && node.status !== 'completed';

  useEffect(() => {
    loadArtifacts();
  }, [node.id]);

  async function loadArtifacts() {
    const { data } = await supabase
      .from('artifacts')
      .select('*')
      .eq('node_id', node.id)
      .order('created_at', { ascending: false });
    setArtifacts(data || []);
  }

  async function handleStartSkill() {
    if (!user) return;
    await supabase.from('nodes').update({ status: 'in_progress' }).eq('id', node.id);
    await supabase.from('progress_log').insert({
      user_id: user.id,
      node_id: node.id,
      action: 'started',
      details: `Начал изучение "${node.title}"`,
    });
    onNodeUpdated();
  }

  async function handleUploadArtifact() {
    if (!user || !linkUrl.trim()) return;
    setUploading(true);
    await supabase.from('artifacts').insert({
      node_id: node.id,
      user_id: user.id,
      file_url: linkUrl.trim(),
      file_type: uploadType,
      caption: caption.trim(),
    });
    await supabase.from('progress_log').insert({
      user_id: user.id,
      node_id: node.id,
      action: 'artifact_uploaded',
      details: caption.trim() || `Загружено доказательство (${uploadType})`,
    });
    setLinkUrl('');
    setCaption('');
    setShowUpload(false);
    setUploading(false);
    await loadArtifacts();
    onNodeUpdated();
  }

  async function handleDeleteArtifact(artifactId: string) {
    await supabase.from('artifacts').delete().eq('id', artifactId);
    await loadArtifacts();
  }

  async function handleComplete() {
    if (!user) return;
    const now = new Date().toISOString();
    await supabase.from('nodes').update({ status: 'completed', completed_at: now }).eq('id', node.id);

    await supabase.from('progress_log').insert({
      user_id: user.id,
      node_id: node.id,
      action: 'completed',
      details: `Освоил "${node.title}" -- +${node.xp_reward} XP`,
    });

    const { data: profile } = await supabase.from('profiles').select('total_xp').eq('id', user.id).maybeSingle();
    if (profile) {
      const newXp = (profile.total_xp || 0) + node.xp_reward;
      let level = 1;
      let remaining = newXp;
      while (remaining >= Math.floor(100 * Math.pow(level, 1.5))) {
        remaining -= Math.floor(100 * Math.pow(level, 1.5));
        level++;
      }
      await supabase.from('profiles').update({ total_xp: newXp, current_level: level, updated_at: now }).eq('id', user.id);
    }

    for (const childPre of childPrereqs) {
      const childNode = allNodes.find(n => n.id === childPre.node_id);
      if (childNode && childNode.status === 'locked') {
        const childReqs = prerequisites.filter(p => p.node_id === childNode.id);
        const allMet = childReqs.every(cr => {
          if (cr.prerequisite_id === node.id) return true;
          const pNode = allNodes.find(n => n.id === cr.prerequisite_id);
          return pNode?.status === 'completed';
        });
        if (allMet) {
          await supabase.from('nodes').update({ status: 'available' }).eq('id', childNode.id);
        }
      }
    }

    await refreshProfile();
    onNodeUpdated();
  }

  const statusConfig = {
    locked: { icon: Lock, label: 'Заблокирован', color: 'text-slate-500', bg: 'bg-slate-500/10' },
    available: { icon: Play, label: 'Доступен', color: 'text-blue-400', bg: 'bg-blue-500/10' },
    in_progress: { icon: Play, label: 'В процессе', color: 'text-amber-400', bg: 'bg-amber-500/10' },
    completed: { icon: CheckCircle2, label: 'Освоен', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  };

  const config = statusConfig[node.status] || statusConfig.locked;
  const StatusIcon = config.icon;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md card-surface shadow-2xl overflow-y-auto animate-slide-in-right">
        <div className="sticky top-0 z-10 card-surface border-b sidebar-border p-4 flex items-center justify-between">
          <h2 className="font-semibold page-title truncate pr-2">{node.title}</h2>
          <div className="flex items-center gap-1">
            {onDelete && (
              <button
                onClick={() => onDelete(node.id)}
                className="p-2 rounded-lg hover:bg-red-500/10 transition-colors text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors page-subtitle">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${config.bg} ${config.color} text-sm font-medium`}>
            <StatusIcon className="w-4 h-4" />
            {config.label}
          </div>

          {node.description && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider page-subtitle mb-2">Описание</h3>
              <p className="text-sm page-title leading-relaxed">{node.description}</p>
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium page-title">{node.xp_reward} XP</span>
            </div>
          </div>

          {node.unlock_criteria && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider page-subtitle mb-2">Критерий разблокировки</h3>
              <p className="text-sm page-title bg-amber-500/5 border border-amber-500/10 rounded-lg p-3">{node.unlock_criteria}</p>
            </div>
          )}

          {prereqNodes.length > 0 && (
            <div>
              <button
                onClick={() => setShowPrereqs(!showPrereqs)}
                className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider page-subtitle mb-2 w-full"
              >
                Требования ({prereqNodes.length})
                {showPrereqs ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
              </button>
              {showPrereqs && (
                <div className="space-y-2">
                  {prereqNodes.map(pn => (
                    <div key={pn.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-500/5">
                      {pn.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      )}
                      <span className="text-sm page-title">{pn.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {childNodes.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider page-subtitle mb-2">Открывает ({childNodes.length})</h3>
              <div className="space-y-2">
                {childNodes.map(cn => (
                  <div key={cn.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-500/5">
                    <Lock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    <span className="text-sm page-title">{cn.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {node.status !== 'locked' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider page-subtitle">Доказательства ({artifacts.length})</h3>
                {node.status !== 'completed' && (
                  <button
                    onClick={() => setShowUpload(!showUpload)}
                    className="text-xs btn-link flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" /> Загрузить
                  </button>
                )}
              </div>

              {showUpload && (
                <div className="card-surface rounded-xl p-4 space-y-3 mb-3 border sidebar-border">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setUploadType('link')}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${uploadType === 'link' ? 'btn-primary' : 'page-subtitle hover:page-title'}`}
                    >
                      <LinkIcon className="w-3 h-3 inline mr-1" /> Ссылка
                    </button>
                    <button
                      onClick={() => setUploadType('image')}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${uploadType === 'image' ? 'btn-primary' : 'page-subtitle hover:page-title'}`}
                    >
                      <Upload className="w-3 h-3 inline mr-1" /> Изображение
                    </button>
                  </div>
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={e => setLinkUrl(e.target.value)}
                    placeholder={uploadType === 'link' ? 'https://github.com/...' : 'https://example.com/image.png'}
                    className="w-full px-3 py-2.5 rounded-lg input-field text-sm"
                  />
                  <input
                    type="text"
                    value={caption}
                    onChange={e => setCaption(e.target.value)}
                    placeholder="Подпись (необязательно)"
                    className="w-full px-3 py-2.5 rounded-lg input-field text-sm"
                  />
                  <button
                    onClick={handleUploadArtifact}
                    disabled={!linkUrl.trim() || uploading}
                    className="btn-primary w-full py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    {uploading ? 'Загрузка...' : 'Добавить доказательство'}
                  </button>
                </div>
              )}

              {artifacts.length === 0 ? (
                <p className="text-xs page-subtitle italic">Доказательств пока нет</p>
              ) : (
                <div className="space-y-2">
                  {artifacts.map(art => (
                    <div key={art.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-500/5 group">
                      {art.file_type === 'image' ? (
                        <img src={art.file_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-600/50 flex items-center justify-center flex-shrink-0">
                          <LinkIcon className="w-4 h-4 page-subtitle" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm page-title truncate">{art.caption || art.file_url}</p>
                        <p className="text-xs page-subtitle">{art.file_type}</p>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <a
                          href={art.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded hover:bg-white/10"
                        >
                          <ExternalLink className="w-3.5 h-3.5 page-subtitle" />
                        </a>
                        {node.status !== 'completed' && (
                          <button onClick={() => handleDeleteArtifact(art.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-400">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-2 space-y-2">
            {node.status === 'available' && (
              <button onClick={handleStartSkill} className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-medium flex items-center justify-center gap-2 transition-all">
                <Play className="w-4 h-4" /> Начать изучение
              </button>
            )}
            {node.status === 'in_progress' && canComplete && (
              <button onClick={handleComplete} className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold flex items-center justify-center gap-2 transition-all">
                <CheckCircle2 className="w-4 h-4" /> Отметить как освоенный
              </button>
            )}
            {node.status === 'in_progress' && !canComplete && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/10">
                <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-400">
                  {!allPrereqsCompleted
                    ? 'Сначала выполните все требования'
                    : 'Загрузите хотя бы одно доказательство мастерства'}
                </p>
              </div>
            )}
            {node.status === 'locked' && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-500/5 border border-slate-500/10">
                <Lock className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs page-subtitle">Навык заблокирован. Выполните требования, чтобы разблокировать.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
