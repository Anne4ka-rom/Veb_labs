import '../src/style.css';

import { Providers } from './providers';

import AppShell from '../src/components/AppShell';

export const metadata = {
    title: 'Университет ITMO',
    description: 'Student management system'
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
