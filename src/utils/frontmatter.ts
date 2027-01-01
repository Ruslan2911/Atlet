export interface ParsedFrontmatter {
  data: Record<string, unknown>;
  content: string;
}

function parseScalar(raw: string): unknown {
  const value = raw.trim();
  if (!value) return '';

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
  }

  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null' || value === '~') return null;

  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return Number(value);
  }

  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    const items: string[] = [];
    let current = '';
    let quote: string | null = null;
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if ((ch === '"' || ch === "'") && inner[i - 1] !== '\\') {
        if (quote === ch) {
          quote = null;
        } else if (!quote) {
          quote = ch;
        } else {
          current += ch;
        }
      } else if (ch === ',' && !quote) {
        if (current.trim()) items.push(String(parseScalar(current)));
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) items.push(String(parseScalar(current)));
    return items;
  }

  return value;
}

export function parseFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized.trim() };
  }

  const endIndex = normalized.indexOf('\n---\n', 4);
  const altEndIndex = endIndex === -1 && normalized.endsWith('\n---') ? normalized.length - 4 : endIndex;
  if (altEndIndex === -1) {
    return { data: {}, content: normalized.trim() };
  }

  const yamlBlock = normalized.slice(4, altEndIndex);
  const content = normalized.slice(altEndIndex + 5).trim();

  const data: Record<string, unknown> = {};
  const lines = yamlBlock.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) {
      i += 1;
      continue;
    }

    const match = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) {
      i += 1;
      continue;
    }

    const key = match[1];
    const rest = match[2].trim();

    if (rest !== '') {
      data[key] = parseScalar(rest);
      i += 1;
      continue;
    }

    // Check indented block: either list (- item) or nested key: value object
    const listItems: string[] = [];
    const nestedObj: Record<string, unknown> = {};
    let isList = false;
    let isObject = false;

    i += 1;
    while (i < lines.length) {
      const subLine = lines[i];
      if (!subLine.trim()) {
        i += 1;
        continue;
      }
      if (!/^\s+/.test(subLine)) {
        break;
      }

      const trimmedSub = subLine.trim();
      if (trimmedSub.startsWith('- ')) {
        isList = true;
        listItems.push(String(parseScalar(trimmedSub.slice(2))));
      } else {
        const subMatch = trimmedSub.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
        if (subMatch) {
          isObject = true;
          nestedObj[subMatch[1]] = parseScalar(subMatch[2]);
        }
      }
      i += 1;
    }

    if (isList) {
      data[key] = listItems;
    } else if (isObject) {
      data[key] = nestedObj;
    } else {
      data[key] = '';
    }
  }

  return { data, content };
}

function formatYamlValue(val: unknown): string {
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  const str = String(val ?? '');
  const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

export function serializeFrontmatter(data: Record<string, unknown>, body: string): string {
  const lines: string[] = ['---'];

  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null || value === '') continue;

    if (Array.isArray(value)) {
      const cleaned = value.map((item) => String(item).trim()).filter(Boolean);
      if (cleaned.length === 0) continue;
      lines.push(`${key}:`);
      for (const item of cleaned) {
        lines.push(`  - ${formatYamlValue(item)}`);
      }
      continue;
    }

    if (typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>).filter(
        ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
      );
      if (entries.length === 0) continue;
      lines.push(`${key}:`);
      for (const [subKey, subVal] of entries) {
        lines.push(`  ${subKey}: ${formatYamlValue(subVal)}`);
      }
      continue;
    }

    lines.push(`${key}: ${formatYamlValue(value)}`);
  }

  lines.push('---', '', body.trim(), '');
  return lines.join('\n');
}
