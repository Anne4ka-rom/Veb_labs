'use client';

import React, { createContext, useState, useEffect, useCallback } from 'react';
import { firstValueFrom } from 'rxjs';
import { api, sessionExpired$ } from '../services/api';

export const AuthContext = createContext(null);

const ROLE_RE = /^(ROLE_)?(ADMIN|USER)$/i;

const toRoleString = v => {
    const x = Array.isArray(v) ? v[0] : v;
    if (x && typeof x === 'object') return x.name ?? x.authority ?? x.role ?? '';
    return x ? String(x) : '';
};

const findRole = obj => {
    if (!obj || typeof obj !== 'object') return undefined;
    for (const [k, v] of Object.entries(obj)) {
        if (/role|authorit/i.test(k)) {
            const s = toRoleString(v);
            if (s) return s;
        }
    }
    for (const v of Object.values(obj)) {
        if (typeof v === 'string' && ROLE_RE.test(v)) return v;
    }
    return undefined;
};

const normalizeUser = (raw, fallback = {}) => {
    const src = raw?.user ?? raw ?? {};
    const roleStr = findRole(src) ?? fallback.role;
    const role = roleStr ? String(roleStr).replace(/^ROLE_/i, '').toUpperCase() : undefined;
    const isu = src.isu ?? src.username ?? src.sub ?? fallback.isu;
    return isu ? { isu: String(isu), role } : null;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === 'auth_user') {
                setUser(e.newValue ? JSON.parse(e.newValue) : null);
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    useEffect(() => {
        let cancelled = false;
        firstValueFrom(api.get('/auth/me'))
            .then(me => {
                if (!cancelled) {
                    const u = normalizeUser(me);
                    setUser(u);
                    if (u) localStorage.setItem('auth_user', JSON.stringify(u));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setUser(null);
                    localStorage.removeItem('auth_user');
                }
            })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        const sub = sessionExpired$.subscribe(() => {
            setUser(null);
            localStorage.removeItem('auth_user');
        });
        return () => sub.unsubscribe();
    }, []);

    const login = useCallback(async (loginResponse) => {
        try {
            const me = await firstValueFrom(api.get('/auth/me'));
            const u = normalizeUser(me, normalizeUser(loginResponse) || {});
            setUser(u);
            if (u) localStorage.setItem('auth_user', JSON.stringify(u));
        } catch (e) {
            const u = normalizeUser(loginResponse);
            setUser(u);
            if (u) localStorage.setItem('auth_user', JSON.stringify(u));
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await firstValueFrom(api.post('/auth/logout'));
        } catch (e) {}

        setUser(null);
        localStorage.removeItem('auth_user');
        window.location.href = '/login';
    }, []);

    const roleLabel = { ADMIN: 'Администратор', USER: 'Пользователь' }[user?.role] ?? 'Роль не определена';

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, roleLabel, isAdmin: user?.role === 'ADMIN' }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth() {
    return React.useContext(AuthContext);
}