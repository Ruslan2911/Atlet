export const siteConfig = {
  siteName: 'АТЛЕТ',
  siteTagline: 'Створи свою найкращу форму',
  siteDescription:
    'Доказовий підхід до атлетизму та бодібілдингу: тренувальні програми, база знань із біомеханіки, калькулятори КБЖВ та 1RM, аналітичний блог про харчування й добавки.',
  siteUrl: (import.meta.env.VITE_SITE_URL as string | undefined) || 'https://atlet-site.example',
  basePath: import.meta.env.BASE_URL || '/',
  heroImage: '/src/assets/images/hero_barbell_squat_1798794909868.jpg',
  adsEnabled: false,
  showAdPlaceholders: false,
  adsenseClientId: 'ca-pub-0000000000000000',
  cookieBannerEnabled: true,
  calculatorsCount: 3,
} as const;
