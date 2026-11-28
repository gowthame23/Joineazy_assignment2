import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { WakeupBanner } from './ui';

export function AuthLayout({ children }) {
  const features = [
    'Track every submission across all courses in one clean dashboard',
    'Group leader acknowledgment ensures team alignment and accountability',
    'Real-time student progress analytics and CSV exports for professors',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text">
      <WakeupBanner />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left hero half: visible on lg+, slim header on mobile */}
        <div
          className="lg:w-1/2 bg-ink text-white p-6 sm:p-10 lg:p-16 flex flex-col justify-between relative overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 30% 20%, rgba(79, 70, 229, 0.35), transparent 60%), #0F172A',
          }}
        >
          {/* Logo */}
          <div className="flex items-center gap-2.5 z-10">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center font-display font-extrabold text-white text-lg shadow-md shadow-primary/40">
              J
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-white">
              Joineazy
            </span>
          </div>

          {/* Value proposition: visible on lg+ */}
          <div className="hidden lg:block z-10 my-auto py-12 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-primary-tint mb-6 backdrop-blur-xs border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Next-Gen Academic Collaboration</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-white leading-tight tracking-tight mb-6">
              Assignments, groups and progress, all in one place.
            </h1>

            <ul className="space-y-4 text-slate-300 text-sm sm:text-base">
              {features.map((feat, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-500/30">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Footer note on lg */}
          <div className="hidden lg:block z-10 text-xs text-slate-500">
            © 2026 Joineazy LMS Inc. Secure, compliant & accessible academic platform.
          </div>
        </div>

        {/* Right form half */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 bg-canvas">
          <div className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-card p-6 sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
