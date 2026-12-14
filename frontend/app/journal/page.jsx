import { JOURNAL_PAGE_SIZE } from '../../src/lib/journal';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Journal from '../../src/views/Journal';

const API_BASE = process.env.INTERNAL_API_URL || 'http://java-service:8080/student-backend/api';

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

async function getJournal() {
    const cookieHeader = cookies().toString();
    try {
        const res = await fetch(`${process.env.NODE_SERVICE_URL || 'http://node-service:3001'}/api/journal?page=0&size=${JOURNAL_PAGE_SIZE}`, {
            headers: cookieHeader ? { Cookie: cookieHeader } : {},
            cache: 'no-store',
        });
        if (!res.ok) return null;
        return res.json();
    } catch { return null; }
}

export const metadata = { title: 'Журнал действий — Университет ИТМО' };

export default async function Page() {
    const me = await getMe();
    if (!me || (me.role !== 'ADMIN' && me.role !== 'ROLE_ADMIN')) {
        redirect('/');
    }

    const initial = await getJournal();
    return <Journal initialData={initial} />;
}