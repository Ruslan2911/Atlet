import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';

export function ContactsPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Редакційне питання');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useSeo({
    title: 'Контакти',
    description: 'Зв’яжіться з редакцією АТЛЕТ щодо матеріалів, помилок на сайті або пропозицій співпраці.',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Будь ласка, заповніть ім’я, електронну пошту та текст повідомлення.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Введіть коректну адресу електронної пошти.');
      return;
    }

    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
        Контакти
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
        Маєте запитання щодо тренувальної програми, пропозицію теми для блогу чи запит на співпрацю? Напишіть редакції АТЛЕТ.
      </p>

      <div className="mt-8 rounded-xl border border-[#242933] bg-[#161A20] p-6 sm:p-8">
        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h2 className="font-display text-xl font-bold text-[#F3F4F6]">
              Повідомлення зафіксовано
            </h2>
            <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
              Дякуємо, {name}! Це статична клієнтська форма-демонстрація (сайт працює без власного бекенду). Для прямого зв’язку використовуйте редакційну пошту нижче.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="mt-2 rounded-lg border border-[#242933] bg-[#0E1013] px-4 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] cursor-pointer"
            >
              Надіслати ще одне повідомлення
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                  Ваше ім’я
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Олександр"
                  className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                  Email для відповіді
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Тема звернення
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              >
                <option value="Редакційне питання">Редакційне питання</option>
                <option value="Пропозиція теми">Пропозиція теми для статті</option>
                <option value="Партнерство / Реклама">Партнерство / Реклама</option>
                <option value="Технічна помилка">Повідомити про помилку на сайті</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Повідомлення
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Опишіть ваше питання або пропозицію..."
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Надіслати повідомлення</span>
            </button>
          </form>
        )}

        <div className="mt-8 border-t border-[#242933] pt-5 flex items-center gap-2.5 text-xs text-[#9CA3AF]">
          <Mail className="h-4 w-4 text-[#FF5A1F]" />
          <span>Редакційна пошта: <strong className="text-[#F3F4F6]">editorial@atlet-site.example</strong></span>
        </div>
      </div>
    </div>
  );
}
