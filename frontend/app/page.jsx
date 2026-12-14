import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import StudentList from '../src/views/StudentList';

const API_BASE = process.env.INTERNAL_API_URL || 'http://localhost:8080/student-backend/api';

export const dynamic = 'force-dynamic';

async function getInitialStudents() {
    const cookieHeader = cookies().toString();
    try {
        const res = await fetch(`${API_BASE}/students?page=0&size=5`, {
            headers: cookieHeader ? { Cookie: cookieHeader } : {},
            next: { tags: ['students'] },
            cache: 'force-cache',
        });
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

export const metadata = { title: 'Студенты — Университет ИТМО' };

export default async function Page() {
    const cookieStore = cookies();
    const token = cookieStore.get('accessToken');
    if (!token) redirect('/login');

    const initialData = await getInitialStudents();
    return <StudentList initialData={initialData} />;
}