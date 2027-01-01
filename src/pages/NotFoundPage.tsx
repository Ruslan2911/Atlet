import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';

export function NotFoundPage() {
  useSeo({
    title: '404 — Сторінку не знайдено',
    description: 'Запитана сторінка не існує або була переміщена.',
    noIndex: true,
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="font-display text-6xl sm:text-7xl font-black text-[#FF5A1F] tabular-nums">
        404
      </div>
      <h1 className="mt-4 font-display text-2xl sm:text-3xl font-extrabold text-[#F3F4F6]">
        Сторінку не знайдено
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">
        Можливо, посилання застаріло або матеріал було перенесено до іншого розділу. Поверніться на головну або скористайтеся пошуком у шапці.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF7038]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Повернутися на головну</span>
        </Link>
        <Link
          to="/programs"
          className="rounded-lg border border-[#242933] bg-[#161A20] px-5 py-2.5 text-sm font-semibold text-[#F3F4F6] hover:border-[#FF5A1F]"
        >
          Каталог програм
        </Link>
      </div>
    </div>
  );
}
