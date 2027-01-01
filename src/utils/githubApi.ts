import { decodeBase64ToUtf8, encodeUtf8ToBase64, extractBase64FromDataUrl } from './base64';

export interface GithubSettings {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

const STORAGE_KEY = 'atlet_github_admin_settings_v1';

export const DEFAULT_GITHUB_SETTINGS: GithubSettings = {
  owner: '',
  repo: '',
  branch: 'main',
  token: '',
};

export function loadGithubSettings(): GithubSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GITHUB_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GithubSettings>;
    return {
      owner: String(parsed.owner || '').trim(),
      repo: String(parsed.repo || '').trim(),
      branch: String(parsed.branch || 'main').trim() || 'main',
      token: String(parsed.token || '').trim(),
    };
  } catch {
    return { ...DEFAULT_GITHUB_SETTINGS };
  }
}

export function saveGithubSettings(settings: GithubSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore localStorage quota/privacy errors
  }
}

export function clearGithubSettings(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function isGithubConfigured(settings: GithubSettings): boolean {
  return Boolean(settings.owner.trim() && settings.repo.trim() && settings.token.trim());
}

export function mapGithubError(status: number, fallbackMessage?: string): string {
  switch (status) {
    case 401:
      return 'Помилка 401: невірний або прострочений GitHub Token. Перевірте токен у вкладці «Налаштування GitHub».';
    case 403:
      return 'Помилка 403: недостатньо прав доступу. Переконайтеся, що токен має право Contents: Read and write для цього репозиторію.';
    case 404:
      return 'Помилка 404: не знайдено репозиторій, гілку або файл. Перевірте owner, repo та branch.';
    case 409:
      return 'Помилка 409: конфлікт версій файлу на GitHub. Оновіть список із GitHub та повторіть збереження.';
    case 422:
      return `Помилка 422: некоректні параметри запиту GitHub API${fallbackMessage ? ` (${fallbackMessage})` : ''}.`;
    default:
      return `Помилка GitHub API (${status})${fallbackMessage ? `: ${fallbackMessage}` : ''}.`;
  }
}

function buildContentsUrl(settings: GithubSettings, filePath: string): string {
  const cleanPath = filePath
    .replace(/^\/+/, '')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `https://api.github.com/repos/${encodeURIComponent(settings.owner.trim())}/${encodeURIComponent(settings.repo.trim())}/contents/${cleanPath}`;
}

function buildHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export interface GithubFileResponse {
  path: string;
  sha: string;
  content: string;
}

export async function githubGetFile(
  settings: GithubSettings,
  filePath: string
): Promise<GithubFileResponse | null> {
  const url = `${buildContentsUrl(settings, filePath)}?ref=${encodeURIComponent(settings.branch || 'main')}`;
  const res = await fetch(url, { headers: buildHeaders(settings.token) });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }

  const data = (await res.json()) as { path: string; sha: string; content?: string };
  return {
    path: data.path,
    sha: data.sha,
    content: data.content ? decodeBase64ToUtf8(data.content) : '',
  };
}

export interface GithubDirEntry {
  name: string;
  path: string;
  sha: string;
  type: 'file' | 'dir';
}

export async function githubListDir(
  settings: GithubSettings,
  dirPath: string
): Promise<GithubDirEntry[]> {
  const url = `${buildContentsUrl(settings, dirPath)}?ref=${encodeURIComponent(settings.branch || 'main')}`;
  const res = await fetch(url, { headers: buildHeaders(settings.token) });

  if (res.status === 404) {
    return [];
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }

  const data = await res.json();
  return Array.isArray(data) ? (data as GithubDirEntry[]) : [];
}

export async function githubPutTextFile(
  settings: GithubSettings,
  filePath: string,
  textContent: string,
  commitMessage: string
): Promise<void> {
  const existing = await githubGetFile(settings, filePath);
  const url = buildContentsUrl(settings, filePath);

  const payload: Record<string, string> = {
    message: commitMessage,
    content: encodeUtf8ToBase64(textContent),
    branch: settings.branch || 'main',
  };
  if (existing?.sha) {
    payload.sha = existing.sha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      ...buildHeaders(settings.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }
}

export async function githubPutBinaryFile(
  settings: GithubSettings,
  filePath: string,
  dataUrl: string,
  commitMessage: string
): Promise<void> {
  const existing = await githubGetFile(settings, filePath);
  const url = buildContentsUrl(settings, filePath);

  const payload: Record<string, string> = {
    message: commitMessage,
    content: extractBase64FromDataUrl(dataUrl),
    branch: settings.branch || 'main',
  };
  if (existing?.sha) {
    payload.sha = existing.sha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      ...buildHeaders(settings.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }
}

export async function githubDeleteFile(
  settings: GithubSettings,
  filePath: string,
  commitMessage: string
): Promise<void> {
  const existing = await githubGetFile(settings, filePath);
  if (!existing) {
    throw new Error(mapGithubError(404));
  }

  const url = buildContentsUrl(settings, filePath);
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...buildHeaders(settings.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage,
      sha: existing.sha,
      branch: settings.branch || 'main',
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }
}

export async function githubTestConnection(settings: GithubSettings): Promise<string> {
  const url = `https://api.github.com/repos/${encodeURIComponent(settings.owner.trim())}/${encodeURIComponent(settings.repo.trim())}`;
  const res = await fetch(url, { headers: buildHeaders(settings.token) });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(mapGithubError(res.status, errData?.message));
  }
  const repoInfo = (await res.json()) as { full_name?: string; default_branch?: string };
  return `Підключено до репозиторію ${repoInfo.full_name || `${settings.owner}/${settings.repo}`} (гілка за замовчуванням: ${repoInfo.default_branch || 'main'}).`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Не вдалося прочитати файл зображення.'));
    reader.readAsDataURL(file);
  });
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
