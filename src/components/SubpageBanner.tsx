import type { ReactNode } from 'react';

interface SubpageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function SubpageBanner({ eyebrow, title, subtitle, action }: SubpageBannerProps) {
  return (
    <section className="summit-hero-grid text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-16 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold tracking-wide text-[#E6BC63]">{eyebrow}</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.08]">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{subtitle}</p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  );
}
