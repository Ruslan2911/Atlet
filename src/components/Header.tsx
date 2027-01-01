import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import { blogPosts, knowledgeArticles, programs } from '../data/contentLoader';
import { resolveAssetUrl } from '../utils/assets';
import { searchContent } from '../utils/search';

const LOGO_SRC = '/assets/aistudio/_______________906d3b6f.png';
const WORDMARK_SRC = '/assets/aistudio/_________________d0470d42.jpeg';

export function BrandMark({ className = 'h-9 w-9 sm:h-10 sm:w-10' }: { className?: string }) {
  return (
    <img
      src={resolveAssetUrl(LOGO_SRC)}
      alt=""
      aria-hidden="true"
      className={`${className} object-contain shrink-0 select-none`}
      decoding="async"
    />
  );
}

export function BrandWordmark({
  className = 'h-7 w-[124px] sm:h-8 sm:w-[138px]',
}: {
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center overflow-hidden shrink-0 mix-blend-lighten ${className}`}>
      <img
        src={resolveAssetUrl(WORDMARK_SRC)}
        alt=""
        aria-hidden="true"
        className="h-full w-full object-cover object-center scale-[1.08] contrast-[1.25] select-none"
        decoding="async"
      />
    </span>
  );
}

export function Header() {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const results = useMemo(
    () => searchContent(query, programs, blogPosts, knowledgeArticles).slice(0, 6),
    [query]
  );

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      (e.currentTarget as HTMLInputElement).blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = query.trim();
      if (trimmed) {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
        navigate(`/search?q=${encodeURIComponent(trimmed)}`);
      }
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive ? 'text-white' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#242933] bg-[#0E1013]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 group"
          aria-label="АТЛЕТ — На головну"
        >
          <BrandMark />
          <BrandWordmark />
          <span className="sr-only">АТЛЕТ</span>
        </Link>

        {/* Zone 2: Primary Nav */}
        <nav aria-label="Головна навігація" className="hidden lg:flex items-center gap-6">
          <NavLink to="/programs" className={navLinkClass}>
            Програми
          </NavLink>
          <NavLink to="/knowledge" className={navLinkClass}>
            База знань
          </NavLink>
          <NavLink to="/calculators" className={navLinkClass}>
            Калькулятори
          </NavLink>
          <NavLink
            to="/blog"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive ? 'text-[#FF7038]' : 'text-[#F3F4F6] hover:text-[#FF7038]'
              }`
            }
          >
            <span className="inline-flex items-center gap-0.5">
              Блог
              <ArrowUpRight className="h-3.5 w-3.5 text-[#FF5A1F]" />
            </span>
            <span className="rounded bg-[#FF5A1F] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white leading-none">
              Статті
            </span>
          </NavLink>
        </nav>

        {/* Zone 3: Search + Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <div ref={searchBoxRef} className="relative w-52 xl:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Пошук..."
              aria-label="Пошук по сайту"
              className="w-full rounded-lg border border-[#242933] bg-[#161A20] py-2 pl-9 pr-3 text-sm text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#FF5A1F] focus:outline-none"
            />

            {dropdownOpen && query.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Результати пошуку"
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#242933] bg-[#161A20] p-2 shadow-2xl"
              >
                {results.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-[#9CA3AF]">
                    За запитом «{query.trim()}» нічого не знайдено
                  </div>
                ) : (
                  <ul className="divide-y divide-[#242933]">
                    {results.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={item.url}
                          onClick={() => setDropdownOpen(false)}
                          className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-[#1D222B]"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#9CA3AF]">
                            <span className="font-semibold text-[#FF7038]">{item.kindLabel}</span>
                            <span>{item.badge}</span>
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-[#F3F4F6] line-clamp-1">
                            {item.title}
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-1 border-t border-[#242933] pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                    }}
                    className="w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#FF7038] hover:bg-[#1D222B] cursor-pointer"
                  >
                    Усі результати для «{query.trim()}» →
                  </button>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/calculators?tab=split"
            className="rounded-lg border border-[#2A313D] bg-[#161A20] px-4 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white whitespace-nowrap shrink-0"
          >
            Підібрати програму
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Закрити меню' : 'Відкрити меню'}
          aria-expanded={mobileMenuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#242933] bg-[#161A20] text-[#F3F4F6] lg:hidden cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#242933] bg-[#0E1013] px-4 py-4 lg:hidden">
          <div className="relative mb-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Пошук програм, статей, вправ..."
              aria-label="Мобільний пошук"
              className="w-full rounded-lg border border-[#242933] bg-[#161A20] py-2.5 pl-9 pr-3 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          {query.trim().length > 0 && results.length > 0 && (
            <div className="mb-4 rounded-xl border border-[#242933] bg-[#161A20] p-2">
              <ul className="divide-y divide-[#242933]">
                {results.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.url}
                      className="block px-2.5 py-2 text-sm text-[#F3F4F6] hover:text-[#FF7038]"
                    >
                      <span className="text-[11px] font-semibold text-[#FF7038] mr-2">
                        {item.kindLabel}
                      </span>
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <nav aria-label="Мобільна навігація" className="flex flex-col gap-1">
            <NavLink
              to="/programs"
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F3F4F6] hover:bg-[#161A20]"
            >
              Програми
            </NavLink>
            <NavLink
              to="/knowledge"
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F3F4F6] hover:bg-[#161A20]"
            >
              База знань
            </NavLink>
            <NavLink
              to="/calculators"
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F3F4F6] hover:bg-[#161A20]"
            >
              Калькулятори
            </NavLink>
            <NavLink
              to="/blog"
              className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#F3F4F6] hover:bg-[#161A20]"
            >
              <span className="inline-flex items-center gap-1">
                Блог <ArrowUpRight className="h-4 w-4 text-[#FF5A1F]" />
              </span>
              <span className="rounded bg-[#FF5A1F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                Статті
              </span>
            </NavLink>
          </nav>

          <div className="mt-4 pt-4 border-t border-[#242933]">
            <Link
              to="/calculators?tab=split"
              className="block w-full rounded-lg bg-[#FF5A1F] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#FF7038]"
            >
              Підібрати програму
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
