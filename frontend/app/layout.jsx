import '../src/style.css'; // импортируем глобальные стили - без этого классы вроде .btn и .main не будут работать ни на одной странице

import { Providers } from './providers'; // импортируем компонент провайдеров - там внутри оборачиваются rxjs-потоки и контекст авторизации

import AppShell from '../src/components/AppShell'; // импортируем каркас приложения с шапкой - он оборачивает содержимое всех страниц

export const metadata = { // экспортируем метаданные страницы - next вставит их в <head> документа
    title: 'Университет ITMO', // заголовок вкладки браузера по умолчанию
    description: 'Student management system' // описание страницы - участвует в seo и превью ссылок
};

export default function RootLayout({ children }) { // экспортируем корневой layout - обёртка всех страниц приложения, children - содержимое текущего маршрута
    return ( // начинаем разметку компонента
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
