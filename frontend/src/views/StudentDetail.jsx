'use client';
import { invalidateStudents } from '../actions/students';

import React, { useState, useEffect, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../services/api';
import { firstValueFrom } from 'rxjs';
import { AuthContext } from '../context/AuthContext';

export default function StudentDetail({ isu, initialStudent = null }) {
    const router = useRouter();
    const [student, setStudent] = useState(initialStudent);
    const [error, setError] = useState('');
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (initialStudent) return;
        let cancelled = false;
        setStudent(null);
        setError('');
        firstValueFrom(api.get(`/students/${isu}`))
            .then(data => { if (!cancelled) setStudent(data); })
            .catch(err => { if (!cancelled) setError(err.message); });
        return () => { cancelled = true; };
    }, [isu, initialStudent]);

    const onDelete = async () => {
        if (!window.confirm(`Удалить студента ИСУ ${isu}?`)) return;
        setDeleting(true);
        try {
            await firstValueFrom(api.delete('/students/' + isu));
            await invalidateStudents(isu);
            router.push('/');
            router.refresh();
        } catch (err) {
            alert(err.message);
        } finally {
            setDeleting(false);
        }
    };

    if (error) return (
        <div className="max-w-xl mx-auto mt-20 snow-card pt-8">
            <p className="text-red-600 text-lg mb-4 text-center">{error}</p>
            <button className="w-full bg-blue-900 text-white px-6 py-2.5 rounded-md text-base font-semibold hover:bg-blue-800 transition-colors shadow-md" onClick={() => router.push('/')}>Назад</button>
        </div>
    );
    if (!student) return <div className="text-lg text-blue-900 text-center mt-20 font-medium">Загрузка...</div>;

    return (
        <div className="w-full">
            <h2 className="text-3xl font-bold text-blue-900 mb-2 drop-shadow-sm">{student.name}</h2>

            <div className="w-full max-w-3xl mt-8 snow-card pt-8">
                <div className="flex flex-col gap-4 mt-2">
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">ИСУ ID:</span>
                        <span className="text-lg">{student.isu}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Группа:</span>
                        <span className="text-lg">{student.num_group}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Общежитие:</span>
                        <span className="text-lg">{student.apart}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Комната:</span>
                        <span className="text-lg">{student.room}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Срок заселения:</span>
                        <span className="text-lg">{student.moveInDate}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Иностранный студент:</span>
                        <span className="text-lg">{student.foreignStudent ? 'Да' : 'Нет'}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Заметки:</span>
                        <span className="text-lg text-gray-700">{student.notes || '-'}</span>
                    </div>
                </div>

                {/* Кнопки меньше и в ряд (не на всю ширину) */}
                <div className="mt-8 flex flex-wrap gap-4 border-t border-blue-50 pt-6">
                    <button
                        className="bg-blue-900 text-white px-6 py-2 rounded-md text-base font-semibold hover:bg-blue-800 transition-colors shadow-md"
                        onClick={() => router.push('/student-form/' + student.isu)}
                    >
                        Редактировать
                    </button>
                    <button
                        className="border border-red-200 bg-white text-red-600 px-6 py-2 rounded-md text-base font-semibold hover:bg-red-50 transition-colors shadow-sm disabled:opacity-50"
                        onClick={onDelete}
                        disabled={deleting}
                    >
                        {deleting ? 'Удаление...' : 'Удалить'}
                    </button>
                    <button
                        className="bg-white text-blue-900 border-2 border-blue-900 px-6 py-2 rounded-md text-base font-semibold hover:bg-blue-50 transition-colors shadow-sm"
                        onClick={() => router.push('/')}
                    >
                        Назад
                    </button>
                </div>
            </div>
        </div>
    );
}