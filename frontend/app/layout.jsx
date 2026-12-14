import '../src/style.css';

import { Providers } from './providers';

import AppShell from '../src/components/AppShell';

export const metadata = {
    title: 'Университет ИТМО',
    description: 'Система управления студентами'
};

export default function RootLayout({ children }) {
    return (
        <html lang="ru">
        <body>
        <Providers>
            <AppShell>
                {children}
            </AppShell>
        </Providers>
        </body>
        </html>
    );
}
