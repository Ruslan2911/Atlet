import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';

export function AboutPage() {
  useSeo({
    title: 'Про проєкт АТЛЕТ',
    description:
      'Редакційні принципи платформи АТЛЕТ: доказова спортивна фізіологія, прозорі тренувальні програми та чесний розбір добавок українською мовою.',
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
        Про проєкт АТЛЕТ
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[#9CA3AF]">
        АТЛЕТ — це незалежна україномовна редакційна платформа для тих, хто хоче будувати сильне, функціональне та естетичне тіло на основі науки, а не маркетингових міфів.
      </p>

      <div className="mt-8 space-y-6 editorial-prose">
        <h2>Наші редакційні принципи</h2>
        <ul>
          <li>
            <strong>Доказовий підхід</strong>: рекомендації щодо тренувального об’єму, RIR, білка та добавок спираються на сучасні метааналізи й практику спортивної фізіології.
          </li>
          <li>
            <strong>Жодного перевантаження</strong>: чистий формат статей, зрозумілі таблиці сплітів та практичні калькулятори без нав’язливих спливаючих вікон.
          </li>
          <li>
            <strong>Чесна монетизація</strong>: будь-які партнерські блоки та промокоди завжди чітко маркуються позначкою «Партнерський матеріал» або «Реклама».
          </li>
        </ul>

        <h2>З чого почати</h2>
        <p>
          Якщо ви шукаєте готову структуру занять, скористайтеся конструктором спліту або перейдіть безпосередньо до каталогу програм. Для контролю харчування відкрийте калькулятор КБЖВ.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/programs"
          className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF7038]"
        >
          <span>Каталог програм</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/calculators?tab=split"
          className="inline-flex items-center gap-2 rounded-lg border border-[#242933] bg-[#161A20] px-5 py-2.5 text-sm font-semibold text-[#F3F4F6] hover:border-[#FF5A1F]"
        >
          <span>Конструктор спліту</span>
        </Link>
      </div>
    </article>
  );
}
