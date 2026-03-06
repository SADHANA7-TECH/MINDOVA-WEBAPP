import React, { useState, useEffect, useRef } from 'react';
import { Card, Button } from './UI';
import { supabase } from '../lib/supabase';
import { Profile, Message, ChatGroup } from '../types';
import { Send, Plus, Hash, Users as UsersIcon, Copy, Check, LogOut, Video as VideoIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { StudyCall } from './StudyCall';

export const GroupChat = ({ profile }: { profile: Profile }) => {
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<ChatGroup | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [joinId, setJoinId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [inCall, setInCall] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const profileCache = useRef<Record<string, any>>({});

  useEffect(() => {
    fetchGroups();
    
    const handleSwitchTab = (e: any) => {
      if (e.detail?.tab === 'chat' && e.detail.group) {
        setActiveGroup(e.detail.group);
      }
    };
    window.addEventListener('switchTab', handleSwitchTab);
    
    // Check for join link in URL
    const params = new URLSearchParams(window.location.search);
    const joinIdFromUrl = params.get('join');
    if (joinIdFromUrl) {
      handleAutoJoin(joinIdFromUrl);
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    return () => window.removeEventListener('switchTab', handleSwitchTab);
  }, []);

  const handleAutoJoin = async (id: string) => {
    setLoading(true);
    try {
      const { data: group, error: fetchError } = await supabase
        .from('chat_groups')
        .select('*')
        .eq('id', id)
        .single();

      if (group) {
        await supabase.from('group_members').insert({
          group_id: group.id,
          user_id: profile.id
        });
        await fetchGroups();
        setActiveGroup(group);
      }
    } catch (err) {
      console.error("Auto-join error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeGroup) {
      fetchMessages(activeGroup.id);
      fetchMembers(activeGroup.id);
      const subscription = supabase
        .channel(`group-${activeGroup.id}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `group_id=eq.${activeGroup.id}`
        }, (payload) => {
          const newMsg = payload.new as Message;
          // Fetch profile for the new message
          fetchUserProfile(newMsg.user_id).then(userProfile => {
            setMessages(prev => [...prev, { ...newMsg, profiles: userProfile }]);
          });
        })
        .subscribe();

      return () => {
        supabase.removeChannel(subscription);
      };
    }
  }, [activeGroup]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchGroups = async () => {
    const { data, error } = await supabase
      .from('chat_groups')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) {
      setGroups(data);
      if (data.length > 0 && !activeGroup) setActiveGroup(data[0]);
    }
  };

  const fetchMessages = async (groupId: string) => {
    const { data } = await supabase
      .from('messages')
      .select('*, profiles(username, avatar_type)')
      .eq('group_id', groupId)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  };

  const fetchMembers = async (groupId: string) => {
    const { data } = await supabase
      .from('group_members')
      .select('profiles(id, username, avatar_type)')
      .eq('group_id', groupId);
    if (data) setMembers(data.map(m => m.profiles));
  };

  const fetchUserProfile = async (userId: string) => {
    if (profileCache.current[userId]) return profileCache.current[userId];
    const { data } = await supabase.from('profiles').select('username, avatar_type').eq('id', userId).single();
    if (data) profileCache.current[userId] = data;
    return data;
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeGroup || loading) return;

    setLoading(true);
    const { error } = await supabase.from('messages').insert({
      group_id: activeGroup.id,
      user_id: profile.id,
      content: input.trim()
    });

    if (!error) setInput('');
    setLoading(false);
  };

  const startCall = async () => {
    if (!activeGroup) return;
    
    // Send a message to the group about the call
    await supabase.from('messages').insert({
      group_id: activeGroup.id,
      user_id: profile.id,
      content: `[CALL_START]:${activeGroup.id}`
    });
    
    setInCall(true);
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name || loading) return;

    setLoading(true);
    console.log("Attempting to create group:", name);

    try {
      // 1. Insert the group
      const { data: insertedData, error: insertError } = await supabase
        .from('chat_groups')
        .insert({
          name: name,
          created_by: profile.id
        })
        .select();

      if (insertError) throw insertError;

      const newGroup = insertedData?.[0];
      if (!newGroup) throw new Error("Group created but no data returned.");

      // 2. Add creator as member
      const { error: memberError } = await supabase
        .from('group_members')
        .insert({
          group_id: newGroup.id,
          user_id: profile.id
        });

      if (memberError) {
        console.error("Member join error:", memberError);
        alert("Group created! Now use the ID to join: " + newGroup.id);
      }

      // 3. Update UI
      setNewGroupName('');
      setIsCreating(false);
      await fetchGroups();
      setActiveGroup(newGroup);
    } catch (err: any) {
      console.error("Creation error:", err);
      alert("Error: " + (err.message || "Could not create group"));
    } finally {
      setLoading(false);
    }
  };

  const joinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = joinId.trim();
    if (!id || loading) return;

    setLoading(true);
    console.log("Attempting to join group:", id);

    try {
      // 1. First check if group exists (Public discovery policy allows this)
      const { data: group, error: fetchError } = await supabase
        .from('chat_groups')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError || !group) {
        console.error("Fetch error:", fetchError);
        alert("Group not found. Please check the ID and try again.");
        setLoading(false);
        return;
      }

      // 2. Add as member
      const { error: joinError } = await supabase.from('group_members').insert({
        group_id: group.id,
        user_id: profile.id
      });

      if (joinError) {
        if (joinError.code === '23505') {
          // Already a member, just switch to it
          console.log("User already a member, switching to group");
          setActiveGroup(group);
          setJoinId('');
        } else {
          console.error("Join error:", joinError);
          alert("Error joining group: " + joinError.message);
        }
      } else {
        // Successfully joined
        console.log("Successfully joined group:", group.name);
        await fetchGroups();
        setActiveGroup(group);
        setJoinId('');
      }
    } catch (err: any) {
      console.error("Unexpected join error:", err);
      alert("An unexpected error occurred: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const leaveGroup = async () => {
    if (!activeGroup || !confirm(`Are you sure you want to leave ${activeGroup.name}?`)) return;

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', activeGroup.id)
      .eq('user_id', profile.id);

    if (!error) {
      setGroups(prev => prev.filter(g => g.id !== activeGroup.id));
      setActiveGroup(null);
    }
  };

  const copyInvite = () => {
    if (!activeGroup) return;
    const inviteLink = `${window.location.origin}${window.location.pathname}?join=${activeGroup.id}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* Groups Sidebar */}
      <Card className="w-80 p-0 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
          <h2 className="font-bold flex items-center gap-2">
            <UsersIcon size={18} className="text-[#04d9ff]" />
            Study Groups
          </h2>
          <button 
            onClick={() => setIsCreating(!isCreating)} 
            className={cn("p-1.5 rounded-lg transition-colors", isCreating ? "bg-[#04d9ff] text-white" : "hover:bg-white/10 text-[#04d9ff]")}
          >
            <Plus size={18} />
          </button>
        </div>

        {isCreating && (
          <div className="p-4 border-b border-white/10 bg-[#04d9ff]/5 animate-in slide-in-from-top duration-200">
            <form onSubmit={handleCreateGroup} className="space-y-3">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="New Group Name"
                autoFocus
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#04d9ff]"
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" className="flex-1" disabled={loading || !newGroupName.trim()}>
                  {loading ? 'Creating...' : 'Create Group'}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreating(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        <div className="p-4 border-b border-white/10">
          <form onSubmit={joinGroup} className="flex gap-2">
            <input
              type="text"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="Enter Group ID to join"
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#04d9ff]"
            />
            <Button type="submit" size="sm" disabled={loading || !joinId.trim()}>
              Join
            </Button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {groups.length === 0 ? (
            <div className="text-center py-8 text-white/20">
              <p className="text-sm">No groups joined yet.</p>
            </div>
          ) : (
            groups.map(group => (
              <button
                key={group.id}
                onClick={() => setActiveGroup(group)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left",
                  activeGroup?.id === group.id ? "bg-[#04d9ff]/10 text-[#04d9ff]" : "text-white/50 hover:text-white hover:bg-white/5"
                )}
              >
                <Hash size={18} />
                <span className="font-medium truncate">{group.name}</span>
              </button>
            ))
          )}
        </div>
      </Card>

      {/* Main Chat Area */}
      <Card className="flex-1 p-0 flex flex-col overflow-hidden">
        {activeGroup ? (
          <>
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-3">
                <Hash className="text-[#04d9ff]" />
                <div>
                  <h2 className="text-xl font-bold">{activeGroup.name}</h2>
                  <p className="text-[10px] text-white/40 font-mono uppercase tracking-widest">ID: {activeGroup.id}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="primary" 
                  size="sm" 
                  onClick={startCall}
                  className="gap-2"
                >
                  <VideoIcon size={14} />
                  <span className="hidden sm:inline">Start Call</span>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowMembers(!showMembers)}
                  className={cn("gap-2", showMembers && "bg-white/10 text-[#04d9ff]")}
                >
                  <UsersIcon size={14} />
                  <span className="hidden sm:inline">{members.length} Members</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={copyInvite} className="gap-2 min-w-[120px]">
                  {copied ? <Check size={14} className="text-emerald-400" key="check" /> : <Copy size={14} key="copy" />}
                  {copied ? 'Copied Link' : 'Invite Link'}
                </Button>
                <Button variant="ghost" size="sm" onClick={leaveGroup} className="text-red-400 hover:bg-red-400/10">
                  <LogOut size={14} />
                </Button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 flex flex-col min-w-0">
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-2">
                  {messages.map((msg, i) => {
                    const isOwn = msg.user_id === profile.id;
                    const prevMsg = messages[i - 1];
                    const isSameUser = prevMsg?.user_id === msg.user_id;
                    const timeDiff = prevMsg ? (new Date(msg.created_at).getTime() - new Date(prevMsg.created_at).getTime()) / 1000 / 60 : 10;
                    const isGrouped = isSameUser && timeDiff < 5;

                    return (
                      <div key={msg.id} className={cn(
                        "flex gap-3", 
                        isOwn ? "flex-row-reverse" : "flex-row",
                        !isGrouped && "mt-4"
                      )}>
                        {!isGrouped ? (
                          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl shrink-0">
                            {msg.profiles?.avatar_type === 'male' ? '👨' : msg.profiles?.avatar_type === 'female' ? '👩' : '👤'}
                          </div>
                        ) : (
                          <div className="w-10 shrink-0" />
                        )}
                        <div className={cn("max-w-[70%]", isOwn ? "items-end" : "items-start")}>
                          {!isGrouped && (
                            <div className={cn("flex items-center gap-2 mb-1 px-1", isOwn && "flex-row-reverse")}>
                              <span className="text-xs font-bold text-white/40">{msg.profiles?.username}</span>
                              <span className="text-[10px] text-white/20">{format(new Date(msg.created_at), 'HH:mm')}</span>
                            </div>
                          )}
                          <div className={cn(
                            "p-3 rounded-2xl text-sm relative group",
                            isOwn 
                              ? "bg-[#04d9ff] text-white rounded-tr-none" 
                              : "bg-white/5 border border-white/10 rounded-tl-none",
                            isGrouped && (isOwn ? "rounded-tr-2xl" : "rounded-tl-2xl"),
                            msg.content.startsWith('[CALL_START]:') && "bg-emerald-500/20 border-emerald-500/30 text-emerald-400"
                          )}>
                            {msg.content.startsWith('[CALL_START]:') ? (
                              <div className="flex flex-col gap-3 p-1">
                                <div className="flex items-center gap-2 font-bold">
                                  <VideoIcon size={16} />
                                  Study Call Started
                                </div>
                                <Button size="sm" onClick={() => setInCall(true)} className="bg-emerald-500 hover:bg-emerald-600 border-none shadow-none">
                                  Join Call
                                </Button>
                              </div>
                            ) : (
                              msg.content
                            )}
                            {isGrouped && (
                              <span className={cn(
                                "absolute top-1/2 -translate-y-1/2 text-[9px] text-white/20 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap",
                                isOwn ? "-left-10" : "-right-10"
                              )}>
                                {format(new Date(msg.created_at), 'HH:mm')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleSendMessage} className="p-4 bg-white/5 border-t border-white/10 flex gap-3">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Message #${activeGroup.name}`}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                  />
                  <Button type="submit" disabled={loading || !input.trim()}>
                    <Send size={18} />
                  </Button>
                </form>
              </div>

              {showMembers && (
                <div className="w-64 border-l border-white/10 bg-white/5 overflow-y-auto animate-in slide-in-from-right duration-300">
                  <div className="p-4 border-b border-white/10">
                    <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest">Members — {members.length}</h3>
                  </div>
                  <div className="p-2 space-y-1">
                    {members.map(m => (
                      <div key={m.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-sm">
                          {m.avatar_type === 'male' ? '👨' : m.avatar_type === 'female' ? '👩' : '👤'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{m.username}</p>
                          {m.id === profile.id && <span className="text-[10px] text-[#04d9ff] font-bold">You</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-white/20 p-8 text-center">
            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-6">
              <UsersIcon size={48} />
            </div>
            <h2 className="text-2xl font-black text-white mb-2">No Group Selected</h2>
            <p className="text-white/40 max-w-xs mb-8">
              Join a study group using an ID or create your own to start focusing with friends.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => setIsCreating(true)} className="gap-2 px-8">
                <Plus size={18} /> Create New Group
              </Button>
            </div>
          </div>
        )}
      </Card>

      {inCall && activeGroup && (
        <StudyCall
          groupId={activeGroup.id}
          userId={profile.id}
          username={profile.username}
          onClose={() => setInCall(false)}
        />
      )}
    </div>
  );
};
