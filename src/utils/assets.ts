export const DARK_PLACEHOLDER_SVG = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" fill="none">
    <rect width="800" height="500" fill="#161A20"/>
    <g stroke="#242933" stroke-width="1">
      <line x1="0" y1="125" x2="800" y2="125"/>
      <line x1="0" y1="250" x2="800" y2="250"/>
      <line x1="0" y1="375" x2="800" y2="375"/>
      <line x1="200" y1="0" x2="200" y2="500"/>
      <line x1="400" y1="0" x2="400" y2="500"/>
      <line x1="600" y1="0" x2="600" y2="500"/>
    </g>
    <rect x="330" y="242" width="140" height="16" rx="4" fill="#242933"/>
    <rect x="304" y="214" width="22" height="72" rx="5" fill="#FF5A1F"/>
    <rect x="284" y="226" width="14" height="48" rx="4" fill="#FF5A1F" fill-opacity="0.65"/>
    <rect x="474" y="214" width="22" height="72" rx="5" fill="#FF5A1F"/>
    <rect x="502" y="226" width="14" height="48" rx="4" fill="#FF5A1F" fill-opacity="0.65"/>
    <text x="400" y="330" fill="#9CA3AF" font-family="Montserrat, sans-serif" font-size="14" font-weight="700" letter-spacing="3" text-anchor="middle">АТЛЕТ</text>
  </svg>`
)}`;

function getDefaultBaseUrl(): string {
  try {
    return (import.meta as unknown as { env?: { BASE_URL?: string } })?.env?.BASE_URL || '/';
  } catch {
    return '/';
  }
}

export function resolveAssetUrl(assetPath?: string | null, baseUrl = getDefaultBaseUrl()): string {
  const trimmed = (assetPath || '').trim();
  if (!trimmed) {
    return DARK_PLACEHOLDER_SVG;
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const normalizedPath = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;

  return `${normalizedBase}${normalizedPath}`;
}
