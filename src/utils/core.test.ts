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
import {
  extractFirstMeaningfulParagraph,
  extractH1TitleAndBody,
  parseBlogMarkdownImport,
  parseKnowledgeMarkdownImport,
  suggestUniqueSlug,
} from './markdownImport';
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

test('parseBlogMarkdownImport parses full YAML frontmatter including sponsor and widget', () => {
  const md = `\uFEFF---
title: "Кофеїн перед тренуванням: оптимальне дозування"
slug: "kofein-pered-trenuvannyam"
date: "2026-12-20"
category: "Добавки"
tags:
  - "кофеїн"
  - "сила"
readTime: "5 хв"
excerpt: "Як кофеїн впливає на силову витривалість і коли його приймати."
cover: "/images/blog/coffee.jpg"
widget: "1rm"
relatedSlugs:
  - "kreatyn-chesnyi-rozbir"
sponsor:
  partnerName: "GymLab"
  description: "Натуральний кофеїн"
  promoCode: "ATLET10"
  url: "https://example.com/gymlab"
  label: "Партнерський матеріал"
---

## Механізм дії

Кофеїн блокує аденозинові рецептори та знижує суб'єктивне відчуття втоми.`;

  const res = parseBlogMarkdownImport(md, { today: '2027-01-01' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.hasFrontmatter, true);
    assert.equal(res.post.title, 'Кофеїн перед тренуванням: оптимальне дозування');
    assert.equal(res.post.slug, 'kofein-pered-trenuvannyam');
    assert.equal(res.post.date, '2026-12-20');
    assert.equal(res.post.category, 'Добавки');
    assert.deepEqual(res.post.tags, ['кофеїн', 'сила']);
    assert.equal(res.post.readTime, '5 хв');
    assert.equal(res.post.widget, '1rm');
    assert.deepEqual(res.post.relatedSlugs, ['kreatyn-chesnyi-rozbir']);
    assert.equal(res.post.sponsor?.partnerName, 'GymLab');
    assert.equal(res.post.sponsor?.promoCode, 'ATLET10');
    assert.match(res.post.body, /^## Механізм дії/);
  }
});

test('parseBlogMarkdownImport extracts H1, strips it from body, generates excerpt, slug, date, readTime', () => {
  const plainMd = `# Сон і відновлення м'язів у бодібілдингу

Якісний **сон тривалістю 7–9 годин** напряму регулює синтез м'язового білка та рівень тестостерону.

## Практичні поради

Лягайте спати в один і той самий час.`;

  const res = parseBlogMarkdownImport(plainMd, { today: '2027-01-01' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.hasFrontmatter, false);
    assert.equal(res.post.title, "Сон і відновлення м'язів у бодібілдингу");
    assert.equal(res.post.slug, 'son-i-vidnovlennya-myaziv-u-bodibildynhu');
    assert.equal(res.post.date, '2027-01-01');
    assert.equal(res.post.readTime, '1 хв');
    assert.equal(
      res.post.excerpt,
      "Якісний сон тривалістю 7–9 годин напряму регулює синтез м'язового білка та рівень тестостерону."
    );
    assert.doesNotMatch(res.post.body, /^# /);
    assert.match(res.post.body, /^Якісний \*\*сон/);
  }

  const emptyRes = parseBlogMarkdownImport('   \n  ');
  assert.equal(emptyRes.ok, false);
});

test('parseKnowledgeMarkdownImport handles frontmatter, plain text fallback, and unique slug suggestions', () => {
  const kbWithFm = `---
title: "Підтягування: біомеханіка найширших"
type: "technique"
tags: ["спина", "підтягування"]
muscles:
  - "Найширший м'яз спини"
  - "Біцепс"
mistakes:
  - "Розгойдування корпусу"
alternatives:
  - "Тяга верхнього блоку"
---

Тяніть лікті вниз до таза, утримуючи грудну клітку розкритою.`;

  const res = parseKnowledgeMarkdownImport(kbWithFm, { today: '2027-01-01' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.hasFrontmatter, true);
    assert.equal(res.article.type, 'technique');
    assert.equal(res.article.slug, 'pidtyahuvannya-biomekhanika-nayshyrshykh');
    assert.deepEqual(res.article.muscles, ["Найширший м'яз спини", 'Біцепс']);
    assert.deepEqual(res.article.mistakes, ['Розгойдування корпусу']);
    assert.deepEqual(res.article.alternatives, ['Тяга верхнього блоку']);
    assert.equal(res.article.summary, 'Тяніть лікті вниз до таза, утримуючи грудну клітку розкритою.');
  }

  const plainKb = extractH1TitleAndBody('## Без H1\n\nПерший абзац опису техніки.');
  assert.equal(plainKb.title, null);
  assert.equal(extractFirstMeaningfulParagraph(plainKb.body), 'Перший абзац опису техніки.');

  const fromFile = parseKnowledgeMarkdownImport('Опис техніки станової тяги для новачків.', {
    fileName: 'станова-тяга.md',
    today: '2027-01-01',
  });
  assert.equal(fromFile.ok, true);
  if (fromFile.ok) {
    assert.equal(fromFile.article.title, 'станова тяга');
    assert.equal(fromFile.article.slug, 'stanova-tyaha');
  }

  assert.equal(suggestUniqueSlug('kreatyn', ['kreatyn', 'kreatyn-2']), 'kreatyn-3');
});
