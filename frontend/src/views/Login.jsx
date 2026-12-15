'use client';

import React, { useState, useContext } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthContext } from '../context/AuthContext';
import { api } from '../services/api';
import { firstValueFrom } from 'rxjs';

export default function Login() {
    const [isu, setIsu] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useContext(AuthContext);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;
        if (isu.length !== 6) return setError('ИСУ должен состоять из 6 цифр');
        if (!password) return setError('Введите пароль');

        setLoading(true);
        setError('');

        try {
            const res = await firstValueFrom(api.post('/auth/login', { isu, password }));

            await login({ isu, ...(res || {}) });

            router.push('/');
            router.refresh();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[75vh] flex items-center justify-center pt-10 pb-20">
            <div className="w-full max-w-md snow-card sm:mt-10 sm:pt-8">
                <h2 className="text-3xl font-bold mb-6 text-blue-900 flex items-center gap-2 justify-center">
                    Вход <span className="text-2xl animate-pulse">❄️</span>
                </h2>

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    <div className="text-red-600 text-sm min-h-[1.25rem] text-center font-medium">{error}</div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-sm text-blue-950">ИСУ:</label>
                        <input type="text" value={isu} onChange={e => setIsu(e.target.value.replace(/\D/g, '').slice(0, 6))} required className="w-full px-4 py-2.5 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-blue-900 bg-blue-50/30" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-sm text-blue-950">Пароль:</label>
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full px-4 py-2.5 border border-blue-200 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-blue-900 bg-blue-50/30" />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 mt-4 text-center">
                        <button type="submit" disabled={loading} className="flex-1 bg-blue-900 text-white px-4 py-2.5 rounded-md text-base font-semibold hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md">
                            {loading ? 'Вход...' : 'Войти'}
                        </button>
                        <Link href="/register" className="flex-1 bg-white text-blue-900 border-2 border-blue-900 px-4 py-2.5 rounded-md text-base font-semibold hover:bg-blue-50 transition-colors shadow-sm flex items-center justify-center">
                            Регистрация
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}