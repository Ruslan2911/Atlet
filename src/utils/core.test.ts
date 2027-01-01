import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter, serializeFrontmatter } from './frontmatter';
import { transliterateUkToSlug, estimateReadTime, extractHeadings } from './transliterate';
import { encodeUtf8ToBase64, decodeBase64ToUtf8, extractBase64FromDataUrl } from './base64';
import { resolveAssetUrl, DARK_PLACEHOLDER_SVG } from './assets';
import { calculateKBJU, calculate1RM, recommendSplit } from './calculators';
import { searchContent } from './search';
import {
  findDuplicateSlugs,
  mergeImportedPrograms,
  parseAndNormalizeProgramsJson,
  parseNumericField,
} from './programImport';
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

test('parseNumericField normalizes range strings like "8-16" and clamps safely', () => {
  assert.deepEqual(parseNumericField('8-16', 8, 1, 52), { value: 8, wasNormalized: true });
  assert.deepEqual(parseNumericField('12 тижнів', 8, 1, 52), { value: 12, wasNormalized: true });
  assert.deepEqual(parseNumericField('4', 4, 1, 7), { value: 4, wasNormalized: false });
  assert.deepEqual(parseNumericField(10, 4, 1, 7), { value: 7, wasNormalized: true });
  assert.deepEqual(parseNumericField('invalid', 6, 1, 52), { value: 6, wasNormalized: true });
});

test('parseAndNormalizeProgramsJson supports single object with aliases and range strings', () => {
  const raw = JSON.stringify({
    title: 'Спліт PPL для гіпертрофії',
    category: 'гіпертрофія',
    weeks: '8-16',
    daysPerWeek: '5-6',
    level: 'просунутий',
    equipment: 'Зал',
    summary: 'Інтенсивний 5-денний цикл',
    progressionLogic: 'Додавати 2.5 кг\nКонтролювати RIR 1-2',
    weeklySplit: [
      {
        day: 'День 1 — Push',
        focus: 'Грудні та плечі',
        exercises: [{ name: 'Жим лежачи', sets: 4, reps: '6-8', rir: 2, rest: '3 хв' }],
      },
    ],
  });

  const res = parseAndNormalizeProgramsJson(raw);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.programs.length, 1);
    const prog = res.programs[0];
    assert.equal(prog.slug, 'split-ppl-dlya-hipertrofiyi');
    assert.equal(prog.durationWeeks, 8);
    assert.equal(prog.daysPerWeek, 5);
    assert.equal(prog.category, 'Гіпертрофія');
    assert.equal(prog.level, 'Просунутий');
    assert.deepEqual(prog.progressionLogic, ['Додавати 2.5 кг', 'Контролювати RIR 1-2']);
    assert.equal(prog.weeklySplit[0].exercises[0].sets, '4');
    assert.equal(prog.weeklySplit[0].exercises[0].rir, '2');
    assert.ok(res.warnings.length >= 2);
  }
});

test('parseAndNormalizeProgramsJson supports arrays and returns Ukrainian syntax errors', () => {
  const arrRes = parseAndNormalizeProgramsJson(
    JSON.stringify([
      { title: 'Домашній старт', category: 'Для дому', durationWeeks: 6, daysPerWeek: 3 },
      { title: 'Силовий базовий', category: 'Силовий цикл', durationWeeks: 12, daysPerWeek: 4 },
    ])
  );
  assert.equal(arrRes.ok, true);
  if (arrRes.ok) {
    assert.equal(arrRes.programs.length, 2);
    assert.equal(arrRes.programs[0].equipment, 'Дім');
    assert.equal(arrRes.programs[1].equipment, 'Зал');
  }

  const badSyntax = parseAndNormalizeProgramsJson('{\n  "title": "Тест",\n}');
  assert.equal(badSyntax.ok, false);
  if (!badSyntax.ok) {
    assert.match(badSyntax.error, /Помилка синтаксису JSON/);
  }

  const missingTitle = parseAndNormalizeProgramsJson(JSON.stringify({ category: 'Зал' }));
  assert.equal(missingTitle.ok, false);
  if (!missingTitle.ok) {
    assert.match(missingTitle.error, /відсутня обов’язкова назва/);
  }
});

test('mergeImportedPrograms handles duplicate slugs for replace and duplicate modes', () => {
  const existing: Program[] = [
    {
      slug: 'base-split',
      title: 'Стара назва',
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
  const incoming: Program[] = [
    { ...existing[0], title: 'Оновлена назва' },
    { ...existing[0], slug: 'new-split', title: 'Новий спліт' },
  ];

  assert.deepEqual(findDuplicateSlugs(existing, incoming), ['base-split']);

  const replaced = mergeImportedPrograms(existing, incoming, 'replace');
  assert.equal(replaced.merged.length, 2);
  assert.equal(replaced.updatedCount, 1);
  assert.equal(replaced.addedCount, 1);
  assert.equal(replaced.merged[0].title, 'Оновлена назва');
  assert.equal(replaced.firstTargetIndex, 0);

  const copied = mergeImportedPrograms(existing, incoming, 'duplicate');
  assert.equal(copied.merged.length, 3);
  assert.equal(copied.updatedCount, 0);
  assert.equal(copied.addedCount, 2);
  assert.equal(copied.merged[1].slug, 'base-split-2');
  assert.equal(copied.firstTargetIndex, 1);
});
