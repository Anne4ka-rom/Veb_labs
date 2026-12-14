'use client';

export default function Error({ error, reset }) {
    return (
        <div className="py-10">
            <h2 className="text-2xl font-medium mb-4">Что-то пошло не так</h2>
            <p className="text-red-700 mb-4">{/[А-Яа-яЁё]/.test(error?.message) ? error.message : 'Не удалось загрузить страницу. Попробуйте ещё раз.'}</p>
            <button className="bg-black text-white px-4 py-2 rounded-sm text-sm hover:bg-gray-800 transition-colors" onClick={() => reset()}>
                Повторить
            </button>
        </div>
    );
}