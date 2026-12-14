'use client';

import { useEffect, useRef, useState } from 'react';
import Pagination from '../components/Pagination';
import { JOURNAL_PAGE_SIZE } from '../lib/journal';
import Link from 'next/link';
import { getJournal } from '../lib/rtApi';

// Журнал действий администраторов. Данные — из Java-СУБД, live-обновление — через WS (AppShell).
export default function Journal({ initialData }) {
    const [data, setData] = useState(initialData || { content: [], total: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const currentPage = useRef(1);
    const requestId = useRef(0);

    const load = async (page = currentPage.current) => {
        currentPage.current = page;
        const id = ++requestId.current;
        setLoading(true);
        setError('');
        try {
            const result = await getJournal({ page: page - 1 });
            if (id === requestId.current) setData(result);
        } catch (e) {
            if (id === requestId.current) setError(e.message);
        } finally {
            if (id === requestId.current) setLoading(false);
        }
    };

    useEffect(() => {
        if (!initialData || !initialData.content) load();
        let timer;
        const handler = () => { clearTimeout(timer); timer = setTimeout(() => load(), 200); };
        window.addEventListener('student-event', handler);
        return () => { clearTimeout(timer); window.removeEventListener('student-event', handler); };
    }, []);

    if (error) return <div className="text-red-600 text-lg mt-10">{error}</div>;

    return (
        <div className="w-full">
            <h2 className="text-3xl font-bold text-blue-900 mb-2 drop-shadow-sm">Журнал действий</h2>

            <div className="w-full bg-white p-6 rounded-xl shadow-2xl mt-8">
                {loading ? (
                    <div className="text-center text-blue-900 font-medium py-10">Загрузка...</div>
                ) : !data || data.content?.length === 0 ? (
                    <div className="text-center text-gray-500 py-10">Журнал пуст</div>
                ) : (
                    <table className="w-full border-collapse text-base">
                        <thead>
                        <tr>
                            <th className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100">Время</th>
                            <th className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100">Действие</th>
                            <th className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100">Студент</th>
                            <th className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100">Кто изменил</th>
                        </tr>
                        </thead>
                        <tbody>
                        {data.content.map(row => (
                            <tr key={row.id} className="border-b border-blue-50 last:border-none hover:bg-blue-50/30 transition-colors">
                                <td className="p-4 text-center">{new Date(row.ts).toLocaleString('ru-RU')}</td>
                                <td className="p-4 text-center font-semibold text-blue-900">
                                    {row.label}
                                </td>
                                <td className="p-4 text-center">{row.studentName} ({row.studentIsu})</td>
                                <td className="p-4 text-center">{row.actorIsu}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>

            <Pagination
                page={currentPage.current}
                totalPages={Math.max(1, Math.ceil(data.total / JOURNAL_PAGE_SIZE))}
                total={data.total}
                onPageChange={load}
                disabled={loading}
            />
            <div className="mt-8 flex justify-center">
                <Link href="/" className="bg-white text-blue-900 border-2 border-blue-900 px-6 py-2.5 rounded-md text-base font-semibold hover:bg-blue-50 transition-colors shadow-sm">
                    Назад к студентам
                </Link>
            </div>
        </div>
    );
}