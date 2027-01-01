import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter, serializeFrontmatter } from './frontmatter';
import { transliterateUkToSlug, estimateReadTime, extractHeadings } from './transliterate';
import { encodeUtf8ToBase64, decodeBase64ToUtf8, extractBase64FromDataUrl } from './base64';
import { resolveAssetUrl, DARK_PLACEHOLDER_SVG } from './assets';
import { calculateKBJU, calculate1RM, recommendSplit } from './calculators';
import { searchContent } from './search';
import type { BlogPost, KnowledgeArticle, Program } from '../types/content';

test('transliterateUkToSlug converts Ukrainian Cyrillic rules accurately', () => {
  assert.equal(transliterateUkToSlug("Їжак, єнот, яблуко, юшка, щука"), 'yizhak-yenot-yabluko-yushka-shchuka');
  assert.equal(transliterateUkToSlug("Гіпертрофія та ґантелі: м'язова відмова"), 'hipertrofiya-ta-ganteli-myazova-vidmova');
  assert.equal(transliterateUkToSlug('5 критичних помилок у присіданнях!'), '5-krytychnykh-pomylok-u-prysidannyakh');
});

test('estimateReadTime calculates reading time at ~200 words per minute', () => {
  const words = Array.from({ length: 420 }, () => 'слово').join(' ');
  assert.equal(estimateReadTime(words), '3 хв');
  assert.equal(estimateReadTime('Короткий текст'), '1 хв');
});

test('extractHeadings collects h2 and h3 with stable slugified IDs and skips code blocks', () => {
  const md = [
    '## Перший розділ',
    'Текст',
    '### Підрозділ А',
    '```md',
    '## Заголовок у коді',
    '```',
    '## Перший розділ',
  ].join('\n');

  const headings = extractHeadings(md);
  assert.equal(headings.length, 3);
  assert.deepEqual(headings[0], { id: 'pershyy-rozdil', text: 'Перший розділ', level: 2 });
  assert.deepEqual(headings[1], { id: 'pidrozdil-a', text: 'Підрозділ А', level: 3 });
  assert.deepEqual(headings[2], { id: 'pershyy-rozdil-2', text: 'Перший розділ', level: 2 });
});

test('parseFrontmatter and serializeFrontmatter roundtrip arrays and nested objects', () => {
  const serialized = serializeFrontmatter(
    {
      title: 'Креатин моногідрат',
      slug: 'kreatyn',
      tags: ['креатин', 'сила'],
      sponsor: {
        partnerName: 'ProLab',
        promoCode: 'ATLET15',
        url: 'https://example.com',
      },
    },
    '## Вступ\n\nУкраїнський контент.'
  );

  const parsed = parseFrontmatter(serialized);
  assert.equal(parsed.data.title, 'Креатин моногідрат');
  assert.deepEqual(parsed.data.tags, ['креатин', 'сила']);
  assert.deepEqual(parsed.data.sponsor, {
    partnerName: 'ProLab',
    promoCode: 'ATLET15',
    url: 'https://example.com',
  });
  assert.match(parsed.content, /Український контент/);
});

test('UTF-8 base64 encoding preserves Ukrainian Cyrillic characters', () => {
  const text = 'АТЛЕТ — Гіпертрофія, біомеханіка, ґрунтовний підхід 100%!';
  const encoded = encodeUtf8ToBase64(text);
  assert.equal(decodeBase64ToUtf8(encoded), text);
  assert.equal(extractBase64FromDataUrl('data:image/png;base64,AAAA1234'), 'AAAA1234');
});

test('resolveAssetUrl respects external URLs, data URIs, and GitHub Pages basePath', () => {
  assert.equal(resolveAssetUrl('https://cdn.example.com/a.jpg', '/atlet/'), 'https://cdn.example.com/a.jpg');
  assert.equal(resolveAssetUrl('data:image/png;base64,abc', '/atlet/'), 'data:image/png;base64,abc');
  assert.equal(resolveAssetUrl('/images/blog/photo.jpg', '/atlet/'), '/atlet/images/blog/photo.jpg');
  assert.equal(resolveAssetUrl('images/blog/photo.jpg', '/atlet'), '/atlet/images/blog/photo.jpg');
  assert.equal(resolveAssetUrl('', '/atlet/'), DARK_PLACEHOLDER_SVG);
});

test('calculateKBJU computes Mifflin-St Jeor macros accurately', () => {
  const res = calculateKBJU({
    sex: 'male',
    age: 28,
    weightKg: 80,
    heightCm: 180,
    activity: 'moderate',
    goal: 'bulk',
  });
  // BMR = 10*80 + 6.25*180 - 5*28 + 5 = 1790
  assert.equal(res.bmr, 1790);
  assert.equal(res.tdee, Math.round(1790 * 1.55));
  assert.ok(res.targetCalories > res.tdee);
  assert.ok(res.proteinGrams >= 128 && res.proteinGrams <= 180);
  assert.ok(res.carbsGrams > 100);
});

test('calculate1RM computes Epley, Brzycki, and percentage table', () => {
  const res = calculate1RM(100, 5);
  // Epley: 100 * (1 + 5/30) = 116.7
  // Brzycki: 100 * (36 / 32) = 112.5
  assert.equal(res.epley, 116.7);
  assert.equal(res.brzycki, 112.5);
  assert.equal(res.average, 114.6);
  assert.equal(res.table.length, 9);
  assert.equal(res.table[0].percent, 100);
});

test('recommendSplit returns appropriate split and matches catalog program', () => {
  const mockPrograms: Program[] = [
    {
      slug: 'hipertrofiya',
      title: 'Гіпертрофія',
      category: 'Гіпертрофія',
      durationWeeks: 8,
      daysPerWeek: 4,
      level: 'Середній',
      goal: 'Маса',
      equipment: 'Зал',
      cover: '',
      summary: '',
      description: '',
      progressionLogic: [],
      weeklySplit: [],
    },
  ];
  const rec = recommendSplit(
    { daysPerWeek: 4, level: 'Середній', goal: 'hypertrophy', equipment: 'Зал' },
    mockPrograms
  );
  assert.match(rec.splitName, /Верх \/ Низ/);
  assert.equal(rec.matchedProgram?.slug, 'hipertrofiya');
});

test('searchContent ranks matches across programs, blog, and knowledge', () => {
  const mockPosts: BlogPost[] = [
    {
      slug: 'kreatyn',
      title: 'Креатин моногідрат',
      date: '2026-11-01',
      category: 'Добавки',
      tags: ['креатин'],
      readTime: '5 хв',
      excerpt: 'Розбір креатину',
      cover: '',
      body: 'Фосфокреатин підвищує силу',
    },
  ];
  const mockKnowledge: KnowledgeArticle[] = [
    {
      slug: 'zhym',
      title: 'Жим лежачи',
      type: 'technique',
      categoryLabel: 'Техніка вправ',
      summary: 'Біомеханіка жиму',
      cover: '',
      tags: ['грудні'],
      date: '2026-11-01',
      body: 'Лопатки зведені',
    },
  ];
  const hits = searchContent('креатин', [], mockPosts, mockKnowledge);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].url, '/blog/kreatyn');
});
