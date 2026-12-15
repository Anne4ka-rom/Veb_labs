# Лабораторная № 6 — WebSocket

Система управления студентами. Для локального запуска нужны Docker и Docker Compose v2.

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f java-service
```

Дождитесь сообщения WildFly о развёртывании `student-backend.war`. Откройте страницу входа на порту 80 по пути `/login`. В подготовленной облачной среде используйте `docker compose up -d --no-build` после выполнения скрипта установки. Nginx обновляет адреса сервисов через DNS Docker. Пока WildFly запускается, запросы к Java API могут временно возвращать 502.

PostgreSQL создаёт учебные записи при первом запуске с пустым томом. Регистрация доступна студенту с существующим ИСУ без аккаунта и выдаёт роль USER. Для демонстрации управления студентами используйте учебную учётную запись ADMIN. Не используйте учебные настройки и ключи в публичном развёртывании.

### Windows — ошибка запуска WildFly

Если в логах есть `setup-wildfly.sh: line 2: set: ... invalid option`, обновите код и пересоберите образы из папки с `docker-compose.yml`.

```powershell
git pull --ff-only origin main
docker compose build --pull nginx
docker compose up -d --build
docker compose ps
```

Git сохраняет скрипты с окончаниями строк LF, а при сборке Docker дополнительно удаляет символы CR из старых копий. Для динамического разрешения имён нужен Nginx версии 1.27.3 или новее. Удалять том PostgreSQL не требуется.

## Архитектура

| Маршрут Nginx | Получатель | Назначение |
| --- | --- | --- |
| `/`, `/students/[id]`, `/profile`, `/journal` | Next.js | SSR, middleware и интерфейс |
| `/student-backend/api/auth/*`, `/student-backend/api/students` | Java, WildFly | JWT в HttpOnly cookie, роли, проверка данных и CRUD |
| `/rt/api/journal` | Node.js | Журнал ADMIN с параметрами page, size, isu, action |
| `/rt/api/students/export`, `/rt/api/students/import` | Node.js | GET полного списка и POST файла CSV для ADMIN |
| `/ws` | Node.js | Уведомления для ADMIN через HTTP Upgrade |

Java в одной транзакции меняет студента и сохраняет событие в PostgreSQL. После фиксации Java отправляет его по HTTP/1.1 на внутренний `POST /internal/events`. Node.js проверяет служебный запрос, формирует запись журнала и отправляет сообщение всем подключённым администраторам. Для чтения истории Node.js получает сохранённые события через внутренний Java API `/events`. Клиенты не имеют прямого доступа к этим двум маршрутам через Nginx.

Сообщения имеют тип `student_event` и поля `id`, `action` (created, updated, deleted), `isu`, `name`, `actorIsu`, `ts`. Сервер проверяет Origin и роль через Java, отправляет ping каждые 25 секунд и закрывает соединение при истечении JWT. Клиент переподключается с задержкой до 15 секунд и обновляет список и журнал. Пропущенные всплывающие уведомления не воспроизводятся, история остаётся в журнале.

## Проверка вручную

1. Откройте список и журнал в двух вкладках под ADMIN.
2. Создайте студента, измените комнату, затем удалите запись. Обе вкладки должны получить уведомления без перезагрузки.
3. Экспортируйте список и импортируйте тот же файл. Уже существующие ИСУ попадут в конфликты без перезаписи данных.
4. Перезапустите Node.js командой `docker compose restart node-service`. Проверьте историю после переподключения.

Формат CSV — UTF-8, до 5 МБ, разделитель запятая, первая строка обязательна.

```csv
isu,name,num_group,apart,room,moveInDate,foreignStudent,notes
823456,Иван Иванов,A3124,1,55,2025-01-01,false,"Пример, с запятой"
```

Строки импорта обрабатываются отдельно. Ошибки строк и дубли не отменяют уже добавленных студентов. Автоматической перезаписи по ИСУ нет.

## Тесты

Модульные тесты используют встроенный в Node.js тестовый раннер.

```sh
node --test node-service/test/*.test.js
```

Интеграционный тест запускается из корня проекта после сборки образов с именами `veb_labs-*`. Нужны Docker Compose 2.24.4+, Python 3 и пакет `websockets` версии 15 или 16. Тест использует отдельный проект, временную БД в памяти и порт 18086. Если папка проекта называется иначе, соберите образы командой `docker compose -p veb_labs build`.

```sh
docker compose -p lab6check -f docker-compose.yml -f tests/compose.yml up -d --no-build --wait
# Дождитесь готовности WildFly. Без входа API возвращает 401.
until [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18086/student-backend/api/auth/me)" = 401 ]; do sleep 2; done
python3 tests/lab6.py
docker compose -p lab6check -f docker-compose.yml -f tests/compose.yml down
```
