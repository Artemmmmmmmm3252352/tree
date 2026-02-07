import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { Lock, Play, CheckCircle2, Zap } from 'lucide-react';

interface SkillNodeData {
  label: string;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  xp: number;
  color: string;
  branchName: string;
  editMode: boolean;
  selected: boolean;
}

function SkillNodeComponent({ data }: NodeProps<SkillNodeData>) {
  const { label, status, xp, color, editMode, selected } = data;

  const statusStyles = {
    locked: 'opacity-50 grayscale border-slate-600/50',
    available: 'border-blue-500/50 shadow-blue-500/10',
    in_progress: 'border-amber-500/50 shadow-amber-500/10 animate-pulse-subtle',
    completed: 'border-emerald-500/50 shadow-emerald-500/20',
  };

  const StatusIcon = {
    locked: Lock,
    available: Play,
    in_progress: Zap,
    completed: CheckCircle2,
  }[status];

  const statusColor = {
    locked: '#64748b',
    available: '#3b82f6',
    in_progress: '#f59e0b',
    completed: '#22c55e',
  }[status];

  return (
    <div
      className={`skill-node px-4 py-3 rounded-xl border-2 shadow-lg cursor-pointer transition-all hover:scale-105 min-w-[140px] max-w-[200px] ${statusStyles[status]} ${selected && editMode ? 'ring-2 ring-red-400/60 ring-offset-2 ring-offset-slate-900' : ''}`}
      style={{
        borderColor: status === 'completed' ? '#22c55e80' : status === 'in_progress' ? '#f59e0b80' : `${color}40`,
        background: status === 'completed'
          ? 'linear-gradient(135deg, rgba(34,197,94,0.08), rgba(34,197,94,0.02))'
          : status === 'in_progress'
          ? 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(245,158,11,0.02))'
          : 'var(--node-bg, rgba(15,23,42,0.9))',
      }}
    >
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !border-2 !bg-slate-700 !border-slate-500" />

      <div className="flex items-start gap-2.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ backgroundColor: `${statusColor}20` }}
        >
          <StatusIcon className="w-3.5 h-3.5" style={{ color: statusColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-tight node-title truncate">{label}</p>
          <p className="text-xs node-subtitle mt-1 flex items-center gap-1">
            <Zap className="w-3 h-3" /> {xp} XP
          </p>
        </div>
      </div>

      {status === 'completed' && (
        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
          <CheckCircle2 className="w-3 h-3 text-white" />
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !border-2 !bg-slate-700 !border-slate-500"
        isConnectable={editMode}
      />
    </div>
  );
}

export default memo(SkillNodeComponent);
