export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  total_xp: number;
  current_level: number;
  theme: 'scroll' | 'cyber' | 'minimal';
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface SkillNode {
  id: string;
  branch_id: string;
  user_id: string;
  title: string;
  description: string;
  xp_reward: number;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  position_x: number;
  position_y: number;
  unlock_criteria: string;
  completed_at: string | null;
  created_at: string;
}

export interface NodePrerequisite {
  id: string;
  node_id: string;
  prerequisite_id: string;
  user_id: string;
}

export interface Artifact {
  id: string;
  node_id: string;
  user_id: string;
  file_url: string;
  file_type: 'image' | 'video' | 'link' | 'file';
  caption: string;
  created_at: string;
}

export interface ProgressLogEntry {
  id: string;
  user_id: string;
  node_id: string;
  action: 'started' | 'artifact_uploaded' | 'completed';
  details: string;
  created_at: string;
}
