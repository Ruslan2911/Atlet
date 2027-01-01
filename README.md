# АТЛЕТ — Створи свою найкращу форму

Редакційна вебплатформа про доказовий бодібілдинг, силові тренування, біомеханіку вправ, харчування та спортивні калькулятори з власною прихованою адмін-панеллю (`/admin`). Проєкт повністю статичний (React + Vite + TypeScript + Tailwind CSS), не потребує власного бекенду та готовий до безкоштовного хостингу на **GitHub Pages**.

---

## 1. Локальний запуск та збірка білду

Переконайтеся, що на комп’ютері встановлено **Node.js 20+**.

```bash
# 1. Встановіть залежності
npm install

# 2. Запустіть локальний dev-сервер (http://localhost:3000)
npm run dev

# 3. Перевірте TypeScript-типи
npm run lint

# 4. Зберіть продакшн-білд + SEO-файли (sitemap.xml, robots.txt, 404.html, статичні HTML-маршрути)
npm run build

# 5. Перегляньте зібраний сайт локально
npm run preview
```

Під час `npm run build` скрипт `scripts/generate-seo.mjs` автоматично створює:
- `dist/sitemap.xml` (усі публічні маршрути без `/admin` і `/search`);
- `dist/robots.txt` (із забороною індексації `/admin`);
- `dist/404.html` (SPA fallback для GitHub Pages);
- окремі HTML-файли для кожного публічного маршруту з індивідуальними `<title>`, `description`, `canonical` та Open Graph (`og:image` з абсолютним URL);
- `dist/admin/index.html` із `<meta name="robots" content="noindex, nofollow">`.

---

## 2. Перша публікація на GitHub Pages

1. **Створіть новий репозиторій на GitHub** (наприклад, `atlet-site`), публічний або приватний (для безкоштовного GitHub Pages потрібен Public).
2. **Завантажте код у гілку `main`**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: АТЛЕТ platform"
   git branch -M main
   git remote add origin https://github.com/<ваш-логін>/<назва-репозиторію>.git
   git push -u origin main
   ```
3. **Увімкніть GitHub Pages через Actions**:
   - Перейдіть у репозиторії: **Settings → Pages**.
   - У розділі **Build and deployment → Source** виберіть **GitHub Actions**.
4. **Налаштування змінних `VITE_BASE_PATH` та `SITE_URL`**:
   - Якщо сайт працюватиме за стандартною адресою `https://<username>.github.io/<repo>/`, workflow `.github/workflows/deploy.yml` підставить ці значення автоматично.
   - Якщо ви підключаєте **власний домен** (наприклад, `https://atlet.ua`):
     1. Додайте домен у **Settings → Pages → Custom domain** та налаштуйте DNS-записи (A / CNAME).
     2. Перейдіть у **Settings → Secrets and variables → Actions → Variables** і створіть дві змінні репозиторію:
        - `VITE_BASE_PATH` = `/`
        - `SITE_URL` = `https://atlet.ua`
5. Після пушу в `main` відкрийте вкладку **Actions** — через 1–2 хвилини сайт буде опубліковано автоматично.

---

## 3. Як випустити Fine-grained GitHub Token для адмін-панелі

Щоб публікувати, редагувати й видаляти матеріали прямо з `/admin` без ручних комітів:

1. Відкрийте **GitHub → Settings** (налаштування вашого акаунта, не репозиторію).
2. У лівому меню внизу перейдіть: **Developer settings → Personal access tokens → Fine-grained tokens**.
3. Натисніть **Generate new token**.
4. Заповніть параметри:
   - **Token name**: `atlet-admin-cms`
   - **Expiration**: виберіть комфортний термін дії (наприклад, 90 днів).
   - **Repository access**: обов’язково виберіть **Only select repositories** і вкажіть лише ваш репозиторій сайту.
   - **Permissions → Repository permissions → Contents**: виберіть **Read and write** (усі інші права залиште *No access*).
5. Натисніть **Generate token** та скопіюйте згенерований токен (`github_pat_...`).
6. Відкрийте `https://<ваш-сайт>/admin` → вкладка **«Налаштування GitHub»**, введіть `owner`, `repo`, `branch` (`main`) і вставте токен, після чого натисніть **«Зберегти»** та **«Перевірити підключення»**.

> **Безпека**: токен ніколи не зберігається у вихідному коді проєкту — він записується виключно в `localStorage` вашого браузера. На спільному пристрої завжди натискайте **«Забути токен / Вийти»**.

---

## 4. Керування контентом через `/admin` та вручну

### Через адмін-панель (`/admin`)
- **Статті блогу** (`src/content/blog/<slug>.md`): заголовок автоматично транслітерується з кирилиці в `slug`, автоматично рахується час читання (`readTime`), доступні панель швидкого форматування Markdown, живе спліт-прев’ю, вибір вбудованого калькулятора (`kbju | 1rm | split`) та налаштування партнерського блоку (`PartnerBlock`).
- **База знань** (`src/content/knowledge/<slug>.md`): підтримує типи `term`, `technique`, `mistakes`, а також структуровані списки цільових м’язів, типових помилок та альтернатив.
- **Програми** (`src/data/programs.json`): додавання, редагування та видалення тренувальних програм і тижневих сплітів.
- **Завантаження фотографій**: можна вставити URL або вибрати файл із комп’ютера — при публікації через GitHub зображення автоматично завантажиться в `public/images/blog/`, `public/images/knowledge/` або `public/images/programs/`.
- **Без токена**: натисніть **«Завантажити .md / .json»** або **«Скопіювати»** та додайте файл у репозиторій вручну.
- **Оновлення списку**: якщо токен підключено, кнопка **«Оновити список із GitHub»** підтягне найсвіжіші файли прямо з репозиторію ще до завершення перезбірки Actions.

### Вручну через файли репозиторію
- Нова стаття блогу: створіть файл `src/content/blog/<slug>.md` із YAML frontmatter (`title`, `slug`, `date`, `category`, `tags`, `readTime`, `excerpt`, `cover`, опціонально `widget`, `sponsor`).
- Новий матеріал Бази знань: створіть `src/content/knowledge/<slug>.md` (`title`, `slug`, `type`, `categoryLabel`, `summary`, `cover`, `tags`, `date`, опціонально `muscles`, `mistakes`, `alternatives`).
- Нова програма: додайте об’єкт у масив `src/data/programs.json`.
- Після `git push` у `main` сайт і SEO-сторінки оновляться автоматично.

---

## 5. Підключення Google AdSense та зауваження щодо `ads.txt`

1. У файлі `src/config/site.ts`:
   - Щоб приховати тестові рамки рекламних блоків до підключення AdSense, встановіть `showAdPlaceholders: false`.
   - Після схвалення сайту в AdSense встановіть `adsEnabled: true` та вкажіть свій `adsenseClientId: 'ca-pub-XXXXXXXXXXXXXXXX'`.
2. У файлі `index.html` розкоментуйте скрипт Google AdSense у секції `<head>` і підставте свій `ca-pub-...`.
3. У файлі `public/ads.txt` розкоментуйте рядок і вкажіть ваш Publisher ID.

> **Важливо щодо `ads.txt`**: краулер Google AdSense перевіряє `ads.txt` **виключно на кореневому рівні власного домену** (наприклад, `https://atlet.ua/ads.txt`). Якщо сайт розміщено в підпапці стандартного домену GitHub Pages (`https://username.github.io/atlet-site/ads.txt`), Google не зможе верифікувати `ads.txt` — для повноцінної монетизації AdSense підключіть власний домен.
