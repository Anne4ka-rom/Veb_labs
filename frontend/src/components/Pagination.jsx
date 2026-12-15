export default function Pagination({ page, totalPages, total, onPageChange, disabled = false }) {
    const pageNumbers = [];
    for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pageNumbers.push(p);

    return (
        <nav aria-label="Страницы таблицы" className={`pagination flex items-center justify-center flex-wrap gap-1 sm:gap-2 mt-6 ${total === 0 ? 'invisible' : ''}`}>
            <button aria-label="Предыдущая страница" disabled={disabled || page === 1} onClick={() => onPageChange(page - 1)} className="min-w-[2.5rem] px-3 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">←</button>
            {pageNumbers.map(p => (
                <button
                    key={p}
                    aria-current={p === page ? 'page' : undefined}
                    disabled={disabled}
                    onClick={() => onPageChange(p)}
                    className={`min-w-[2.5rem] px-3 py-2 border border-blue-200 rounded-md text-base transition-colors shadow-sm ${p === page ? 'bg-blue-900 text-white font-bold' : 'bg-white text-blue-900 hover:bg-blue-50'}`}
                >
                    {p}
                </button>
            ))}
            <button aria-label="Следующая страница" disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)} className="min-w-[2.5rem] px-3 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">→</button>
            <span className="w-full text-center sm:w-auto sm:ml-3 text-base text-gray-500 font-medium">Всего: {total}</span>
        </nav>
    );
}
