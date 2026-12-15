'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '../services/api';
import { firstValueFrom } from 'rxjs';
import { invalidateStudents } from '../actions/students';

const ISU_RE = /^[1-9][0-9]{5}$/;
const GROUP_RE = /^[A-Z][34][1-4][0-9]{2}$/;
const NAME_RE = /^[A-Za-zА-Яа-яЁё]+([ -][A-Za-zА-Яа-яЁё]+)+$/;
const GROUP_POSITIONS = [/[A-Z]/, /[34]/, /[1-4]/, /[0-9]/, /[0-9]/];

const sanitizeGroup = raw => {
    let out = '';
    for (const ch of raw.toUpperCase()) {
        if (out.length >= GROUP_POSITIONS.length) break;
        if (GROUP_POSITIONS[out.length].test(ch)) out += ch;
    }
    return out;
};

const MIN_DATE = '1990-01-01';
const MAX_DATE = '2027-01-01';

export default function StudentForm({ isu }) {
    const router = useRouter();
    const edit = !!isu;

    const [f, setF] = useState({
        isu: '', name: '', num_group: '', apart: 1, build: 1, room: 1, moveInDate: '', foreignStudent: false, notes: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(edit);

    useEffect(() => {
        if (!edit) return;
        let cancelled = false;
        setLoadingData(true);
        firstValueFrom(api.get('/students/' + isu))
            .then(data => { if (!cancelled) setF({ ...data, notes: data.notes ?? '' }); })
            .catch(e => { if (!cancelled) setError(e.message); })
            .finally(() => { if (!cancelled) setLoadingData(false); });
        return () => { cancelled = true; };
    }, [edit, isu]);

    const change = e => {
        const { id, value, type, checked } = e.target;
        let v = type === 'checkbox' ? checked : value;
        if (id === 'isu') v = value.replace(/\D/g, '').slice(0, 6);
        if (id === 'num_group') v = sanitizeGroup(value);
        setF(p => ({ ...p, [id]: v }));
    };

    const validate = () => {
        if (!ISU_RE.test(f.isu)) return 'ИСУ: 6 цифр, первая не 0';
        if (!NAME_RE.test(f.name.trim())) return 'ФИО: минимум 2 слова, только буквы';
        if (!GROUP_RE.test(f.num_group)) return 'Группа: формат A3124';
        const apart = Number(f.apart);
        if (!Number.isInteger(apart) || apart < 1 || apart > 8) return 'Общежитие: число от 1 до 8';
        const room = Number(f.room);
        if (!Number.isInteger(room) || room < 1 || room > 1000) return 'Комната: число от 1 до 1000';
        if (!f.moveInDate || f.moveInDate < MIN_DATE || f.moveInDate > MAX_DATE) return 'Дата заселения: от 01.01.1990 до 01.01.2027';
        return '';
    };

    const submit = async e => {
        e.preventDefault();
        if (loading) return;

        const problem = validate();
        if (problem) return setError(problem);

        setLoading(true);
        setError('');

        const dataToSend = {
            ...f,
            name: f.name.trim(),
            apart: String(f.apart),
            room: String(f.room),
            build: String(f.build || 1),
            foreignStudent: !!f.foreignStudent
        };

        try {
            if (edit) {
                await firstValueFrom(api.put('/students/' + isu, dataToSend));
            } else {
                await firstValueFrom(api.post('/students', dataToSend));
            }

            try {
                await invalidateStudents(isu);
            } catch (cacheErr) {
                console.warn('Ошибка кэша:', cacheErr);
            }

            router.push('/');
            router.refresh();
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    if (loadingData) return <div className="text-lg text-blue-900 text-center mt-20 font-medium">Загрузка...</div>;

    const inputClass = "w-full px-4 py-2.5 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-blue-900 bg-white shadow-sm";

    return (
        <div className="w-full">
            <h2 className="text-3xl font-bold text-blue-900 mb-2 drop-shadow-sm">{edit ? 'Редактировать' : 'Добавить'} студента</h2>
            <form onSubmit={submit} className="w-full max-w-3xl mt-8 snow-card pt-8">
                {error && <div className="text-red-600 text-base mb-4 font-semibold bg-red-50 p-3 rounded-md">{error}</div>}

                <div className="flex flex-col gap-5 mt-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-blue-950">ИСУ:</label>
                        <input id="isu" value={f.isu} onChange={change} readOnly={edit} required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength="6" className={`${inputClass} ${edit ? 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200' : ''}`} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-blue-950">ФИО:</label>
                        <input id="name" value={f.name} onChange={change} required pattern="[A-Za-zА-Яа-яЁё]+(( |-)[A-Za-zА-Яа-яЁё]+)+" className={inputClass} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-blue-950">Группа:</label>
                        <input id="num_group" value={f.num_group} onChange={change} required maxLength="5" placeholder="A3124" pattern="[A-Z][34][1-4][0-9]{2}" className={inputClass} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-blue-950">Общежитие:</label>
                            <input type="number" id="apart" value={f.apart} onChange={change} min="1" max="8" required className={inputClass} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-blue-950">Комната:</label>
                            <input type="number" id="room" value={f.room} onChange={change} min="1" max="1000" required className={inputClass} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-blue-950">Дата заселения:</label>
                        <input type="date" id="moveInDate" value={f.moveInDate} onChange={change} min={MIN_DATE} max={MAX_DATE} required className={inputClass} />
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                        <input type="checkbox" id="foreignStudent" checked={!!f.foreignStudent} onChange={change} className="w-5 h-5 text-blue-900 rounded" />
                        <label htmlFor="foreignStudent" className="text-base font-medium">Иностранный студент</label>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-blue-950">Заметки:</label>
                        <textarea id="notes" value={f.notes || ''} onChange={change} className={`${inputClass} min-h-[8rem] resize-y`} />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mt-8 pt-6 border-t border-blue-50">
                    <button type="submit" disabled={loading} className="bg-blue-900 text-white px-6 py-2.5 rounded-md text-base font-semibold hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md">
                        {loading ? 'Сохранение...' : 'Сохранить'}
                    </button>
                    <Link href="/" className="bg-white text-blue-900 border-2 border-blue-900 px-6 py-2.5 rounded-md text-base font-semibold hover:bg-blue-50 transition-colors shadow-sm flex items-center justify-center">
                        Назад
                    </Link>
                </div>
            </form>
        </div>
    );
}