import React from 'react';
import { motion } from 'motion/react';
import { Button } from './UI';

export const Welcome = ({ onStart }: { onStart: () => void }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f1026] text-white p-4">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center"
    >
      <div className="w-32 h-32 bg-gradient-to-br from-[#ff2edc] to-[#04d9ff] rounded-3xl mx-auto mb-8 flex items-center justify-center shadow-[0_0_30px_rgba(4,217,255,0.3)]">
        <span className="text-5xl font-black italic">M</span>
      </div>
      <h1 className="text-6xl font-black tracking-tighter mb-2 neon-text-purple">MINDOVA</h1>
      <p className="text-xl text-white/60 mb-12 tracking-widest uppercase">Focus, Achieve, Grow</p>
      <Button size="lg" onClick={onStart} className="px-12">
        START JOURNEY
      </Button>
    </motion.div>
    <footer className="absolute bottom-8 text-white/30 text-sm tracking-widest uppercase">
      Built by First Commit
    </footer>
  </div>
);

export const Terms = ({ onAccept, onDecline }: { onAccept: () => void; onDecline: () => void }) => (
  <div className="min-h-screen flex items-center justify-center p-4 bg-[#0f1026]">
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl w-full bg-[#1a1b3b] p-8 rounded-3xl border border-white/10">
      <h2 className="text-3xl font-bold mb-6 neon-text-cyan">Terms & Conditions</h2>
      <div className="h-64 overflow-y-auto mb-8 pr-4 text-white/70 space-y-4 text-sm">
        <p>Welcome to Mindova. By using our application, you agree to the following terms:</p>
        <p>1. Mindova is a productivity tool designed to help you focus. We gamify your study sessions with XP and points.</p>
        <p>2. Your data is stored securely using Supabase. We do not sell your personal information.</p>
        <p>3. Group calls and chats are provided for collaborative study. Please maintain a respectful environment.</p>
        <p>4. We use AI to provide productivity insights based on your study patterns.</p>
        <p>5. You must be at least 13 years old to use this service.</p>
      </div>
      <div className="flex gap-4">
        <Button variant="secondary" className="flex-1" onClick={onDecline}>Decline</Button>
        <Button className="flex-1" onClick={onAccept}>Accept & Continue</Button>
      </div>
    </motion.div>
  </div>
);

export const About = ({ onSignUp, onLogIn }: { onSignUp: () => void; onLogIn: () => void }) => (
  <div className="min-h-screen bg-[#0f1026] text-white p-8">
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-16">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#ff2edc] to-[#04d9ff] rounded-xl flex items-center justify-center">
            <span className="font-bold italic">M</span>
          </div>
          <span className="text-2xl font-black tracking-tighter">MINDOVA</span>
        </div>
        <div className="flex gap-4">
          <Button variant="ghost" onClick={onLogIn}>Log In</Button>
          <Button onClick={onSignUp}>Sign Up</Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-12 items-center mb-24">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-5xl font-black mb-6 leading-tight">Elevate Your <span className="text-[#04d9ff]">Focus</span></h1>
          <p className="text-xl text-white/60 mb-8">Mindova transforms your study sessions into an epic journey of growth. Track streaks, earn rewards, and study with friends.</p>
          <div className="flex gap-4">
            <Button size="lg" onClick={onSignUp}>Get Started Free</Button>
          </div>
        </motion.div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { title: 'Focus Timers', desc: 'Custom Pomodoro sessions', icon: '⏱️' },
            { title: 'XP System', desc: 'Level up your productivity', icon: '⭐' },
            { title: 'Group Calls', desc: 'Study together in real-time', icon: '👥' },
            { title: 'AI Assistant', desc: 'Personalized study insights', icon: '🤖' },
          ].map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-6 bg-white/5 rounded-2xl border border-white/10"
            >
              <div className="text-3xl mb-3">{feat.icon}</div>
              <h3 className="font-bold mb-1">{feat.title}</h3>
              <p className="text-sm text-white/40">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
