export type AvatarType = 'neutral' | 'male' | 'female';

export interface Profile {
  id: string;
  username: string;
  avatar_type: AvatarType;
  equipped_accessories: string[];
  xp: number;
  points: number;
  streak: number;
  last_study_date: string | null;
  created_at: string;
}

export interface ScheduledSession {
  id: string;
  group_id: string | null;
  created_by: string;
  title: string;
  description: string;
  scheduled_at: string;
  duration: number;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  duration: number; // in minutes
  points: number;
  xp: number;
  created_at: string;
}

export interface Accessory {
  id: string;
  name: string;
  price: number;
  icon: string;
}

export interface UserInventory {
  id: string;
  user_id: string;
  accessory_id: string;
  created_at: string;
}

export interface ChatGroup {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface Message {
  id: string;
  group_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: {
    username: string;
    avatar_type: AvatarType;
  };
}
