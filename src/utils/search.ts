import type { BlogPost, KnowledgeArticle, Program, SearchResultItem } from '../types/content';

export function searchContent(
  query: string,
  programs: Program[],
  posts: BlogPost[],
  knowledge: KnowledgeArticle[]
): SearchResultItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const results: SearchResultItem[] = [];

  const scoreText = (fields: Array<{ text: string; weight: number }>): number => {
    let total = 0;
    for (const token of tokens) {
      let tokenMatched = false;
      for (const field of fields) {
        const hay = field.text.toLowerCase();
        if (hay.includes(token)) {
          tokenMatched = true;
          total += field.weight;
          if (hay.startsWith(token)) total += 2;
        }
      }
      if (!tokenMatched) return 0;
    }
    return total;
  };

  for (const program of programs) {
    const score = scoreText([
      { text: program.title, weight: 10 },
      { text: program.category, weight: 6 },
      { text: program.goal, weight: 5 },
      { text: program.summary, weight: 4 },
      { text: program.description, weight: 2 },
      { text: program.level, weight: 3 },
    ]);
    if (score > 0) {
      results.push({
        id: `program-${program.slug}`,
        kind: 'program',
        kindLabel: 'Програма',
        title: program.title,
        description: program.summary,
        url: `/programs/${program.slug}`,
        badge: program.category,
        score,
      });
    }
  }

  for (const post of posts) {
    const score = scoreText([
      { text: post.title, weight: 10 },
      { text: post.category, weight: 6 },
      { text: post.tags.join(' '), weight: 5 },
      { text: post.excerpt, weight: 4 },
      { text: post.body, weight: 1 },
    ]);
    if (score > 0) {
      results.push({
        id: `blog-${post.slug}`,
        kind: 'blog',
        kindLabel: 'Стаття блогу',
        title: post.title,
        description: post.excerpt,
        url: `/blog/${post.slug}`,
        badge: post.category,
        score,
      });
    }
  }

  for (const item of knowledge) {
    const score = scoreText([
      { text: item.title, weight: 10 },
      { text: item.categoryLabel, weight: 6 },
      { text: item.tags.join(' '), weight: 5 },
      { text: item.summary, weight: 4 },
      { text: (item.muscles || []).join(' '), weight: 4 },
      { text: item.body, weight: 1 },
    ]);
    if (score > 0) {
      results.push({
        id: `knowledge-${item.slug}`,
        kind: 'knowledge',
        kindLabel: 'База знань',
        title: item.title,
        description: item.summary,
        url: `/knowledge/${item.slug}`,
        badge: item.categoryLabel,
        score,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
