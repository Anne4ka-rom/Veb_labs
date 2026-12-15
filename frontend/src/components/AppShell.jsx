'use client';

import React, { useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthContext } from '../context/AuthContext';
import { connectWs } from '../lib/wsClient';
import RealtimeToast from './RealtimeToast';

export default function AppShell({ children }) {
    const { user, roleLabel, logout, isAdmin } = useContext(AuthContext);
    const pathname = usePathname();
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (!isAdmin) return;
        const stop = connectWs((msg) => {
            if (msg.type !== 'student_event') return;
            window.dispatchEvent(new CustomEvent('student-event', { detail: msg }));
            setToast({ ...msg, _key: msg.id });
        });
        return stop;
    }, [isAdmin, user?.isu]);

    const handleLogout = async (e) => {
        e.preventDefault();
        await logout();
        window.location.href = '/login';
    };

    const isAuthPage = pathname === '/login' || pathname === '/register';

    return (
        <div className="w-full max-w-6xl mx-auto px-5 flex-grow relative z-10">
            {!isAuthPage && (
                <header className="py-8 flex flex-wrap items-center justify-center xl:justify-between border-b border-blue-200/50 gap-5 relative mb-8">
                    <div className="absolute -top-4 left-0 w-full h-8 pointer-events-none flex justify-between items-start z-50 px-2">
                        {[...Array(15)].map((_, i) => (
                            <div key={i} className="relative flex flex-col items-center">
                                <div className="w-1 h-4 bg-green-700/50"></div>
                                <div className={`w-4 h-5 rounded-full shadow-[0_0_10px_rgba(255,255,0,0.8)] animate-pulse ${
                                    i % 3 === 0 ? 'bg-red-500 shadow-red-500/50' :
                                        i % 3 === 1 ? 'bg-yellow-400 shadow-yellow-400/50' :
                                            'bg-blue-500 shadow-blue-500/50'
                                }`} style={{ animationDelay: `${i * 0.15}s` }}></div>
                            </div>
                        ))}
                    </div>

                    <span className="uppercase text-lg sm:text-3xl font-bold tracking-wide flex items-center gap-2 relative text-blue-900 drop-shadow-sm z-10">
                        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute -top-8 -left-6 transform -rotate-12">
                            <path d="M12 2L2 22h20L12 2z" fill="#d32f2f"/>
                            <path d="M12 2L2 22h20L12 2z" fill="url(#paint0_linear)"/>
                            <circle cx="12" cy="2" r="3" fill="#fff"/>
                            <path d="M2 22h20v2H2z" fill="#fff"/>
                            <defs>
                                <linearGradient id="paint0_linear" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#ff5252"/>
                                    <stop offset="1" stopColor="#b71c1c"/>
                                </linearGradient>
                            </defs>
                        </svg>
                        Университет ИТМО
                    </span>

                    <nav className="max-w-full z-10 bg-white/40 px-3 sm:px-4 py-2 rounded-xl md:rounded-full backdrop-blur-sm">
                        <ul className="flex flex-wrap justify-center items-center gap-x-4 sm:gap-x-6 gap-y-2 text-center list-none m-0 p-0">
                            {user && (
                                <li className="w-full md:w-auto text-base text-blue-900 font-medium">
                                    ИСУ: <Link href="/profile" className="font-bold underline hover:text-blue-600">{user.isu}</Link> ({roleLabel})
                                </li>
                            )}

                            {isAdmin && (
                                <>
                                    <li className="whitespace-nowrap">
                                        <Link href="/journal" className="text-base font-bold text-blue-900 hover:text-blue-600 transition-colors">
                                            Журнал
                                        </Link>
                                    </li>
                                    <li className="whitespace-nowrap">
                                        <Link href="/student-form" className="text-base font-bold text-blue-900 hover:text-blue-600 transition-colors">
                                            Добавить студента
                                        </Link>
                                    </li>
                                </>
                            )}

                            <li>
                                <a href="#" onClick={handleLogout} className="text-base font-bold text-blue-900 hover:text-blue-600 transition-colors">
                                    Выйти
                                </a>
                            </li>
                        </ul>
                    </nav>
                </header>
            )}
            <div className="pb-12">{children}</div>

            {toast && (
                <RealtimeToast
                    key={toast._key}
                    event={toast}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
}