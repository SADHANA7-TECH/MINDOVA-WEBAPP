import React from 'react';
import { cn } from '../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, ...props }, ref) => {
    const variants = {
      primary: 'bg-gradient-to-r from-[#ff2edc] to-[#8f11ee] text-white hover:brightness-110 shadow-[0_0_15px_rgba(255,46,220,0.3)]',
      secondary: 'border-2 border-[#04d9ff] text-[#04d9ff] hover:bg-[#04d9ff]/10 neon-border',
      ghost: 'text-white/70 hover:text-white hover:bg-white/10',
      danger: 'bg-gradient-to-r from-[#ff2920] to-[#ff9933] text-white',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-6 py-2.5',
      lg: 'px-8 py-4 text-lg font-bold',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

export const Card = ({ children, className, gradient = false, onClick }: { children: React.ReactNode; className?: string; gradient?: boolean; onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className={cn(
      'rounded-3xl p-6 relative overflow-hidden',
      gradient ? 'bg-gradient-to-br from-white/10 to-white/5' : 'bg-[#1a1b3b]',
      'border border-white/10 shadow-xl',
      onClick && 'cursor-pointer hover:border-white/20 transition-all active:scale-[0.98]',
      className
    )}
  >
    {children}
  </div>
);
