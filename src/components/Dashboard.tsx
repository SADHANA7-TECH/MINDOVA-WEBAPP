import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Trophy, 
  Flame, 
  MessageSquare, 
  Users, 
  Settings, 
  LogOut, 
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { Button, Card } from './UI';
import { Profile } from '../types';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { MOTIVATIONAL_QUOTES, ACCESSORIES } from '../constants';
import { Rewards, Avatar } from './Rewards';
import { AIAssistant } from './AIAssistant';
import { GroupChat } from './GroupChat';
import { StudyCalls } from './StudyCalls';
import { Scheduling } from './Scheduling';
import { Calendar } from 'lucide-react';

interface DashboardProps {
  profile: Profile;
  onRefresh: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ profile, onRefresh }) => {
  const [activeTab, setActiveTab] = useState('timer');
  const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
  const [totalTime, setTotalTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [customMins, setCustomMins] = useState('');
  const [showReward, setShowReward] = useState(false);
  const [rewardData, setRewardData] = useState({ points: 0, xp: 0, quote: '' });
  const [studySessions, setStudySessions] = useState<string[]>([]);

  const navItems = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'timer', icon: Clock, label: 'Focus Timer' },
    { id: 'rewards', icon: Trophy, label: 'Rewards' },
    { id: 'schedule', icon: Calendar, label: 'Schedule' },
    { id: 'streak', icon: Flame, label: 'Streak' },
    { id: 'ai', icon: Sparkles, label: 'AI Assistant' },
    { id: 'chat', icon: MessageSquare, label: 'Group Chat' },
    { id: 'calls', icon: Users, label: 'Study Calls' },
  ];

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  useEffect(() => {
    fetchStudySessions();
  }, [profile.id]);

  const fetchStudySessions = async () => {
    const { data, error } = await supabase
      .from('study_sessions')
      .select('created_at')
      .eq('user_id', profile.id)
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    if (data) {
      const dates = data.map(s => s.created_at.split('T')[0]);
      setStudySessions(dates);
    }
  };

  const handleTimerComplete = async () => {
    setIsActive(false);
    const duration = timerMode === 'work' ? Math.floor(totalTime / 60) : 0;
    
    // Calculate rewards
    const points = Math.floor(duration * 0.1) || 1;
    const xp = duration * 10 || 50;
    const quote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];

    setRewardData({ points, xp, quote });
    setShowReward(true);

    // Update Supabase
    const { error } = await supabase.rpc('increment_stats', {
      user_id: profile.id,
      xp_inc: xp,
      points_inc: points,
      client_date: new Date().toISOString().split('T')[0]
    });

    // Record session
    if (duration > 0) {
      await supabase.from('study_sessions').insert({
        user_id: profile.id,
        duration: duration,
        points: points,
        xp: xp
      });
      fetchStudySessions();
    }

    if (!error) onRefresh();
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e.detail?.tab) setActiveTab(e.detail.tab);
    };
    window.addEventListener('switchTab', handleSwitchTab);
    return () => window.removeEventListener('switchTab', handleSwitchTab);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'timer':
        return (
          <div className="flex flex-col items-center justify-center min-h-[80vh]">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="flex gap-4 mb-12 justify-center">
                <button 
                  onClick={() => { setTimerMode('work'); setTotalTime(25 * 60); setTimeLeft(25 * 60); setIsActive(false); }}
                  className={cn("px-6 py-2 rounded-full font-bold transition-all", timerMode === 'work' ? "bg-[#ff2edc] text-white" : "bg-white/5 text-white/40")}
                >
                  Focus
                </button>
                <button 
                  onClick={() => { setTimerMode('break'); setTotalTime(5 * 60); setTimeLeft(5 * 60); setIsActive(false); }}
                  className={cn("px-6 py-2 rounded-full font-bold transition-all", timerMode === 'break' ? "bg-[#04d9ff] text-white" : "bg-white/5 text-white/40")}
                >
                  Short Break
                </button>
              </div>

              <div className="relative w-80 h-80 mx-auto mb-12 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle
                    cx="160" cy="160" r="150"
                    fill="none" stroke="currentColor" strokeWidth="8"
                    className="text-white/5"
                  />
                  <motion.circle
                    cx="160" cy="160" r="150"
                    fill="none" stroke="currentColor" strokeWidth="8"
                    strokeDasharray="942"
                    animate={{ strokeDashoffset: 942 - (942 * timeLeft) / totalTime }}
                    className={timerMode === 'work' ? "text-[#ff2edc]" : "text-[#04d9ff]"}
                  />
                </svg>
                <div className="text-7xl font-black tracking-tighter font-mono">
                  {formatTime(timeLeft)}
                </div>
              </div>

              <div className="flex gap-6 justify-center">
                <Button 
                  size="lg" 
                  className="w-48"
                  onClick={() => setIsActive(!isActive)}
                >
                  {isActive ? <Pause /> : <Play />}
                  {isActive ? 'Pause' : 'Start Focus'}
                </Button>
                <Button 
                  variant="secondary" 
                  size="lg"
                  onClick={() => { setIsActive(false); setTimeLeft(totalTime); }}
                >
                  <RotateCcw />
                </Button>
              </div>
            </motion.div>

            <div className="grid grid-cols-5 gap-4 mt-24 w-full">
              {[15, 30, 60, 90].map((mins) => (
                <Card key={mins} className="text-center cursor-pointer hover:border-[#ff2edc]/50 transition-all" onClick={() => { setTotalTime(mins * 60); setTimeLeft(mins * 60); setTimerMode('work'); setIsActive(false); }}>
                  <p className="text-2xl font-black mb-1">{mins}</p>
                  <p className="text-xs text-white/40 uppercase tracking-widest">Minutes</p>
                </Card>
              ))}
              <Card className="p-2 flex flex-col justify-center">
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    value={customMins}
                    onChange={(e) => setCustomMins(e.target.value)}
                    placeholder="Custom"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-center text-sm focus:outline-none focus:border-[#ff2edc]"
                  />
                  <Button 
                    variant="primary" 
                    className="px-2 py-1 h-auto"
                    onClick={() => {
                      const mins = parseInt(customMins);
                      if (mins > 0) {
                        setTotalTime(mins * 60);
                        setTimeLeft(mins * 60);
                        setTimerMode('work');
                        setIsActive(false);
                        setCustomMins('');
                      }
                    }}
                  >
                    Set
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        );
      case 'profile':
        return (
          <div className="space-y-8">
            <div className="flex items-center gap-6 mb-12">
              <Avatar type={profile.avatar_type} accessories={profile.equipped_accessories || []} size="xl" />
              <div>
                <h1 className="text-4xl font-black mb-2">{profile.username}</h1>
                <div className="flex gap-2">
                  {profile.equipped_accessories?.map(accId => {
                    const acc = ACCESSORIES.find(a => a.id === accId);
                    return acc ? (
                      <span key={accId} className="bg-white/5 px-3 py-1 rounded-full text-xs border border-white/10 flex items-center gap-1.5">
                        {acc.icon} {acc.name}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            <h2 className="text-2xl font-black">Your Progress</h2>
            <div className="grid grid-cols-3 gap-6">
              <Card className="flex flex-col items-center p-8">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#ff2edc] to-[#8f11ee] flex items-center justify-center text-4xl mb-4">
                  ⭐
                </div>
                <p className="text-3xl font-black">{profile.xp}</p>
                <p className="text-white/40 uppercase text-xs tracking-widest">Total XP</p>
              </Card>
              <Card className="flex flex-col items-center p-8">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#04d9ff] to-[#c74097] flex items-center justify-center text-4xl mb-4">
                  💎
                </div>
                <p className="text-3xl font-black">{profile.points}</p>
                <p className="text-white/40 uppercase text-xs tracking-widest">Points Balance</p>
              </Card>
              <Card className="flex flex-col items-center p-8">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#ffe347] to-[#ff9933] flex items-center justify-center text-4xl mb-4">
                  🔥
                </div>
                <p className="text-3xl font-black">{profile.streak}</p>
                <p className="text-white/40 uppercase text-xs tracking-widest">Day Streak</p>
              </Card>
            </div>
          </div>
        );
      case 'rewards':
        return <Rewards profile={profile} onRefresh={onRefresh} />;
      case 'schedule':
        return <Scheduling profile={profile} />;
      case 'streak':
        return (
          <div className="space-y-8">
            <div className="text-center py-12">
              <motion.div 
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative inline-block"
              >
                <div className="text-[120px] leading-none font-black text-transparent bg-clip-text bg-gradient-to-b from-[#ffe347] to-[#ff9933] drop-shadow-[0_0_30px_rgba(255,153,51,0.3)]">
                  {profile.streak}
                </div>
                <Flame size={48} className="absolute -top-4 -right-4 text-[#ff9933] animate-pulse" />
              </motion.div>
              <h2 className="text-3xl font-black mt-4">Day Streak!</h2>
              <p className="text-white/40 mt-2">Keep focusing every day to grow your streak.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Calendar className="text-[#04d9ff]" /> Activity History
                </h3>
                <div className="flex justify-between items-end h-32 gap-2">
                  {[...Array(7)].map((_, i) => {
                    const date = new Date();
                    date.setDate(date.getDate() - (6 - i));
                    const dateStr = date.toISOString().split('T')[0];
                    const isToday = i === 6;
                    const hasStudied = studySessions.includes(dateStr);
                    
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <div 
                          className={cn(
                            "w-full rounded-t-lg transition-all duration-500",
                            hasStudied ? "bg-gradient-to-t from-[#ff2edc] to-[#04d9ff] h-full" : "bg-white/5 h-4"
                          )}
                        />
                        <span className={cn("text-[10px] font-bold uppercase", isToday ? "text-[#04d9ff]" : "text-white/20")}>
                          {date.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="p-6 flex flex-col justify-center text-center">
                <div className="mb-4">
                  <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-1">Last Session</p>
                  <p className="text-2xl font-black">
                    {profile.last_study_date ? new Date(profile.last_study_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Never'}
                  </p>
                </div>
                <div className="h-px bg-white/10 w-full my-6" />
                <div>
                  <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-1">Status</p>
                  <p className={cn("text-xl font-bold", profile.last_study_date === new Date().toISOString().split('T')[0] ? "text-emerald-400" : "text-amber-400")}>
                    {profile.last_study_date === new Date().toISOString().split('T')[0] ? '✓ Streak Maintained' : '⚠ Study Today to Keep Streak'}
                  </p>
                </div>
              </Card>
            </div>
          </div>
        );
      case 'ai':
        return <AIAssistant profile={profile} />;
      case 'chat':
        return <GroupChat profile={profile} />;
      case 'calls':
        return <StudyCalls profile={profile} />;
      default:
        return <div>Coming Soon</div>;
    }
  };

  return (
    <div className="flex h-screen bg-[#0f1026] text-white overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1a1b3b] border-r border-white/10 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#ff2edc] to-[#04d9ff] rounded-xl flex items-center justify-center">
            <span className="font-bold italic">M</span>
          </div>
          <span className="text-xl font-black tracking-tighter">MINDOVA</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                activeTab === item.id 
                  ? "bg-gradient-to-r from-[#ff2edc]/20 to-[#8f11ee]/20 text-white border border-[#ff2edc]/30" 
                  : "text-white/50 hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon size={20} className={activeTab === item.id ? "text-[#ff2edc]" : ""} />
              <span className="font-medium">{item.label}</span>
              {item.id === 'streak' && profile.streak > 0 && (
                <span className="ml-auto bg-[#ff9933] text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {profile.streak}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 mb-4">
            <Avatar type={profile.avatar_type} accessories={profile.equipped_accessories || []} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{profile.username}</p>
              <p className="text-xs text-white/40">Level {Math.floor(profile.xp / 1000) + 1}</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start" onClick={() => supabase.auth.signOut()}>
            <LogOut size={18} />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 relative">
        <div className="max-w-5xl mx-auto">
          {renderContent()}
        </div>
      </main>

      {/* Reward Popup */}
      <AnimatePresence>
        {showReward && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-md w-full"
            >
              <Card className="p-8 text-center border-2 border-[#ff2edc]">
                <div className="w-20 h-20 bg-[#ff2edc] rounded-full mx-auto mb-6 flex items-center justify-center">
                  <CheckCircle2 size={40} />
                </div>
                <h2 className="text-3xl font-black mb-2">Session Complete!</h2>
                <p className="text-white/60 italic mb-8">"{rewardData.quote}"</p>
                
                <div className="flex gap-4 mb-8">
                  <div className="flex-1 p-4 bg-white/5 rounded-2xl">
                    <p className="text-2xl font-black text-[#ff2edc]">+{rewardData.xp}</p>
                    <p className="text-[10px] uppercase tracking-widest text-white/40">XP Earned</p>
                  </div>
                  <div className="flex-1 p-4 bg-white/5 rounded-2xl">
                    <p className="text-2xl font-black text-[#04d9ff]">+{rewardData.points}</p>
                    <p className="text-[10px] uppercase tracking-widest text-white/40">Points</p>
                  </div>
                </div>

                <Button className="w-full" onClick={() => setShowReward(false)}>
                  Claim Rewards
                </Button>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
