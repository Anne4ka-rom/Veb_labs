'use client';

import React, { useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '../context/AuthContext';
import Link from 'next/link';

export default function Profile() {
    const { user, roleLabel, loading } = useContext(AuthContext);
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) router.replace('/login');
    }, [loading, user, router]);

    if (loading) return <div className="text-lg text-blue-900 text-center mt-20 font-medium">Загрузка…</div>;
    if (!user) return null;

    return (
        <div className="w-full">
            <h2 className="text-3xl font-bold text-blue-900 mb-2 drop-shadow-sm">Профиль пользователя</h2>
            <div className="w-full max-w-3xl mt-8 snow-card pt-8">
                <div className="flex flex-col gap-4 mt-2">
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">ИСУ:</span>
                        <span className="text-lg">{user.isu}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-4 border-b border-blue-50 pb-3">
                        <span className="min-w-[12rem] font-bold text-blue-900">Роль:</span>
                        <span className="text-lg">{roleLabel}</span>
                    </div>
                </div>
                <div className="mt-8">
                    <Link href="/" className="block w-full bg-blue-900 text-white px-6 py-2.5 rounded-md text-base font-semibold hover:bg-blue-800 transition-colors shadow-md text-center">
                        К списку студентов
                    </Link>
                </div>
            </div>
        </div>
    );
}