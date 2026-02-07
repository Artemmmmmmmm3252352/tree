import { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  type Node,
  type Edge,
  type NodeTypes,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
  ConnectionMode,
  type Connection,
} from 'reactflow';
import 'reactflow/dist/style.css';
import SkillNodeComponent from './SkillNodeComponent';
import type { SkillNode, NodePrerequisite, Branch } from '../../types/database';

interface SkillTreeCanvasProps {
  nodes: SkillNode[];
  prerequisites: NodePrerequisite[];
  branches: Branch[];
  editMode: boolean;
  selectedNodeId: string | null;
  onNodeClick: (nodeId: string) => void;
  onNodeDoubleClick: (nodeId: string) => void;
  onNodePositionChange: (nodeId: string, x: number, y: number) => void;
  onConnect: (sourceId: string, targetId: string) => void;
  onEdgeDelete: (prereqId: string) => void;
}

const nodeTypes: NodeTypes = {
  skillNode: SkillNodeComponent,
};

export default function SkillTreeCanvas({
  nodes,
  prerequisites,
  branches,
  editMode,
  selectedNodeId,
  onNodeClick,
  onNodeDoubleClick,
  onNodePositionChange,
  onConnect: onConnectProp,
  onEdgeDelete,
}: SkillTreeCanvasProps) {
  const [rfNodes, setRfNodes] = useState<Node[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);

  useMemo(() => {
    const branchMap = new Map(branches.map(b => [b.id, b]));

    const flowNodes: Node[] = nodes.map(node => {
      const branch = branchMap.get(node.branch_id);
      return {
        id: node.id,
        type: 'skillNode',
        position: { x: node.position_x, y: node.position_y },
        data: {
          label: node.title,
          status: node.status,
          xp: node.xp_reward,
          color: branch?.color || '#3b82f6',
          branchName: branch?.name || '',
          editMode,
          selected: node.id === selectedNodeId,
        },
        draggable: editMode,
      };
    });

    const flowEdges: Edge[] = prerequisites.map(p => ({
      id: p.id,
      source: p.prerequisite_id,
      target: p.node_id,
      animated: true,
      style: { stroke: '#475569', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#475569', width: 16, height: 16 },
      deletable: editMode,
    }));

    setRfNodes(flowNodes);
    setRfEdges(flowEdges);
  }, [nodes, prerequisites, branches, editMode]);

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    setRfNodes(nds => applyNodeChanges(changes, nds));
  }, []);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    setRfEdges(eds => applyEdgeChanges(changes, eds));

    changes.forEach(change => {
      if (change.type === 'remove') {
        onEdgeDelete(change.id);
      }
    });
  }, [onEdgeDelete]);

  const handleConnect: OnConnect = useCallback((connection: Connection) => {
    if (connection.source && connection.target) {
      onConnectProp(connection.source, connection.target);
    }
  }, [onConnectProp]);

  const handleNodeDragStop = useCallback((_: React.MouseEvent, node: Node) => {
    onNodePositionChange(node.id, node.position.x, node.position.y);
  }, [onNodePositionChange]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    onNodeClick(node.id);
  }, [onNodeClick]);

  const handleNodeDoubleClick = useCallback((_: React.MouseEvent, node: Node) => {
    onNodeDoubleClick(node.id);
  }, [onNodeDoubleClick]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={editMode ? handleConnect : undefined}
        onNodeDragStop={handleNodeDragStop}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="skill-tree-canvas"
      >
        <Background gap={24} size={1} className="tree-background" />
        <Controls className="tree-controls" />
      </ReactFlow>
    </div>
  );
}
