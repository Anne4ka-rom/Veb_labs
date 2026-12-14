'use client';

import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { BehaviorSubject, firstValueFrom, interval, merge } from 'rxjs';
import { debounceTime, switchMap, catchError, startWith, map } from 'rxjs/operators';
import { api } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { invalidateStudents } from '../actions/students';
import { exportCsv, importCsv } from '../lib/rtApi';

const PAGE_SIZE = 5;
const EMPTY_FILTERS = { name: '', isu: '', num_group: '', room: '', apart: '', foreignStudent: '' };
const COLUMNS = [
    { key: 'name', label: 'ФИО' },
    { key: 'num_group', label: 'Группа' },
    { key: 'isu', label: 'ИСУ ID' },
    { key: 'apart', label: 'Общежитие' },
    { key: 'room', label: 'Комната' }
];

const toPage = data => (Array.isArray(data)
    ? { content: data, total: data.length }
    : { content: data?.content ?? [], total: data?.total ?? data?.content?.length ?? 0 });

const POLLING_INTERVAL = 5000;

export default function StudentList({ initialData = null }) {
    const router = useRouter();
    const { isAdmin } = useContext(AuthContext);

    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    const [state, setState] = useState(() =>
        initialData
            ? { loading: false, data: toPage(initialData), error: null }
            : { loading: true, data: null, error: null }
    );

    const [page, setPage] = useState(1);
    const [sort, setSort] = useState({ key: null, dir: 'asc' });
    const [deleting, setDeleting] = useState(false);
    const fileInputRef = useRef(null);
    const [importing, setImporting] = useState(false);

    const query = useMemo(() => ({
        ...filters,
        page: page - 1,
        size: PAGE_SIZE,
        sort: sort.key || undefined,
        order: sort.key ? sort.dir : undefined
    }), [filters, page, sort]);

    const queryRef = useRef(new BehaviorSubject(query));

    useEffect(() => {
        queryRef.current.next(query);
    }, [query]);

    // Перезапрос по событию из AppShell (единый WebSocket)
    useEffect(() => {
        const handler = () => queryRef.current.next(queryRef.current.value);
        window.addEventListener('student-event', handler);
        return () => window.removeEventListener('student-event', handler);
    }, []);

    useEffect(() => {
        const poll$ = interval(POLLING_INTERVAL);

        const subscription = merge(queryRef.current, poll$).pipe(
            debounceTime(300),
            switchMap((source) => {
                const reqQuery = typeof source === 'number' ? queryRef.current.value : source;
                return api.get('/students', reqQuery).pipe(
                    map(data => ({ loading: false, data: toPage(data), error: null })),
                    catchError(e => {
                        console.error("Ошибка при опросе:", e);
                        return [{ loading: false, data: null, error: e.message }];
                    }),
                    startWith({ loading: true, data: null, error: null })
                );
            })
        ).subscribe(next => {
            setState(prev => (next.loading ? { ...prev, loading: true, error: null } : next));
        });

        return () => subscription.unsubscribe();
    }, []);

    const total = state.data?.total ?? 0;
    const students = state.data?.content ?? [];
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    useEffect(() => {
        if (!state.loading && state.data && page > totalPages) setPage(totalPages);
    }, [state.loading, state.data, page, totalPages]);

    const change = e => {
        const { id, value, type, checked } = e.target;
        let v = type === 'checkbox' ? (checked ? 'true' : '') : value;
        if (id === 'isu') v = value.replace(/\D/g, '').slice(0, 6);
        setFilters(p => ({ ...p, [id]: v }));
        setPage(1);
    };

    const clear = () => {
        setFilters(EMPTY_FILTERS);
        setPage(1);
    };

    const toggleSort = key => {
        setSort(p => (p.key === key ? { key, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
        setPage(1);
    };

    const del = async (e, isu) => {
        e.stopPropagation();
        if (deleting) return;
        if (!window.confirm('Удалить?')) return;
        setDeleting(true);
        try {
            await firstValueFrom(api.delete('/students/' + isu));
            await invalidateStudents(isu);
        } catch (err) {
            alert(err.message);
        } finally {
            setDeleting(false);
        }
    };

    const onExport = () => {
        exportCsv(students);
    };

    const onImportFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setImporting(true);
        try {
            const r = await importCsv(file);
            const lines = [`Импорт завершён.`, `Создано: ${r.created}`, `Конфликтов: ${r.conflicts}`, `Ошибок: ${r.failed}`];
            if (r.errors?.length) {
                lines.push('', 'Детали конфликтов:');
                for (const err of r.errors.slice(0, 10)) lines.push(`• ИСУ ${err.isu}: ${String(err.reason).slice(0, 200)}`);
            }
            alert(lines.join('\n'));
            queryRef.current.next(queryRef.current.value);
        } catch (err) {
            alert('Ошибка импорта: ' + (err.message || 'неизвестная'));
        } finally {
            setImporting(false);
        }
    };

    const pageNumbers = [];
    for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pageNumbers.push(p);

    return (
        <div className="w-full">
            <div className="flex flex-wrap justify-between items-center mb-5 gap-4">
                <h2 className="text-3xl font-bold text-blue-900 m-0 drop-shadow-sm">Система управления студентами</h2>

                <div className="flex items-center gap-2 relative">
                    <input
                        type="text"
                        id="name"
                        placeholder="Поиск студента"
                        value={filters.name}
                        onChange={change}
                        className="w-full max-w-[15rem] px-4 py-2 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-blue-900 bg-white shadow-sm"
                    />

                    {isAdmin && (
                        <>
                            <button
                                type="button"
                                onClick={onExport}
                                className="px-4 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 transition-colors whitespace-nowrap shadow-sm font-semibold"
                            >
                                Экспорт CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={importing}
                                className="px-4 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 transition-colors whitespace-nowrap shadow-sm font-semibold disabled:opacity-50"
                            >
                                {importing ? 'Импорт…' : 'Импорт CSV'}
                            </button>
                            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={onImportFile} hidden />
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        className="relative z-50 px-4 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 transition-colors whitespace-nowrap shadow-sm font-semibold"
                    >
                        Фильтры
                    </button>

                    <div className={`absolute top-[calc(100%+0.5rem)] right-0 w-72 bg-white border border-blue-100 rounded-lg z-50 p-5 shadow-2xl ${isFilterOpen ? 'block' : 'hidden'}`}>
                        <div className="font-bold text-lg mb-3 text-blue-900">Фильтры</div>
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-1">
                                <label htmlFor="isu" className="text-sm font-semibold">ИСУ ID</label>
                                <input type="text" id="isu" placeholder="6 цифр" maxLength="6" value={filters.isu} onChange={change} className="w-full px-3 py-2 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-1 focus:ring-blue-900" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label htmlFor="num_group" className="text-sm font-semibold">Группа</label>
                                <input type="text" id="num_group" placeholder="Англ. буква + 4 цифры" value={filters.num_group} onChange={change} className="w-full px-3 py-2 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-1 focus:ring-blue-900" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label htmlFor="apart" className="text-sm font-semibold">Общежитие</label>
                                <input type="number" id="apart" placeholder="1–8" min="1" max="8" value={filters.apart} onChange={change} className="w-full px-3 py-2 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-1 focus:ring-blue-900" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label htmlFor="room" className="text-sm font-semibold">Комната</label>
                                <input type="number" id="room" placeholder="1–1000" min="1" max="1000" value={filters.room} onChange={change} className="w-full px-3 py-2 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-1 focus:ring-blue-900" />
                            </div>
                            <div className="flex items-center gap-2 text-base mt-1">
                                <input type="checkbox" id="foreignStudent" checked={!!filters.foreignStudent} onChange={change} className="w-4 h-4 text-blue-900 rounded" />
                                <label htmlFor="foreignStudent" className="font-medium">Только иностранные</label>
                            </div>
                            <button type="button" onClick={clear} className="w-full mt-2 px-3 py-2 border border-blue-200 bg-blue-50 text-blue-900 rounded-md text-base hover:bg-blue-100 transition-colors font-semibold">Сбросить</button>
                        </div>
                    </div>
                </div>
            </div>

            {state.error && <div className="text-red-600 text-lg mb-4">{state.error}</div>}

            <div className="min-h-[360px]">
                {state.loading && !state.data ? (
                    <div className="w-full bg-white p-6 rounded-xl shadow-2xl animate-pulse">
                        <div className="w-full border-collapse text-base">
                            <div className="flex border-b-2 border-blue-100 bg-blue-50/50 p-4">
                                {COLUMNS.map(c => (
                                    <div key={c.key} className="flex-1 text-center font-bold text-blue-900">{c.label}</div>
                                ))}
                                {isAdmin && <div className="flex-1 text-center font-bold text-blue-900">Действия</div>}
                            </div>
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="flex border-b border-blue-50 p-4">
                                    <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>
                                    <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>
                                    <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>
                                    <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>
                                    <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>
                                    {isAdmin && <div className="flex-1 h-5 bg-gray-200 rounded mx-2"></div>}
                                </div>
                            ))}
                        </div>
                    </div>
                ) : state.data ? (
                    <>
                        <div className="w-full bg-white p-6 rounded-xl shadow-2xl relative">
                            <div className="overflow-x-auto w-full pt-4">
                                <table className="w-full border-collapse text-base">
                                    <thead>
                                    <tr>
                                        {COLUMNS.map(c => (
                                            <th
                                                key={c.key}
                                                onClick={() => toggleSort(c.key)}
                                                className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100 cursor-pointer select-none hover:bg-blue-100/50 transition-colors"
                                            >
                                                {c.label}{sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                                            </th>
                                        ))}
                                        {isAdmin && <th className="p-4 text-center font-bold bg-blue-50/50 text-blue-900 border-b-2 border-blue-100">Действия</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {students.length === 0 && (
                                        <tr><td colSpan={isAdmin ? 6 : 5} className="p-4 text-center text-gray-500">Студенты не найдены</td></tr>
                                    )}
                                    {students.map(s => (
                                        <tr key={s.isu} onClick={() => router.push('/students/' + s.isu)} className="cursor-pointer hover:bg-blue-50/30 transition-colors border-b border-blue-50 last:border-none">
                                            <td className="p-4 text-center font-medium">{s.name}</td>
                                            <td className="p-4 text-center text-gray-700">{s.num_group}</td>
                                            <td className="p-4 text-center text-gray-700">{s.isu}</td>
                                            <td className="p-4 text-center text-gray-700">{s.apart}</td>
                                            <td className="p-4 text-center text-gray-700">{s.room}</td>
                                            {isAdmin && (
                                                <td className="p-4 text-center">
                                                    <button
                                                        onClick={e => { e.stopPropagation(); router.push('/student-form/' + s.isu); }}
                                                        className="px-3 py-1.5 mr-2 border border-blue-200 bg-white text-blue-900 rounded-md text-sm hover:bg-blue-50 transition-colors shadow-sm font-medium"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        disabled={deleting}
                                                        onClick={e => del(e, s.isu)}
                                                        className="px-3 py-1.5 border border-red-200 bg-white text-red-600 rounded-md text-sm hover:bg-red-50 disabled:opacity-50 transition-colors shadow-sm font-medium"
                                                    >
                                                        Удалить
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className={`flex items-center justify-center flex-wrap gap-2 mt-6 ${total === 0 ? 'invisible' : ''}`}>
                            <button disabled={page === 1} onClick={() => setPage(page - 1)} className="min-w-[2.5rem] px-3 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">←</button>
                            {pageNumbers.map(p => (
                                <button
                                    key={p}
                                    onClick={() => setPage(p)}
                                    className={`min-w-[2.5rem] px-3 py-2 border border-blue-200 rounded-md text-base transition-colors shadow-sm ${p === page ? 'bg-blue-900 text-white font-bold' : 'bg-white text-blue-900 hover:bg-blue-50'}`}
                                >
                                    {p}
                                </button>
                            ))}
                            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="min-w-[2.5rem] px-3 py-2 border border-blue-200 bg-white text-blue-900 rounded-md text-base hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">→</button>
                            <span className="ml-3 text-base text-gray-500 font-medium">Всего: {total}</span>
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    );
}