import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Button, Card } from './UI';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export const Auth = ({ mode, onToggle }: { mode: 'login' | 'signup', onToggle: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    
    setLoading(true);
    setError(null);

    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_KEY) {
      setError("Supabase credentials are missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in the Secrets panel.");
      setLoading(false);
      return;
    }

    try {
      const { error } = mode === 'signup' 
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setError(error.message);
      } else if (mode === 'signup') {
        setError("Check your email for a confirmation link!");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      console.error("Auth error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0f1026]">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="p-8">
          <h2 className="text-3xl font-bold mb-2 text-center">{mode === 'signup' ? 'Create Account' : 'Welcome Back'}</h2>
          <p className="text-white/50 text-center mb-8">{mode === 'signup' ? 'Start your productivity journey' : 'Continue your focus streak'}</p>
          
          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff] transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff] transition-colors"
                placeholder="••••••••"
              />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Processing...' : mode === 'signup' ? 'Sign Up' : 'Log In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button onClick={onToggle} className="text-sm text-[#04d9ff] hover:underline">
              {mode === 'signup' ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
            </button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

import { Avatar } from './Rewards';
import { ACCESSORIES } from '../constants';

export const ProfileSetup = ({ onComplete }: { onComplete: () => void }) => {
  const [username, setUsername] = useState('');
  const [avatarType, setAvatarType] = useState<'neutral' | 'male' | 'female'>('neutral');
  const [xp, setXp] = useState(500); // Starter XP bonus
  const [equippedAccessories, setEquippedAccessories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAccessory = (id: string, xpRequired: number) => {
    if (equippedAccessories.includes(id)) {
      setEquippedAccessories(prev => prev.filter(a => a !== id));
    } else {
      if (xp >= xpRequired) {
        setEquippedAccessories(prev => [...prev, id]);
      } else {
        alert(`Requires ${xpRequired} XP! Focus more to earn XP.`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    
    setLoading(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("User not found. Please log in again.");
        setLoading(false);
        return;
      }

      const { error: insertError } = await supabase.from('profiles').insert({
        id: user.id,
        username: username.trim(),
        avatar_type: avatarType,
        xp: xp, // Starting with bonus XP
        points: 0,
        streak: 0,
        equipped_accessories: equippedAccessories
      });

      if (insertError) {
        if (insertError.code === '23505') {
          setError("This username is already taken. Please choose another one.");
        } else {
          setError(insertError.message);
        }
      } else {
        // Also add to user_inventory for the equipped items
        if (equippedAccessories.length > 0) {
          const inventoryItems = equippedAccessories.map(accId => ({
            user_id: user.id,
            accessory_id: accId
          }));
          await supabase.from('user_inventory').insert(inventoryItems);
        }
        onComplete();
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      console.error("Profile setup error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0f1026]">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl">
        <Card className="p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="relative">
              <Avatar type={avatarType} accessories={equippedAccessories} size="xl" />
              <div className="absolute -bottom-2 -right-2 bg-[#ffe347] text-black text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                ⭐ {xp} XP
              </div>
            </div>
            <h2 className="text-3xl font-bold mt-6">Customize Your Avatar</h2>
            <p className="text-white/40 text-sm mt-1">You have 500 starter XP to unlock items!</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-white/60 mb-2">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#04d9ff]"
                    placeholder="Choose a cool username"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white/60 mb-4">Select Style</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['neutral', 'male', 'female'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setAvatarType(type)}
                        className={cn(
                          "p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1",
                          avatarType === type ? "border-[#04d9ff] bg-[#04d9ff]/10" : "border-white/10 bg-white/5 hover:border-white/20"
                        )}
                      >
                        <span className="text-3xl">
                          {type === 'neutral' ? '👤' : type === 'male' ? '👨' : '👩'}
                        </span>
                        <span className="text-[10px] uppercase tracking-widest font-bold">{type}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/60 mb-4">Unlock with XP</label>
                <div className="grid grid-cols-2 gap-3">
                  {ACCESSORIES.map((acc) => {
                    const isEquipped = equippedAccessories.includes(acc.id);
                    const canUnlock = xp >= acc.xpRequired;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => toggleAccessory(acc.id, acc.xpRequired)}
                        className={cn(
                          "p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1 relative",
                          isEquipped ? "border-[#ff2edc] bg-[#ff2edc]/10" : "border-white/10 bg-white/5 hover:border-white/20",
                          !isEquipped && !canUnlock && "opacity-50 cursor-not-allowed"
                        )}
                      >
                        <span className="text-2xl">{acc.icon}</span>
                        <span className="text-[10px] font-bold truncate w-full text-center">{acc.name}</span>
                        <span className={cn(
                          "text-[9px] font-bold px-1.5 py-0.5 rounded-full",
                          isEquipped ? "bg-[#ff2edc] text-white" : "bg-white/10 text-white/60"
                        )}>
                          {isEquipped ? 'Equipped' : `${acc.xpRequired} XP`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <Button type="submit" className="w-full h-14 text-lg" disabled={loading || !username.trim()}>
              {loading ? 'Creating Profile...' : 'Complete Setup'}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};
