import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { PartnerConfig } from '../types/content';

interface PartnerBlockProps {
  partner: PartnerConfig;
}

export function PartnerBlock({ partner }: PartnerBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!partner.promoCode) return;
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(partner.promoCode);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = partner.promoCode;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <aside className="my-8 rounded-xl border border-[#2A313D] bg-[#161A20] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#242933]">
        <span className="text-xs font-semibold tracking-wide text-[#FF7038]">
          {partner.label || 'Партнерський матеріал'}
        </span>
        <span className="text-xs text-[#9CA3AF]">Реклама</span>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5 max-w-xl">
          <h3 className="font-display text-lg font-bold text-[#F3F4F6]">
            {partner.partnerName}
          </h3>
          <p className="text-sm leading-relaxed text-[#9CA3AF]">
            {partner.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {partner.promoCode && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Скопіювати промокод ${partner.promoCode}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2F3643] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Скопійовано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  <span>Промокод: {partner.promoCode}</span>
                </>
              )}
            </button>
          )}

          <a
            href={partner.url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0"
          >
            <span>Перейти на сайт</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </aside>
  );
}
