-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  avatar_type TEXT CHECK (avatar_type IN ('neutral', 'male', 'female')),
  equipped_accessories TEXT[] DEFAULT '{}',
  xp INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  last_study_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create study_sessions table
CREATE TABLE IF NOT EXISTS study_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  duration INTEGER NOT NULL,
  points INTEGER NOT NULL,
  xp INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create chat_groups table
CREATE TABLE IF NOT EXISTS chat_groups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_by UUID REFERENCES auth.users ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create group_members table
CREATE TABLE IF NOT EXISTS group_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES chat_groups ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(group_id, user_id)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES chat_groups ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create inventory table
CREATE TABLE IF NOT EXISTS inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  accessory_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, accessory_id)
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read all profiles, but only update their own
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Study Sessions: Users can only see and create their own sessions
CREATE POLICY "Users can view own sessions" ON study_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON study_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Chat Groups: Authenticated users can view and create groups
CREATE POLICY "Groups are viewable by members or creator" ON chat_groups FOR SELECT USING (
  auth.uid() = created_by OR
  EXISTS (SELECT 1 FROM group_members WHERE group_id = id AND user_id = auth.uid())
);
CREATE POLICY "Users can create groups" ON chat_groups FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Group Members: Users can view and join groups
CREATE POLICY "Members are viewable by group members" ON group_members FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = group_id AND gm.user_id = auth.uid())
);
CREATE POLICY "Users can join groups" ON group_members FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Messages: Only group members can view and send messages
CREATE POLICY "Messages are viewable by members" ON messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members WHERE group_id = messages.group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can send messages" ON messages FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM group_members WHERE group_id = messages.group_id AND user_id = auth.uid())
);

-- Inventory: Users can only see their own inventory
CREATE POLICY "Users can view own inventory" ON inventory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert into own inventory" ON inventory FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Scheduled Sessions
CREATE TABLE IF NOT EXISTS scheduled_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES chat_groups ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration INTEGER NOT NULL, -- in minutes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE scheduled_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sessions are viewable by authenticated users" ON scheduled_sessions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can create sessions" ON scheduled_sessions FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Function to equip accessory
CREATE OR REPLACE FUNCTION equip_accessory(user_id UUID, accessory_id TEXT)
RETURNS void AS $$
BEGIN
  UPDATE profiles
  SET equipped_accessories = array_append(equipped_accessories, accessory_id)
  WHERE id = user_id AND NOT (equipped_accessories @> ARRAY[accessory_id]);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to unequip accessory
CREATE OR REPLACE FUNCTION unequip_accessory(user_id UUID, accessory_id TEXT)
RETURNS void AS $$
BEGIN
  UPDATE profiles
  SET equipped_accessories = array_remove(equipped_accessories, accessory_id)
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment stats and handle streak
CREATE OR REPLACE FUNCTION increment_stats(user_id UUID, xp_inc INTEGER, points_inc INTEGER, client_date DATE)
RETURNS void AS $$
DECLARE
  last_date DATE;
  current_streak INTEGER;
BEGIN
  SELECT last_study_date, streak INTO last_date, current_streak FROM profiles WHERE id = user_id;

  IF last_date IS NULL THEN
    current_streak := 1;
  ELSIF last_date = client_date THEN
    -- Already studied today, streak stays same
  ELSIF last_date = client_date - INTERVAL '1 day' THEN
    current_streak := current_streak + 1;
  ELSE
    current_streak := 1;
  END IF;

  UPDATE profiles
  SET xp = xp + xp_inc,
      points = points + points_inc,
      streak = current_streak,
      last_study_date = client_date
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
