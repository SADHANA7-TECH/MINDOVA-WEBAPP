import React, { useState, useEffect } from 'react';
import { Card, Button } from './UI';
import { Profile, ChatGroup } from '../types';
import { 
  Video, 
  Phone, 
  Users as UsersIcon,
  Search,
  Plus,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { StudyCall } from './StudyCall';

export const StudyCalls = ({ profile }: { profile: Profile }) => {
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCallGroup, setActiveCallGroup] = useState<ChatGroup | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUserGroups();
  }, []);

  const fetchUserGroups = async () => {
    setLoading(true);
    try {
      const { data: memberships, error: memError } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('user_id', profile.id);

      if (memError) throw memError;

      if (memberships && memberships.length > 0) {
        const groupIds = memberships.map(m => m.group_id);
        const { data: groupsData, error: groupsError } = await supabase
          .from('chat_groups')
          .select('*')
          .in('id', groupIds);

        if (groupsError) throw groupsError;
        setGroups(groupsData || []);
      }
    } catch (err) {
      console.error('Error fetching groups for calls:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredGroups = groups.filter(g => 
    g.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (activeCallGroup) {
    return (
      <StudyCall 
        groupId={activeCallGroup.id}
        userId={profile.id}
        username={profile.username}
        onClose={() => setActiveCallGroup(null)}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black mb-2">Study Calls</h1>
          <p className="text-white/40">Join a real-time study session with your group members.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={18} />
          <input 
            type="text"
            placeholder="Search groups..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 w-full md:w-64 focus:outline-none focus:border-[#04d9ff] transition-all"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-[#04d9ff] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : groups.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-white/20">
            <UsersIcon size={40} />
          </div>
          <h2 className="text-xl font-bold mb-2">No Groups Found</h2>
          <p className="text-white/40 mb-8 max-w-xs mx-auto">You need to be in a group to start or join a study call with your friends.</p>
          <Button variant="primary" onClick={() => window.dispatchEvent(new CustomEvent('switchTab', { detail: { tab: 'chat' } }))}>
            Go to Group Chat
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredGroups.map((group) => (
              <motion.div
                key={group.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Card className="group hover:border-[#04d9ff]/50 transition-all p-6 flex flex-col h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#04d9ff]/10 flex items-center justify-center text-[#04d9ff]">
                      <Video size={24} />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                      Available
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-1 truncate">{group.name}</h3>
                  <p className="text-xs text-white/40 mb-6 flex items-center gap-1">
                    <UsersIcon size={12} /> Study with your group
                  </p>

                  <div className="mt-auto flex gap-2">
                    <Button 
                      className="flex-1 gap-2" 
                      onClick={() => setActiveCallGroup(group)}
                    >
                      <Phone size={16} /> Start Call
                    </Button>
                    <Button 
                      variant="secondary" 
                      className="px-3"
                      onClick={() => window.dispatchEvent(new CustomEvent('switchTab', { detail: { tab: 'chat', group: group } }))}
                    >
                      <ArrowRight size={18} />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="bg-gradient-to-r from-[#ff2edc]/10 to-[#04d9ff]/10 border border-white/10 rounded-3xl p-8 flex flex-col md:flex-row items-center gap-8">
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-2xl font-black mb-2 flex items-center justify-center md:justify-start gap-2">
            <Plus className="text-[#04d9ff]" /> Create a New Study Circle
          </h2>
          <p className="text-white/60">Want to study with specific friends? Create a new group and invite them using a unique ID or link.</p>
        </div>
        <Button size="lg" onClick={() => window.dispatchEvent(new CustomEvent('switchTab', { detail: { tab: 'chat' } }))}>
          Create Group
        </Button>
      </div>
    </div>
  );
};
