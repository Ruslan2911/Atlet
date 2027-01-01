import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const SITE_NAME = 'АТЛЕТ';
const DEFAULT_TITLE = 'АТЛЕТ — Створи свою найкращу форму';
const DEFAULT_DESC =
  'Доказовий підхід до атлетизму та бодібілдингу: тренувальні програми, база знань із біомеханіки, калькулятори КБЖВ та 1RM, аналітичний блог про харчування й добавки.';
const DEFAULT_IMAGE = '/src/assets/images/hero_barbell_squat_1798794909868.jpg';

const rawSiteUrl = (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://atlet-site.example').replace(/\/+$/, '');
const rawBasePath = process.env.VITE_BASE_PATH || '/';
const normalizedBasePath = rawBasePath.startsWith('/')
  ? rawBasePath.endsWith('/')
    ? rawBasePath
    : `${rawBasePath}/`
  : `/${rawBasePath.replace(/\/+$/, '')}/`;

function buildPublicUrl(routePath) {
  const cleanRoute = routePath === '/' ? '' : routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  const joinedPath = cleanRoute ? `${normalizedBasePath}${cleanRoute}` : normalizedBasePath;
  return `${rawSiteUrl}${joinedPath}`;
}

function buildAbsoluteImageUrl(imgPath) {
  const src = (imgPath || DEFAULT_IMAGE).trim();
  if (src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }
  const clean = src.startsWith('/') ? src.slice(1) : src;
  return `${rawSiteUrl}${normalizedBasePath}${clean}`;
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseSimpleFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return {};
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) return {};
  const block = normalized.slice(4, end);
  const data = {};
  for (const line of block.split('\n')) {
    const match = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
    if (!match) continue;
    let val = match[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).replace(/\\"/g, '"');
    }
    data[match[1]] = val;
  }
  return data;
}

function readMarkdownMeta(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dirPath, file), 'utf8');
      const data = parseSimpleFrontmatter(raw);
      return {
        slug: data.slug || file.replace(/\.md$/i, ''),
        title: data.title || file.replace(/\.md$/i, ''),
        description: data.excerpt || data.summary || DEFAULT_DESC,
        cover: data.cover || DEFAULT_IMAGE,
        date: data.date || new Date().toISOString().slice(0, 10),
      };
    });
}

function injectSeoTags(templateHtml, { title, description, url, type = 'website', image, robots = 'index, follow' }) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
  const safeTitle = escapeHtmlAttr(fullTitle);
  const safeDesc = escapeHtmlAttr(description || DEFAULT_DESC);
  const safeUrl = escapeHtmlAttr(url);
  const safeType = escapeHtmlAttr(type);
  const safeImage = escapeHtmlAttr(buildAbsoluteImageUrl(image));
  const safeRobots = escapeHtmlAttr(robots);

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${safeType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  // Remove any previously injected dynamic SEO tags to stay idempotent
  html = html.replace(/\s*<link rel="canonical"[^>]*>/gi, '');
  html = html.replace(/\s*<meta name="robots"[^>]*>/gi, '');
  html = html.replace(/\s*<meta property="og:url"[^>]*>/gi, '');
  html = html.replace(/\s*<meta property="og:image"[^>]*>/gi, '');

  const extraTags = [
    `    <meta name="robots" content="${safeRobots}" />`,
    `    <link rel="canonical" href="${safeUrl}" />`,
    `    <meta property="og:url" content="${safeUrl}" />`,
    `    <meta property="og:image" content="${safeImage}" />`,
  ].join('\n');

  html = html.replace('</head>', `${extraTags}\n  </head>`);
  return html;
}

function writeRouteHtml(templateHtml, routePath, meta) {
  const html = injectSeoTags(templateHtml, meta);
  if (routePath === '/') {
    fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
    return;
  }
  const cleanRel = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  const targetDir = path.join(distDir, cleanRel);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

function run() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error('dist/index.html не знайдено. Спочатку запустіть vite build.');
  }

  const templateHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  const today = new Date().toISOString().slice(0, 10);

  // Read dynamic content sources
  const programsPath = path.join(rootDir, 'src/data/programs.json');
  const programs = fs.existsSync(programsPath)
    ? JSON.parse(fs.readFileSync(programsPath, 'utf8'))
    : [];
  const blogPosts = readMarkdownMeta(path.join(rootDir, 'src/content/blog'));
  const knowledgeArticles = readMarkdownMeta(path.join(rootDir, 'src/content/knowledge'));

  const publicRoutes = [
    {
      path: '/',
      title: DEFAULT_TITLE,
      description: DEFAULT_DESC,
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '1.0',
    },
    {
      path: '/programs',
      title: 'Програми тренувань та спліти',
      description:
        'Каталог доказових тренувальних програм із бодібілдингу: гіпертрофія, силові цикли, рекомпозиція тіла та плани для дому.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.9',
    },
    {
      path: '/knowledge',
      title: 'База знань — терміни, техніка вправ та типові помилки',
      description:
        'Біомеханічні розбори базових вправ, довідник спортивних термінів та корекція найчастіших помилок у залі.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.9',
    },
    {
      path: '/blog',
      title: 'Блог: Харчування, добавки та наука',
      description:
        'Доказові статті про спортивне харчування, креатин, норми білка, періодизацію та фізіологію росту м’язів.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.9',
    },
    {
      path: '/calculators',
      title: 'Калькулятори для атлетів: КБЖВ, 1RM та Конструктор спліту',
      description:
        'Розрахунок КБЖВ і білка за Mifflin-St Jeor, прогноз 1RM (Epley/Brzycki) та конструктор тренувального спліту.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.8',
    },
    {
      path: '/about',
      title: 'Про проєкт АТЛЕТ',
      description: 'Редакційні принципи платформи АТЛЕТ та доказовий підхід до тренувань.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.5',
    },
    {
      path: '/contacts',
      title: 'Контакти',
      description: 'Зв’язок із редакцією АТЛЕТ.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.5',
    },
    {
      path: '/privacy',
      title: 'Політика конфіденційності',
      description: 'Умови обробки даних та використання cookie на платформі АТЛЕТ.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.4',
    },
    {
      path: '/partnership',
      title: 'Партнерство та реклама',
      description: 'Нативні інтеграції та медійне розміщення на платформі АТЛЕТ.',
      type: 'website',
      image: DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.5',
    },
  ];

  for (const program of programs) {
    publicRoutes.push({
      path: `/programs/${program.slug}`,
      title: program.title,
      description: program.summary || program.description || DEFAULT_DESC,
      type: 'article',
      image: program.cover || DEFAULT_IMAGE,
      lastmod: today,
      priority: '0.8',
    });
  }

  for (const post of blogPosts) {
    publicRoutes.push({
      path: `/blog/${post.slug}`,
      title: post.title,
      description: post.description,
      type: 'article',
      image: post.cover,
      lastmod: post.date || today,
      priority: '0.8',
    });
  }

  for (const item of knowledgeArticles) {
    publicRoutes.push({
      path: `/knowledge/${item.slug}`,
      title: item.title,
      description: item.description,
      type: 'article',
      image: item.cover,
      lastmod: item.date || today,
      priority: '0.8',
    });
  }

  // 1. Write static HTML for every public route with bespoke SEO/OG tags
  for (const route of publicRoutes) {
    writeRouteHtml(templateHtml, route.path, {
      title: route.title,
      description: route.description,
      url: buildPublicUrl(route.path),
      type: route.type,
      image: route.image,
      robots: 'index, follow',
    });
  }

  // 2. Write /admin/index.html with noindex, nofollow (HTTP 200 on GitHub Pages, excluded from sitemap)
  writeRouteHtml(templateHtml, '/admin', {
    title: 'Адмін-панель АТЛЕТ',
    description: 'Внутрішня панель керування контентом АТЛЕТ.',
    url: buildPublicUrl('/admin'),
    type: 'website',
    image: DEFAULT_IMAGE,
    robots: 'noindex, nofollow',
  });

  // 3. Copy dist/index.html -> dist/404.html for GitHub Pages SPA fallback
  fs.copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'));

  // 4. Generate dist/sitemap.xml (excluding /admin and /search)
  const sitemapItems = publicRoutes
    .map(
      (route) => `  <url>
    <loc>${escapeHtmlAttr(buildPublicUrl(route.path))}</loc>
    <lastmod>${route.lastmod}</lastmod>
    <priority>${route.priority}</priority>
  </url>`
    )
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapItems}
</urlset>
`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  // 5. Generate dist/robots.txt
  const adminDisallowPath = `${normalizedBasePath}admin`;
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    ...(adminDisallowPath !== '/admin' ? [`Disallow: ${adminDisallowPath}`] : []),
    '',
    `Sitemap: ${buildPublicUrl('/sitemap.xml')}`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `[generate-seo] Згенеровано ${publicRoutes.length} публічних маршрутів, /admin (noindex), 404.html, sitemap.xml та robots.txt.`
  );
}

run();
