import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';

export function PartnershipPage() {
  useSeo({
    title: 'Партнерство та реклама',
    description:
      'Формати нативних інтеграцій, партнерських блоків і медійного розміщення на платформі АТЛЕТ.',
  });

  const formats = [
    {
      title: 'Нативний партнерський блок у статтях',
      desc: 'Акуратна редакційна інтеграція (PartnerBlock) з описом продукту, унікальним промокодом для читачів та прозорим маркуванням «Партнерський матеріал».',
    },
    {
      title: 'Медійні слоти (AdSlot)',
      desc: 'Три стримані рекламні позиції без агресивних спливаючих вікон: банер між секціями на головній, слот усередині статті та блок у футері.',
    },
    {
      title: 'Спецпроєкти та експертні розбори',
      desc: 'Глибокі аналітичні матеріали про спортивне обладнання, сертифіковане харчування або наукові дослідження з обов’язковою редакційною перевіркою фактів.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
        Партнерство та реклама
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
        Ми співпрацюємо з брендами спортивного харчування, обладнання, фітнес-клубів та освітніх проєктів, які поділяють принцип доказовості й прозорості перед аудиторією.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {formats.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-[#242933] bg-[#161A20] p-6 space-y-2.5"
          >
            <h2 className="font-display text-base font-bold text-[#F3F4F6]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">{item.desc}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-[#242933] bg-[#161A20] p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F3F4F6]">
          Редакційні стандарти реклами
        </h2>
        <ul className="space-y-2.5 text-sm text-[#D1D5DB]">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <span>Ми не рекламуємо заборонені фармакологічні препарати, «чарівні жироспалювачі» та непідтверджені медичні обіцянки.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <span>Усі комерційні посилання мають атрибут rel=&quot;sponsored&quot; та відкриту позначку для читачів.</span>
          </li>
        </ul>

        <div className="pt-2">
          <Link
            to="/contacts"
            className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF7038]"
          >
            <span>Обговорити співпрацю</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
