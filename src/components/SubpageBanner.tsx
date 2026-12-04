import type { ReactNode } from 'react';

interface SubpageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function SubpageBanner({ eyebrow, title, subtitle, action }: SubpageBannerProps) {
  return (
    <section className="summit-hero-grid text-white border-b border-white/10 no-print">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="font-sans text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#FDE449]">{eyebrow}</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-white leading-[1.08]">
            {title}
          </h1>
          <p className="text-base sm:text-lg text-[#E6E3F5] leading-relaxed">{subtitle}</p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  );
}
