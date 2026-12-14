'use client';

import { AuthProvider } from '../src/context/AuthContext';

export function Providers({ children }) {
    return (
        <AuthProvider>
            {children}
        </AuthProvider>
    );
}
