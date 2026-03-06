import React, { useState, useEffect } from 'react';
import { Card, Button } from './UI';
import { ACCESSORIES } from '../constants';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';
import { motion } from 'motion/react';
import { ShoppingBag, Check, Shirt } from 'lucide-react';

export const Avatar = ({ type, accessories, size = 'md' }: { type: 'neutral' | 'male' | 'female'; accessories: string[]; size?: 'sm' | 'md' | 'lg' | 'xl' }) => {
  const sizeClasses = {
    sm: 'w-10 h-10 text-xl',
    md: 'w-16 h-16 text-3xl',
    lg: 'w-24 h-24 text-5xl',
    xl: 'w-32 h-32 text-7xl',
  };

  const baseEmoji = type === 'male' ? '👨' : type === 'female' ? '👩' : '👤';

  return (
    <div className={cn("relative rounded-full bg-gradient-to-br from-[#04d9ff] to-[#ff2edc] flex items-center justify-center shadow-lg", sizeClasses[size])}>
      <span>{baseEmoji}</span>
      <div className="absolute -top-1 -right-1 flex flex-wrap gap-0.5 justify-end max-w-[40px]">
        {accessories.map(accId => {
          const acc = ACCESSORIES.find(a => a.id === accId);
          return acc ? (
            <span key={accId} className="text-sm drop-shadow-md" title={acc.name}>
              {acc.icon}
            </span>
          ) : null;
        })}
      </div>
    </div>
  );
};

export const Rewards = ({ profile, onRefresh }: { profile: Profile; onRefresh: () => void }) => {
  const [inventory, setInventory] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    const { data } = await supabase
      .from('user_inventory')
      .select('accessory_id')
      .eq('user_id', profile.id);
    
    if (data) setInventory(data.map(i => i.accessory_id));
    setLoading(false);
  };

  const toggleEquip = async (accessoryId: string, isEquipped: boolean) => {
    const newEquipped = isEquipped 
      ? (profile.equipped_accessories || []).filter(id => id !== accessoryId)
      : [...(profile.equipped_accessories || []), accessoryId];

    const { error } = await supabase
      .from('profiles')
      .update({ equipped_accessories: newEquipped })
      .eq('id', profile.id);

    if (!error) onRefresh();
  };

  const buyAccessory = async (accessoryId: string, xpRequired: number) => {
    if (profile.xp < xpRequired) return;

    const { error: invError } = await supabase
      .from('user_inventory')
      .insert({ user_id: profile.id, accessory_id: accessoryId });

    if (!invError) {
      onRefresh();
      fetchInventory();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black mb-2">Rewards Shop</h1>
          <p className="text-white/40">Unlock exclusive accessories with your total XP</p>
        </div>
        <div className="bg-white/5 px-6 py-3 rounded-2xl border border-white/10 flex items-center gap-3">
          <span className="text-2xl">⭐</span>
          <div>
            <p className="text-xs text-white/40 uppercase tracking-widest font-bold">Total XP</p>
            <p className="text-xl font-black">{profile.xp}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {ACCESSORIES.map((item) => {
          const isOwned = inventory.includes(item.id);
          const isEquipped = profile.equipped_accessories?.includes(item.id);
          const canUnlock = profile.xp >= item.xpRequired;

          return (
            <motion.div key={item.id} whileHover={{ y: -5 }}>
              <Card className={cn("h-full flex flex-col items-center p-6 text-center", isOwned && "border-[#04d9ff]/30 bg-[#04d9ff]/5")}>
                <div className="text-6xl mb-6 bg-white/5 w-24 h-24 rounded-full flex items-center justify-center relative">
                  {item.icon}
                  {isEquipped && (
                    <div className="absolute -top-2 -right-2 bg-[#04d9ff] text-black p-1 rounded-full">
                      <Check size={12} />
                    </div>
                  )}
                </div>
                <h3 className="text-xl font-bold mb-1">{item.name}</h3>
                <p className="text-sm text-white/40 mb-6">{item.xpRequired} XP Required</p>
                
                <div className="flex flex-col gap-2 w-full">
                  {!isOwned ? (
                    <Button 
                      variant="primary"
                      className="w-full"
                      disabled={!canUnlock}
                      onClick={() => buyAccessory(item.id, item.xpRequired)}
                    >
                      <ShoppingBag size={18} /> {canUnlock ? 'Unlock Now' : 'Locked'}
                    </Button>
                  ) : (
                    <Button 
                      variant={isEquipped ? 'secondary' : 'ghost'}
                      className="w-full"
                      onClick={() => toggleEquip(item.id, isEquipped)}
                    >
                      {isEquipped ? 'Unequip' : 'Equip'}
                    </Button>
                  )}
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

import { cn } from '../lib/utils';
