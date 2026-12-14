import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Login from '../../src/views/Login';

export const metadata = { title: 'Вход — Университет ИТМО' };

export default async function Page() {
    const cookieStore = cookies();
    const token = cookieStore.get('accessToken');

    if (token) {
        redirect('/');
    }

    return <Login />;
}