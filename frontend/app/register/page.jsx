import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Register from '../../src/views/Register';

export const metadata = { title: 'Регистрация — Университет ИТМО' };

export default async function Page() {
    const cookieStore = cookies();
    const token = cookieStore.get('accessToken');

    if (token) {
        redirect('/');
    }

    return <Register />;
}