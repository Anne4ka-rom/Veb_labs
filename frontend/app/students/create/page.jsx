import { cookies } from 'next/headers';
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

export const metadata = { title: 'Новый студент — Университет ИТМО' };

export default async function Page() {
    const me = await getMe();
    return <StudentForm />;
}