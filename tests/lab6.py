"""Интеграционный тест для временного стенда lab6check."""
import csv
import http.client
import io
import json
import secrets
import subprocess
import time
from websockets.sync.client import connect
from websockets.exceptions import InvalidStatus

HOST = '127.0.0.1:18086'
API = '/student-backend/api'
RT = '/rt/api'
ORIGIN = 'http://' + HOST


def sql(query):
    return subprocess.check_output(['docker', 'exec', 'lab6check-db-1', 'psql',
                                    '-U', 'students', '-Atc', query], text=True).strip()


def request(path, status=200, cookie='', data=None, method=None):
    conn = http.client.HTTPConnection(HOST, timeout=15)
    headers = {'Cookie': cookie}
    if isinstance(data, dict):
        headers['Content-Type'] = 'application/json'
        data = json.dumps(data)
    elif data is not None:
        headers['Content-Type'] = 'text/csv'
        data = data.encode()
    conn.request(method or ('POST' if data is not None else 'GET'), path, data, headers)
    res = conn.getresponse()
    body = res.read().decode('utf-8-sig')
    conn.close()
    assert res.status == status, f"{path} — ожидался код {status}, получен {res.status}. Ответ: {body[:160]}"
    if path.endswith('/login') and data and status == 200:
        return '; '.join(v.split(';')[0] for v in res.headers.get_all('Set-Cookie'))
    return json.loads(body) if 'application/json' in res.getheader('Content-Type', '') else body


def account(role):
    isu = sql('SELECT isu FROM students WHERE isu NOT IN (SELECT isu FROM users) ORDER BY isu LIMIT 1')
    form = {'isu': isu, 'password': secrets.token_hex(16)}
    request(API + '/auth/register', 201, data={**form, 'email': isu + '@example.org'})
    if role == 'ADMIN':
        assert sql("UPDATE users SET role='ADMIN' WHERE isu='" + isu + "'") == 'UPDATE 1'
    return request(API + '/auth/login', data=form)


def socket(cookie):
    return connect('ws://' + HOST + '/ws', origin=ORIGIN, proxy=None,
                   additional_headers={'Cookie': cookie}, open_timeout=10)


# Проверяем, что база тестового проекта размещена в памяти.
mount = subprocess.check_output(['docker', 'inspect', '-f', '{{json .Mounts}}',
                                 'lab6check-db-1'], text=True)
assert any(m['Type'] == 'tmpfs' and m['Destination'] == '/var/lib/postgresql/data'
           for m in json.loads(mount))
request('/', 307)
assert request(RT + '/journal', 401)['error'] == 'Требуется авторизация'
assert request(API + '/auth/login', 400, data={})['error'] == 'Введите ИСУ и пароль'
admin, user = account('ADMIN'), account('USER')
request('/journal', 307, user)
request('/profile', 200, user)
request('/', 200, user)
request(RT + '/students/export', 403, user)
request(RT + '/students/import', 403, user, 'invalid')
request(RT + '/students/import', 400, admin, 'wrong,columns')
request(API + '/students?size=5&page=1&sort=isu&order=desc', 200, user)
request('/journal', 200, admin)
assert request(RT + '/journal', 403, user)['error'] == 'Доступ запрещён'
assert request(RT + '/missing', 404, admin)['error'] == 'Ресурс не найден'
request(API + '/students', 403, user, {})
try:
    with socket(user):
        raise AssertionError('Обычный пользователь смог подключиться по WebSocket')
except InvalidStatus as e:
    assert e.response.status_code == 403
print('Проверка ролей и защиты маршрутов пройдена')
isu = str(800000 + secrets.randbelow(99999))
header = 'isu,name,num_group,apart,room,moveInDate,foreignStudent,notes\n'
row = isu + ',Иван Иванов,A3124,1,55,2025-01-01,false,"тест, ""CSV""\nстрока"\n'
journal = RT + '/journal?isu=' + isu
# Для проверки экспорта создаём больше одной страницы записей.
sql("""INSERT INTO students (isu,name,num_group,apart,room,move_in_date)
       SELECT n::text,'Тест Студент','A3124',1,21,'2025-01-01'
       FROM generate_series(700000,700104) n ON CONFLICT DO NOTHING""")
with socket(admin) as ws, socket(admin) as second:
    def event(action):
        msg = json.loads(ws.recv(timeout=8))
        assert msg['action'] == action and msg['isu'] == isu
        assert json.loads(second.recv(timeout=8)) == msg
        actions = {'created': 'создание', 'updated': 'изменение', 'deleted': 'удаление'}
        print(f"Получено событие WebSocket №{msg['id']} — {actions[action]} записи студента")

    ws.send('ping')
    assert ws.recv(timeout=5) == 'pong'
    report = request(RT + '/students/import', 200, admin, header + row + row + 'bad,row\n')
    assert (report['created'], report['conflicts'], report['failed']) == (1, 1, 1), report
    event('created')
    assert 'Иван Иванов' in request('/students/' + isu, 200, user)
    assert request(API + '/students?isu=' + isu, 200, user)['total'] == 1
    assert request(RT + '/students/import', 200, admin, header + row)['conflicts'] == 1
    rows = list(csv.DictReader(io.StringIO(request(RT + '/students/export', 200, admin))))
    assert len(rows) > 100
    assert len(rows) == request(API + '/students?size=1', 200, admin)['total']
    assert next(r for r in rows if r['isu'] == isu)['notes'] == 'тест, "CSV"\nстрока'
    path = API + '/students/' + isu
    request(path, 200, admin, {'room': '77'}, 'PATCH')
    event('updated')
    request(path, 204, admin, method='DELETE')
    event('deleted')
entries = request(journal, 200, admin)
assert entries['content'][0]['label'] == 'Удалён'
assert [e['action'] for e in entries['content']] == ['deleted', 'updated', 'created']
subprocess.run(['docker', 'restart', 'lab6check-node-service-1'], check=True)
for _ in range(30):
    try:
        assert request(journal, 200, admin) == entries
        break
    except (OSError, AssertionError):
        time.sleep(1)
else:
    raise AssertionError('После перезапуска не удалось получить прежние записи журнала')
print('Проверки импорта и экспорта CSV, операций со студентами и сохранности журнала пройдены')
