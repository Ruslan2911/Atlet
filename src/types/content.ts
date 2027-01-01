export type ProgramCategory = 'Гіпертрофія' | 'Силовий цикл' | 'Рекомпозиція' | 'Для дому';

export type ProgramLevel = 'Початковий' | 'Середній' | 'Просунутий';

export type EquipmentType = 'Зал' | 'Дім';

export interface ProgramExercise {
  name: string;
  sets: string;
  reps: string;
  rir: string;
  rest: string;
  notes?: string;
}

export interface ProgramDay {
  day: string;
  focus: string;
  exercises: ProgramExercise[];
}

export interface Program {
  slug: string;
  title: string;
  category: ProgramCategory;
  durationWeeks: number;
  daysPerWeek: number;
  level: ProgramLevel;
  goal: string;
  equipment: EquipmentType;
  cover: string;
  summary: string;
  description: string;
  progressionLogic: string[];
  weeklySplit: ProgramDay[];
  relatedBlogSlugs?: string[];
  relatedKnowledgeSlugs?: string[];
}

export type CalculatorWidgetType = 'none' | 'kbju' | '1rm' | 'split';

export interface PartnerConfig {
  partnerName: string;
  description: string;
  promoCode?: string;
  url: string;
  label?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  category: string;
  tags: string[];
  readTime: string;
  excerpt: string;
  cover: string;
  body: string;
  relatedSlugs?: string[];
  widget?: CalculatorWidgetType;
  sponsor?: PartnerConfig;
}

export type KnowledgeType = 'term' | 'technique' | 'mistakes';

export interface KnowledgeArticle {
  slug: string;
  title: string;
  type: KnowledgeType;
  categoryLabel: string;
  summary: string;
  cover: string;
  tags: string[];
  date: string;
  body: string;
  muscles?: string[];
  mistakes?: string[];
  alternatives?: string[];
  relatedSlugs?: string[];
}

export interface SearchResultItem {
  id: string;
  kind: 'program' | 'blog' | 'knowledge';
  kindLabel: string;
  title: string;
  description: string;
  url: string;
  badge: string;
  score: number;
}
