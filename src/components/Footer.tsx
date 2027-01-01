import { Link } from 'react-router-dom';
import { BrandMark } from './Header';
import { AdSlot } from './AdSlot';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-[#242933] bg-[#0B0D10]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10">
          <AdSlot id="footer-banner" variant="footer" />
        </div>

        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#F3F4F6]">
                АТЛЕТ
              </span>
            </Link>
            <p className="text-sm font-medium text-[#D1D5DB]">
              Створи свою найкращу форму
            </p>
            <p className="text-xs leading-relaxed text-[#9CA3AF] max-w-sm">
              Незалежна редакційна платформа про доказовий бодібілдинг, силові цикли, біомеханіку вправ та раціональне спортивне харчування.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#F3F4F6]">
              Розділи
            </h2>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link to="/programs" className="hover:text-[#FF7038] transition-colors">
                  Програми тренувань
                </Link>
              </li>
              <li>
                <Link to="/knowledge" className="hover:text-[#FF7038] transition-colors">
                  База знань
                </Link>
              </li>
              <li>
                <Link to="/calculators" className="hover:text-[#FF7038] transition-colors">
                  Калькулятори
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-[#FF7038] transition-colors">
                  Блог і статті
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#F3F4F6]">
              Інформація
            </h2>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link to="/about" className="hover:text-[#FF7038] transition-colors">
                  Про проєкт
                </Link>
              </li>
              <li>
                <Link to="/contacts" className="hover:text-[#FF7038] transition-colors">
                  Контакти
                </Link>
              </li>
              <li>
                <Link to="/partnership" className="hover:text-[#FF7038] transition-colors">
                  Партнерство / Реклама
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#FF7038] transition-colors">
                  Політика конфіденційності
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-[#242933] pt-6 space-y-3">
          <p className="text-xs leading-relaxed text-[#6B7280]">
            Дисклеймер: уся інформація, тренувальні плани, статті та розрахунки калькуляторів на сайті АТЛЕТ мають виключно освітній та ознайомчий характер і не є медичною консультацією чи призначенням. Перед початком інтенсивних фізичних навантажень або зміною раціону проконсультуйтеся з лікарем.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#9CA3AF]">
            <span>© {year} АТЛЕТ. Усі права захищено.</span>
            <span>Українська редакція про силові тренування та науку</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
