import { useEffect } from 'react';
import { siteConfig } from '../config/site';

export type AdSlotVariant = 'banner' | 'in-article' | 'sidebar' | 'footer';

interface AdSlotProps {
  id: string;
  variant: AdSlotVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<AdSlotVariant, string> = {
  banner: 'min-h-[96px] sm:min-h-[112px] w-full',
  'in-article': 'min-h-[112px] w-full my-8',
  sidebar: 'min-h-[250px] w-full',
  footer: 'min-h-[84px] w-full',
};

const VARIANT_FORMAT: Record<AdSlotVariant, string> = {
  banner: 'horizontal',
  'in-article': 'fluid',
  sidebar: 'rectangle',
  footer: 'horizontal',
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({ id, variant, className = '' }: AdSlotProps) {
  const shouldRenderAd = siteConfig.adsEnabled;
  const shouldRenderPlaceholder = !siteConfig.adsEnabled && siteConfig.showAdPlaceholders;

  useEffect(() => {
    if (!shouldRenderAd) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense script not loaded yet
    }
  }, [shouldRenderAd, id]);

  if (!shouldRenderAd && !shouldRenderPlaceholder) {
    return null;
  }

  const sizeClass = VARIANT_CLASSES[variant];

  if (shouldRenderAd) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-[#242933] bg-[#161A20]/60 overflow-hidden ${sizeClass} ${className}`}
        data-ad-slot-id={id}
      >
        <ins
          className="adsbygoogle block w-full"
          style={{ minHeight: variant === 'sidebar' ? '250px' : '90px' }}
          data-ad-client={siteConfig.adsenseClientId}
          data-ad-slot={id}
          data-ad-format={VARIANT_FORMAT[variant]}
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  return (
    <aside
      aria-label="Рекламний блок"
      data-ad-slot-id={id}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#2A313D] bg-[#161A20]/70 px-4 py-4 text-center ${sizeClass} ${className}`}
    >
      <span className="text-xs font-medium tracking-wide text-[#9CA3AF]">
        Рекламний блок (AdSlot)
      </span>
      <span className="text-[11px] text-[#6B7280] tabular-nums">
        {id} · {variant}
      </span>
    </aside>
  );
}
