import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import StudentDetail from '../../../src/views/StudentDetail';

const API_BASE = process.env.INTERNAL_API_URL || 'http://localhost:8080/student-backend/api';

export const dynamic = 'force-dynamic';

async function getStudent(id) {
    if (!/^[1-9][0-9]{5}$/.test(id)) return null;
    const cookieHeader = cookies().toString();
    try {
        const res = await fetch(`${API_BASE}/students/${id}`, {
            headers: cookieHeader ? { Cookie: cookieHeader } : {},
            cache: 'no-store',
        });
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }) {
    const s = await getStudent(params.id);
    return {
        title: s ? `${s.name} (ИСУ ${s.isu}) — Университет ИТМО` : 'Студент не найден',
    };
}

export default async function Page({ params }) {
    const student = await getStudent(params.id);
    if (!student) notFound();
    return <StudentDetail isu={params.id} initialStudent={student} />;
}