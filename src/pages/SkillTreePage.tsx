import { useEffect, useState, useCallback } from 'react';
import {
  Plus, Pencil, Eye, Trash2, GitBranch,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import SkillTreeCanvas from '../components/tree/SkillTreeCanvas';
import BranchManager from '../components/tree/BranchManager';
import NodeDetailPanel from '../components/tree/NodeDetailPanel';
import AddNodeModal from '../components/tree/AddNodeModal';
import type { Branch, SkillNode, NodePrerequisite } from '../types/database';

export default function SkillTreePage() {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [nodes, setNodes] = useState<SkillNode[]>([]);
  const [prerequisites, setPrerequisites] = useState<NodePrerequisite[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [detailNodeId, setDetailNodeId] = useState<string | null>(null);
  const [showAddNode, setShowAddNode] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;

    const [{ data: b }, { data: n }, { data: p }] = await Promise.all([
      supabase.from('branches').select('*').eq('user_id', user.id).order('sort_order'),
      supabase.from('nodes').select('*').eq('user_id', user.id),
      supabase.from('node_prerequisites').select('*').eq('user_id', user.id),
    ]);

    setBranches(b || []);
    setNodes(n || []);
    setPrerequisites(p || []);

    if (!activeBranchId && b && b.length > 0) {
      setActiveBranchId(b[0].id);
    }
  }, [user, activeBranchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredNodes = activeBranchId
    ? nodes.filter(n => n.branch_id === activeBranchId)
    : nodes;

  const filteredPrereqs = prerequisites.filter(p => {
    const childNode = filteredNodes.find(n => n.id === p.node_id);
    const parentNode = filteredNodes.find(n => n.id === p.prerequisite_id);
    return childNode && parentNode;
  });

  const detailNode = detailNodeId ? nodes.find(n => n.id === detailNodeId) : null;

  async function handleCreateBranch(name: string, icon: string, color: string) {
    if (!user) return;
    const { data } = await supabase.from('branches').insert({
      user_id: user.id,
      name,
      icon,
      color,
      sort_order: branches.length,
    }).select().maybeSingle();
    if (data) {
      setBranches(prev => [...prev, data]);
      setActiveBranchId(data.id);
    }
  }

  async function handleUpdateBranch(id: string, name: string, icon: string, color: string) {
    await supabase.from('branches').update({ name, icon, color }).eq('id', id);
    setBranches(prev => prev.map(b => b.id === id ? { ...b, name, icon, color } : b));
  }

  async function handleDeleteBranch(id: string) {
    await supabase.from('branches').delete().eq('id', id);
    setBranches(prev => prev.filter(b => b.id !== id));
    if (activeBranchId === id) {
      setActiveBranchId(branches.find(b => b.id !== id)?.id || null);
    }
    setNodes(prev => prev.filter(n => n.branch_id !== id));
  }

  async function handleAddNode(title: string, description: string, xpReward: number, unlockCriteria: string) {
    if (!user || !activeBranchId) return;
    const offsetX = Math.random() * 400;
    const offsetY = Math.random() * 400;

    const { data } = await supabase.from('nodes').insert({
      branch_id: activeBranchId,
      user_id: user.id,
      title,
      description,
      xp_reward: xpReward,
      status: 'available',
      position_x: 200 + offsetX,
      position_y: 100 + offsetY,
      unlock_criteria: unlockCriteria,
    }).select().maybeSingle();

    if (data) {
      setNodes(prev => [...prev, data]);
      setShowAddNode(false);
    }
  }

  async function handleNodePositionChange(nodeId: string, x: number, y: number) {
    await supabase.from('nodes').update({ position_x: x, position_y: y }).eq('id', nodeId);
    setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, position_x: x, position_y: y } : n));
  }

  async function handleConnect(sourceId: string, targetId: string) {
    if (!user) return;
    const exists = prerequisites.some(
      p => p.prerequisite_id === sourceId && p.node_id === targetId
    );
    if (exists) return;

    const { data } = await supabase.from('node_prerequisites').insert({
      prerequisite_id: sourceId,
      node_id: targetId,
      user_id: user.id,
    }).select().maybeSingle();

    if (data) {
      const newPrereqs = [...prerequisites, data];
      setPrerequisites(newPrereqs);

      const targetNode = nodes.find(n => n.id === targetId);
      if (targetNode && (targetNode.status === 'available' || targetNode.status === 'locked')) {
        const allTargetPrereqs = newPrereqs.filter(p => p.node_id === targetId);
        const allMet = allTargetPrereqs.every(p => {
          const pNode = nodes.find(n => n.id === p.prerequisite_id);
          return pNode?.status === 'completed';
        });

        const newStatus = allMet ? 'available' : 'locked';
        if (targetNode.status !== newStatus) {
          await supabase.from('nodes').update({ status: newStatus }).eq('id', targetId);
          setNodes(prev => prev.map(n => n.id === targetId ? { ...n, status: newStatus } : n));
        }
      }
    }
  }

  async function handleEdgeDelete(prereqId: string) {
    const deleted = prerequisites.find(p => p.id === prereqId);
    await supabase.from('node_prerequisites').delete().eq('id', prereqId);
    const newPrereqs = prerequisites.filter(p => p.id !== prereqId);
    setPrerequisites(newPrereqs);

    if (deleted) {
      const targetNode = nodes.find(n => n.id === deleted.node_id);
      if (targetNode && targetNode.status === 'locked') {
        const remaining = newPrereqs.filter(p => p.node_id === deleted.node_id);
        const allMet = remaining.length === 0 || remaining.every(p => {
          const pNode = nodes.find(n => n.id === p.prerequisite_id);
          return pNode?.status === 'completed';
        });
        if (allMet) {
          await supabase.from('nodes').update({ status: 'available' }).eq('id', targetNode.id);
          setNodes(prev => prev.map(n => n.id === targetNode.id ? { ...n, status: 'available' } : n));
        }
      }
    }
  }

  async function handleDeleteSelectedNode() {
    if (!selectedNodeId) return;
    await supabase.from('nodes').delete().eq('id', selectedNodeId);
    setNodes(prev => prev.filter(n => n.id !== selectedNodeId));
    setPrerequisites(prev => prev.filter(p => p.node_id !== selectedNodeId && p.prerequisite_id !== selectedNodeId));
    setSelectedNodeId(null);
    setDetailNodeId(null);
  }

  return (
    <div className="h-full flex">
      <div className="w-64 flex-shrink-0 border-r sidebar-border p-4 overflow-y-auto card-surface">
        <BranchManager
          branches={branches}
          activeBranchId={activeBranchId}
          onSelectBranch={setActiveBranchId}
          onCreateBranch={handleCreateBranch}
          onUpdateBranch={handleUpdateBranch}
          onDeleteBranch={handleDeleteBranch}
        />

        {activeBranchId && (
          <div className="mt-6 pt-4 border-t sidebar-border space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider page-subtitle px-1">Инструменты</span>

            <button
              onClick={() => setEditMode(!editMode)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                editMode ? 'btn-primary' : 'sidebar-nav-inactive'
              }`}
            >
              {editMode ? <Pencil className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {editMode ? 'Режим редактирования' : 'Режим просмотра'}
            </button>

            {editMode && (
              <>
                <button
                  onClick={() => setShowAddNode(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm sidebar-nav-inactive hover:text-emerald-400"
                >
                  <Plus className="w-4 h-4" /> Добавить навык
                </button>
                {selectedNodeId && (
                  <button
                    onClick={handleDeleteSelectedNode}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" /> Удалить выбранный
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 relative">
        {filteredNodes.length === 0 && activeBranchId ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <GitBranch className="w-16 h-16 page-subtitle opacity-30" />
            <p className="page-subtitle text-lg">В этой ветке пока нет навыков</p>
            <button
              onClick={() => { setEditMode(true); setShowAddNode(true); }}
              className="btn-primary px-6 py-3 rounded-xl font-medium flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Добавить первый навык
            </button>
          </div>
        ) : !activeBranchId ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <GitBranch className="w-16 h-16 page-subtitle opacity-30" />
            <p className="page-subtitle text-lg">Выберите или создайте ветку</p>
          </div>
        ) : (
          <SkillTreeCanvas
            nodes={filteredNodes}
            prerequisites={filteredPrereqs}
            branches={branches}
            editMode={editMode}
            selectedNodeId={selectedNodeId}
            onNodeClick={(id) => {
              setSelectedNodeId(id);
              if (!editMode) setDetailNodeId(id);
            }}
            onNodeDoubleClick={(id) => setDetailNodeId(id)}
            onNodePositionChange={handleNodePositionChange}
            onConnect={handleConnect}
            onEdgeDelete={handleEdgeDelete}
          />
        )}

        {editMode && activeBranchId && (
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            <div className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium">
              Режим редактирования -- перетаскивайте узлы, соединяйте связями
            </div>
          </div>
        )}
      </div>

      {detailNode && (
        <NodeDetailPanel
          node={detailNode}
          allNodes={nodes}
          prerequisites={prerequisites}
          onClose={() => setDetailNodeId(null)}
          onNodeUpdated={loadData}
          onDelete={async (nodeId) => {
            await supabase.from('nodes').delete().eq('id', nodeId);
            setNodes(prev => prev.filter(n => n.id !== nodeId));
            setPrerequisites(prev => prev.filter(p => p.node_id !== nodeId && p.prerequisite_id !== nodeId));
            setSelectedNodeId(null);
            setDetailNodeId(null);
          }}
        />
      )}

      {showAddNode && activeBranchId && (
        <AddNodeModal
          onClose={() => setShowAddNode(false)}
          onAdd={handleAddNode}
        />
      )}
    </div>
  );
}
