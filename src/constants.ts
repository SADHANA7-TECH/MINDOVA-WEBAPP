import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const GRADIENTS = {
  purpleBlue: 'bg-gradient-to-br from-[#ff2edc] via-[#8f11ee] to-[#001a45]',
  cyanPink: 'bg-gradient-to-br from-[#04d9ff] via-[#c74097] to-[#e20075]',
  greenTeal: 'bg-gradient-to-br from-[#12c55d] via-[#079ba5] to-[#1200cc]',
  yellowOrange: 'bg-gradient-to-br from-[#ffe347] via-[#ff9933] to-[#ff2920]',
  dark: 'bg-[#0f1026]',
};

export const ACCESSORIES: { id: string; name: string; xpRequired: number; icon: string }[] = [
  { id: 'glasses', name: 'Smart Glasses', xpRequired: 500, icon: '👓' },
  { id: 'headphones', name: 'Pro Headphones', xpRequired: 1500, icon: '🎧' },
  { id: 'crown', name: 'Focus Crown', xpRequired: 5000, icon: '👑' },
  { id: 'hoodie', name: 'Deep Work Hoodie', xpRequired: 2500, icon: '🧥' },
];

export const MOTIVATIONAL_QUOTES = [
  "The secret of getting ahead is getting started.",
  "Your limitation—it's only your imagination.",
  "Push yourself, because no one else is going to do it for you.",
  "Great things never come from comfort zones.",
  "Dream it. Wish it. Do it.",
  "Success doesn’t just find you. You have to go out and get it.",
  "The harder you work for something, the greater you’ll feel when you achieve it.",
  "Don’t stop when you’re tired. Stop when you’re done.",
];
