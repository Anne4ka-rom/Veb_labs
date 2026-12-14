import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="py-10 text-center">
            <h2 className="text-2xl font-medium mb-4">404 — Страница не найдена</h2>
            <p className="mb-4">Возможно, студент удалён или ссылка устарела.</p>
            <p className="mt-6">
                <Link href="/" className="inline-block bg-black text-white px-4 py-2 rounded-sm text-sm hover:bg-gray-800 transition-colors">
                    К списку студентов
                </Link>
            </p>
        </div>
    );
}