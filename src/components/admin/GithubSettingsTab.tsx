import React, { useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import {
  clearGithubSettings,
  DEFAULT_GITHUB_SETTINGS,
  githubTestConnection,
  saveGithubSettings,
  type GithubSettings,
} from '../../utils/githubApi';

interface GithubSettingsTabProps {
  settings: GithubSettings;
  onChange: (next: GithubSettings) => void;
}

export function GithubSettingsTab({ settings, onChange }: GithubSettingsTabProps) {
  const [owner, setOwner] = useState(settings.owner);
  const [repo, setRepo] = useState(settings.repo);
  const [branch, setBranch] = useState(settings.branch || 'main');
  const [token, setToken] = useState(settings.token);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: GithubSettings = {
      owner: owner.trim(),
      repo: repo.trim(),
      branch: branch.trim() || 'main',
      token: token.trim(),
    };
    saveGithubSettings(next);
    onChange(next);
    setStatus({
      type: 'success',
      text: 'Налаштування збережено локально у вашому браузері (localStorage). Токен ніколи не передається стороннім серверам.',
    });
  };

  const handleTest = async () => {
    const candidate: GithubSettings = {
      owner: owner.trim(),
      repo: repo.trim(),
      branch: branch.trim() || 'main',
      token: token.trim(),
    };
    if (!candidate.owner || !candidate.repo || !candidate.token) {
      setStatus({ type: 'error', text: 'Заповніть owner, repo та Fine-grained Token перед перевіркою.' });
      return;
    }

    setTesting(true);
    setStatus(null);
    try {
      const message = await githubTestConnection(candidate);
      saveGithubSettings(candidate);
      onChange(candidate);
      setStatus({ type: 'success', text: message });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    } finally {
      setTesting(false);
    }
  };

  const handleForget = () => {
    clearGithubSettings();
    setOwner('');
    setRepo('');
    setBranch('main');
    setToken('');
    onChange({ ...DEFAULT_GITHUB_SETTINGS });
    setStatus({ type: 'success', text: 'Токен і налаштування GitHub видалено з цього браузера.' });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#242933] bg-[#161A20] p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#F3F4F6]">
              Пряма публікація на GitHub (REST API)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
              Використовуйте Fine-grained Personal Access Token із правом <strong className="text-[#F3F4F6]">Contents: Read and write</strong> лише для одного репозиторію. Після коміту GitHub Actions автоматично перезбере сайт за 1–2 хвилини.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="gh-owner" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Власник (owner)
              </label>
              <input
                id="gh-owner"
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="username"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gh-repo" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Репозиторій (repo)
              </label>
              <input
                id="gh-repo"
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="atlet-site"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gh-branch" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Гілка (branch)
              </label>
              <input
                id="gh-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="gh-token" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Fine-grained Personal Access Token
            </label>
            <input
              id="gh-token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="github_pat_..."
              autoComplete="off"
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 font-mono text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          {status && (
            <div
              role="status"
              className={`rounded-lg border px-4 py-3 text-xs font-medium ${
                status.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-300'
              }`}
            >
              {status.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF7038] cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Зберегти</span>
              </button>
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#0E1013] px-4 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#FF5A1F]" />
                <span>{testing ? 'Перевірка...' : 'Перевірити підключення'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleForget}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Забути токен / Вийти</span>
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-[#242933] bg-[#161A20] p-5 text-xs leading-relaxed text-[#9CA3AF] space-y-2">
        <div className="font-display text-sm font-bold text-[#F3F4F6]">
          Як отримати токен за 1 хвилину
        </div>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Відкрийте GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens.</li>
          <li>Натисніть «Generate new token», оберіть термін дії та пункт «Only select repositories» (ваш репозиторій сайту).</li>
          <li>У блоці Repository permissions оберіть <strong className="text-[#F3F4F6]">Contents: Read and write</strong>.</li>
          <li>Скопіюйте створений токен і вставте в поле вище. Без токена ви завжди можете завантажувати готові файли `.md` / `.json` вручну.</li>
        </ol>
      </div>
    </div>
  );
}
