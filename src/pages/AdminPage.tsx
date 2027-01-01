import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Dumbbell, FileText, Settings } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';
import {
  isGithubConfigured,
  loadGithubSettings,
  type GithubSettings,
} from '../utils/githubApi';
import { BlogAdminTab } from '../components/admin/BlogAdminTab';
import { KnowledgeAdminTab } from '../components/admin/KnowledgeAdminTab';
import { ProgramsAdminTab } from '../components/admin/ProgramsAdminTab';
import { GithubSettingsTab } from '../components/admin/GithubSettingsTab';

type AdminTab = 'blog' | 'knowledge' | 'programs' | 'github';

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: typeof FileText }> = [
  { id: 'blog', label: 'Статті блогу', icon: FileText },
  { id: 'knowledge', label: 'База знань', icon: BookOpen },
  { id: 'programs', label: 'Програми', icon: Dumbbell },
  { id: 'github', label: 'Налаштування GitHub', icon: Settings },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('blog');
  const [githubSettings, setGithubSettings] = useState<GithubSettings>(() => loadGithubSettings());

  useSeo({
    title: 'Адмін-панель АТЛЕТ',
    description: 'Внутрішня панель керування контентом платформи АТЛЕТ.',
    noIndex: true,
  });

  const connected = isGithubConfigured(githubSettings);

  return (
    <div className="min-h-screen bg-[#0E1013] text-[#F3F4F6]">
      <header className="border-b border-[#242933] bg-[#161A20]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] hover:border-[#FF5A1F] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>На сайт</span>
            </Link>
            <div>
              <h1 className="font-display text-base sm:text-lg font-extrabold text-[#F3F4F6]">
                Адмін-панель АТЛЕТ
              </h1>
              <p className="text-[11px] text-[#9CA3AF]">
                {connected
                  ? `Режим GitHub: ${githubSettings.owner}/${githubSettings.repo} (${githubSettings.branch})`
                  : 'Локальний режим (експорт .md / .json або підключіть GitHub Token)'}
              </p>
            </div>
          </div>

          <nav
            role="tablist"
            aria-label="Розділи адмін-панелі"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#0E1013] p-1"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF5A1F] text-white'
                      : 'text-[#9CA3AF] hover:bg-[#161A20] hover:text-[#F3F4F6]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'blog' && <BlogAdminTab githubSettings={githubSettings} />}
        {activeTab === 'knowledge' && <KnowledgeAdminTab githubSettings={githubSettings} />}
        {activeTab === 'programs' && <ProgramsAdminTab githubSettings={githubSettings} />}
        {activeTab === 'github' && (
          <GithubSettingsTab settings={githubSettings} onChange={setGithubSettings} />
        )}
      </main>
    </div>
  );
}
