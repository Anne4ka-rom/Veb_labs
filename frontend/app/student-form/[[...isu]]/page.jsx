import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import StudentForm from '../../../src/views/StudentForm';

const API_BASE = process.env.INTERNAL_API_URL || 'http://localhost:8080/student-backend/api';

export const dynamic = 'force-dynamic';

async function getMe() {
    const cookieHeader = cookies().toString();
    try {
        const res = await fetch(`${API_BASE}/auth/me`, {
            headers: cookieHeader ? { Cookie: cookieHeader } : {},
            cache: 'no-store',
        });
        if (!res.ok) return null;
        return res.json();
    } catch { return null; }
}

export const metadata = { title: 'Студент — Университет ИТМО' };

export default async function Page({ params }) {
    const me = await getMe();
    if (!me || (me.role !== 'ADMIN' && me.role !== 'ROLE_ADMIN')) redirect('/');

    // params.isu — строка, потому что сегмент [isu] не catch-all
    return <StudentForm isu={params.isu} />;
}