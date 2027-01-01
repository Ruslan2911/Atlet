import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';

const STORAGE_KEY = 'atlet_cookie_consent_v1';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!siteConfig.cookieBannerEnabled) return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleAccept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'accepted');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Повідомлення про файли cookie"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-xl border border-[#2A313D] bg-[#161A20]/95 px-4 py-3 shadow-2xl backdrop-blur-md"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#D1D5DB]">
          Ми використовуємо технічні файли cookie та локальне сховище браузера для коректної роботи сайту та збереження ваших налаштувань.
        </p>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/privacy"
            className="rounded-lg border border-[#2A313D] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#3A4354] hover:text-white whitespace-nowrap shrink-0"
          >
            Детальніше
          </Link>
          <button
            type="button"
            onClick={handleAccept}
            className="rounded-lg bg-[#FF5A1F] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Прийняти
          </button>
        </div>
      </div>
    </div>
  );
}
