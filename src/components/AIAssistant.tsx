import React, { useState, useRef, useEffect } from 'react';
import { Card, Button } from './UI';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { getAIProductivityAdvice } from '../services/aiService';
import { Profile } from '../types';
import ReactMarkdown from 'react-markdown';

export const AIAssistant = ({ profile }: { profile: Profile }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([
    { role: 'ai', content: `Hello ${profile.username}! I'm Mindova, your productivity coach. How can I help you focus today?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    const context = `User XP: ${profile.xp}, Points: ${profile.points}, Streak: ${profile.streak}.`;
    const response = await getAIProductivityAdvice(userMsg, context);

    setMessages(prev => [...prev, { role: 'ai', content: response }]);
    setLoading(false);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-[#ff2edc] to-[#8f11ee] rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(255,46,220,0.3)]">
          <Sparkles size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-black">Mindova AI</h1>
          <p className="text-white/40 text-sm">Your personal productivity coach</p>
        </div>
      </div>

      <Card className="flex-1 flex flex-col p-0 overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                msg.role === 'ai' ? "bg-gradient-to-br from-[#ff2edc] to-[#8f11ee]" : "bg-white/10"
              )}>
                {msg.role === 'ai' ? <Bot size={20} /> : <User size={20} />}
              </div>
              <div className={cn(
                "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                msg.role === 'ai' ? "bg-white/5 border border-white/10" : "bg-[#ff2edc] text-white"
              )}>
                <div className="markdown-body">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff2edc] to-[#8f11ee] flex items-center justify-center animate-pulse">
                <Bot size={20} />
              </div>
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 bg-white/5 border-t border-white/10 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about productivity..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-[#ff2edc]"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send size={18} />
          </Button>
        </form>
      </Card>
    </div>
  );
};

import { cn } from '../lib/utils';
