import React, { useState } from 'react';
import { Welcome, Terms, About } from './components/Onboarding';
import { Auth, ProfileSetup } from './components/Auth';
import { useAuth } from './hooks/useAuth';
import { Dashboard } from './components/Dashboard';

type AppState = 'welcome' | 'terms' | 'about' | 'auth' | 'profile_setup' | 'dashboard';

export default function App() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [step, setStep] = useState<AppState>('welcome');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f1026] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#04d9ff] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // If user is logged in but has no profile, force profile setup
  if (user && !profile && step !== 'profile_setup') {
    return <ProfileSetup onComplete={() => refreshProfile()} />;
  }

  // If user is logged in and has profile, show dashboard
  if (user && profile) {
    return <Dashboard profile={profile} onRefresh={refreshProfile} />;
  }

  // Onboarding flow
  switch (step) {
    case 'welcome':
      return <Welcome onStart={() => setStep('terms')} />;
    case 'terms':
      return <Terms onAccept={() => setStep('about')} onDecline={() => setStep('welcome')} />;
    case 'about':
      return (
        <About 
          onSignUp={() => { setAuthMode('signup'); setStep('auth'); }} 
          onLogIn={() => { setAuthMode('login'); setStep('auth'); }} 
        />
      );
    case 'auth':
      return (
        <Auth 
          mode={authMode} 
          onToggle={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} 
        />
      );
    default:
      return <Welcome onStart={() => setStep('terms')} />;
  }
}
