'use client';

import { useEffect } from 'react';

export default function RealtimeToast({ event, onClose }) {
    useEffect(() => {
        const timer = setTimeout(onClose, 5000);
        return () => clearTimeout(timer);
    }, [onClose]);

    if (!event) return null;

    const actionText = event.action === 'created' ? 'добавил' : event.action === 'updated' ? 'изменил' : 'удалил';

    return (
        <div className="fixed bottom-3 inset-x-3 sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-md break-words bg-blue-900 text-white px-6 py-4 rounded-lg shadow-2xl z-[100] animate-slide-in flex flex-col gap-1 border border-blue-700">
            <div className="flex justify-between items-center">
                <span className="font-bold text-lg">Событие в системе</span>
                <button onClick={onClose} className="text-blue-300 hover:text-white ml-4 text-sm font-bold">✕</button>
            </div>
            <span className="text-blue-50">Админ <b>{event.actorIsu}</b> {actionText} студента <b>{event.name}</b> (ИСУ {event.isu}).</span>
        </div>
    );
}