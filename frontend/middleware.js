import { NextResponse } from 'next/server';

export async function middleware(req) {
    const login = () => NextResponse.redirect(new URL('/login', req.url));
    const token = req.cookies.get('accessToken');
    if (!token) return login();
    const base = process.env.INTERNAL_API_URL || 'http://java-service:8080/student-backend/api';
    try {
        const res = await fetch(base + '/auth/me', {
            headers: { Cookie: 'accessToken=' + token.value },
            cache: 'no-store',
        });
        if (res.status === 401) return login();
        if (!res.ok) throw new Error();
        const { role } = await res.json();
        if (role !== 'ADMIN' && /^\/(journal|student-form|students\/create)(\/|$)/.test(req.nextUrl.pathname)) {
            return NextResponse.redirect(new URL('/', req.url));
        }
        return NextResponse.next();
    } catch {
        return new NextResponse('Сервис авторизации недоступен', { status: 503 });
    }
}

export const config = {
    matcher: ['/', '/students/:path*', '/student-form/:path*', '/profile/:path*', '/journal/:path*'],
};
