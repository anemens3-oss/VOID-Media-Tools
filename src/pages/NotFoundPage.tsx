import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSeo } from '@/lib/seo';

export function NotFoundPage() {
  useSeo({
    title: 'Страница не найдена (404)',
    description: 'Запрошенная страница не найдена на сайте VOID Media Tools.',
    noindex: true,
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-28 text-center">
      <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[#4C8DFF]">
        404
      </p>
      <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
        Страница не найдена
      </h1>
      <p className="mt-3 text-sm text-[#969DA8]">
        Запрошенный адрес не существует или был перемещён.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F6F8] px-5 text-sm font-medium text-[#08090B] hover:bg-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Вернуться на главную
      </Link>
    </div>
  );
}
