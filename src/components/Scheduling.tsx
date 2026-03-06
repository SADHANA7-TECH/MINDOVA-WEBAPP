import React, { useState, useEffect } from 'react';
import { Card, Button } from './UI';
import { supabase } from '../lib/supabase';
import { Profile, ScheduledSession, ChatGroup } from '../types';
import { Calendar, Clock, Users, Plus, Video, Trash2 } from 'lucide-react';
import { format, isAfter } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export const Scheduling = ({ profile }: { profile: Profile }) => {
  const [sessions, setSessions] = useState<ScheduledSession[]>([]);
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [groupId, setGroupId] = useState<string>('');

  useEffect(() => {
    fetchSessions();
    fetchGroups();
  }, []);

  const fetchSessions = async () => {
    const { data } = await supabase
      .from('scheduled_sessions')
      .select('*')
      .order('scheduled_at', { ascending: true });
    if (data) setSessions(data);
  };

  const fetchGroups = async () => {
    const { data } = await supabase.from('chat_groups').select('*');
    if (data) setGroups(data);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const scheduledAt = new Date(`${date}T${time}`).toISOString();

    const { data, error } = await supabase.from('scheduled_sessions').insert({
      title,
      description,
      scheduled_at: scheduledAt,
      duration,
      group_id: groupId || null,
      created_by: profile.id
    }).select().single();

    if (!error && data) {
      // If linked to a group, send a notification message
      if (groupId) {
        await supabase.from('messages').insert({
          group_id: groupId,
          user_id: profile.id,
          content: `📅 New study session scheduled: **${title}** on ${format(new Date(scheduledAt), 'PPP')} at ${format(new Date(scheduledAt), 'p')}.`
        });
      }

      setSessions(prev => [...prev, data].sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()));
      setShowModal(false);
      resetForm();
    }
    setLoading(false);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDate('');
    setTime('');
    setDuration(60);
    setGroupId('');
  };

  const deleteSession = async (id: string) => {
    const { error } = await supabase.from('scheduled_sessions').delete().eq('id', id);
    if (!error) setSessions(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black mb-2">Study Schedule</h1>
          <p className="text-white/40">Plan your deep work sessions and invite others</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={20} /> Schedule Session
        </Button>
      </div>

      <div className="grid gap-6">
        {sessions.length > 0 ? (
          sessions.map((session) => {
            const isUpcoming = isAfter(new Date(session.scheduled_at), new Date());
            return (
              <motion.div key={session.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className={cn("flex flex-col md:flex-row gap-6 items-start md:items-center", !isUpcoming && "opacity-50")}>
                  <div className="bg-white/5 p-4 rounded-2xl text-center min-w-[100px]">
                    <p className="text-xs uppercase tracking-widest text-white/40 font-bold mb-1">
                      {format(new Date(session.scheduled_at), 'MMM')}
                    </p>
                    <p className="text-3xl font-black">
                      {format(new Date(session.scheduled_at), 'dd')}
                    </p>
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-xl font-bold">{session.title}</h3>
                      {!isUpcoming && <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full uppercase">Past</span>}
                    </div>
                    <p className="text-white/60 text-sm mb-4">{session.description}</p>
                    
                    <div className="flex flex-wrap gap-4 text-xs text-white/40">
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} className="text-[#04d9ff]" />
                        {format(new Date(session.scheduled_at), 'p')} ({session.duration}m)
                      </div>
                      {session.group_id && (
                        <div className="flex items-center gap-1.5">
                          <Users size={14} className="text-[#ff2edc]" />
                          {groups.find(g => g.id === session.group_id)?.name || 'Group'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 w-full md:w-auto">
                    {isUpcoming && (
                      <Button variant="secondary" className="flex-1 md:flex-none">
                        <Video size={16} /> Join Now
                      </Button>
                    )}
                    {session.created_by === profile.id && (
                      <Button variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={() => deleteSession(session.id)}>
                        <Trash2 size={16} />
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })
        ) : (
          <div className="text-center py-20 text-white/20">
            <Calendar size={64} className="mx-auto mb-4" />
            <p className="text-xl font-bold">No sessions scheduled yet</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="max-w-lg w-full">
              <Card className="p-8">
                <h2 className="text-2xl font-black mb-6">Schedule Study Session</h2>
                <form onSubmit={handleCreateSession} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Title</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                      placeholder="Deep Work Session"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff] h-24 resize-none"
                      placeholder="What are we studying?"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Date</label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Time</label>
                      <input
                        type="time"
                        required
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Duration (min)</label>
                      <select
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                      >
                        <option value={15}>15 mins</option>
                        <option value={30}>30 mins</option>
                        <option value={60}>60 mins</option>
                        <option value={90}>90 mins</option>
                        <option value={120}>120 mins</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1.5">Invite Group</label>
                      <select
                        value={groupId}
                        onChange={(e) => setGroupId(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                      >
                        <option value="">No Group (Private)</option>
                        {groups.map(g => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-4 pt-4">
                    <Button type="button" variant="ghost" className="flex-1" onClick={() => setShowModal(false)}>Cancel</Button>
                    <Button type="submit" className="flex-1" disabled={loading}>
                      {loading ? 'Scheduling...' : 'Confirm Session'}
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
