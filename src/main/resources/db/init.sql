CREATE TABLE IF NOT EXISTS journal (
                                       id           BIGSERIAL     PRIMARY KEY,
                                       ts           TIMESTAMPTZ   NOT NULL DEFAULT now(),
                                       action       VARCHAR(16)   NOT NULL,
                                       student_isu  VARCHAR(6)    NOT NULL,
                                       student_name VARCHAR(255)  NOT NULL,
                                       actor_isu    VARCHAR(6),
                                       actor_role   VARCHAR(20),

                                       CONSTRAINT chk_journal_action CHECK (action IN ('created', 'updated', 'deleted'))
);

CREATE INDEX IF NOT EXISTS idx_journal_ts      ON journal (ts DESC);
CREATE INDEX IF NOT EXISTS idx_journal_student ON journal (student_isu);

CREATE TABLE students (
                          isu             VARCHAR(6)   PRIMARY KEY,
                          name            VARCHAR(255) NOT NULL,
                          num_group       VARCHAR(10)  NOT NULL,
                          apart           INTEGER      NOT NULL,
                          build           INTEGER      NOT NULL DEFAULT 1,
                          room            INTEGER      NOT NULL,
                          move_in_date    DATE         NOT NULL,
                          foreign_student BOOLEAN      NOT NULL DEFAULT FALSE,
                          notes           TEXT,

                          CONSTRAINT chk_students_isu       CHECK (isu ~ '^[1-9][0-9]{5}$'),
                          CONSTRAINT chk_students_name      CHECK (name ~ '^[A-Za-zА-Яа-яЁё]+([ -][A-Za-zА-Яа-яЁё]+)+$'),
                          CONSTRAINT chk_students_group     CHECK (num_group ~ '^[A-Za-z][34][1-4][0-9]{2}$'),
                          CONSTRAINT chk_students_apart     CHECK (apart BETWEEN 1 AND 8),
                          CONSTRAINT chk_students_build     CHECK (build BETWEEN 1 AND 20),
                          CONSTRAINT chk_students_room      CHECK (room BETWEEN 1 AND 1000),
                          CONSTRAINT chk_students_move_date CHECK (move_in_date BETWEEN DATE '1990-01-01' AND DATE '2027-01-01')
);

CREATE INDEX idx_students_num_group ON students (num_group);
CREATE INDEX idx_students_apart     ON students (apart);
CREATE INDEX idx_students_build     ON students (build);
CREATE INDEX idx_students_room      ON students (room);

CREATE TABLE users (
                       isu           VARCHAR(6)   PRIMARY KEY,
                       name          VARCHAR(255) NOT NULL,
                       email         VARCHAR(255) NOT NULL,
                       password_hash VARCHAR(255) NOT NULL,
                       role          VARCHAR(20)  NOT NULL,

                       CONSTRAINT chk_users_isu   CHECK (isu ~ '^[1-9][0-9]{5}$'),
                       CONSTRAINT chk_users_email CHECK (email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
                       CONSTRAINT chk_users_role  CHECK (role IN ('ADMIN', 'USER')),

                       CONSTRAINT fk_users_student FOREIGN KEY (isu) REFERENCES students (isu) ON DELETE CASCADE
);

CREATE UNIQUE INDEX idx_users_email ON users (email);

CREATE TABLE refresh_tokens (
                                id                 BIGSERIAL    PRIMARY KEY,
                                user_isu           VARCHAR(6)   NOT NULL,
                                token_hash         VARCHAR(255) NOT NULL,
                                expires_at         TIMESTAMP    NOT NULL,
                                created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

                                CONSTRAINT fk_refresh_user      FOREIGN KEY (user_isu) REFERENCES users (isu) ON DELETE CASCADE,
                                CONSTRAINT chk_refresh_hash_len CHECK (LENGTH(token_hash) >= 20)
);

CREATE UNIQUE INDEX idx_refresh_user ON refresh_tokens (user_isu);
CREATE INDEX idx_refresh_expires     ON refresh_tokens (expires_at);

INSERT INTO students (isu, name, num_group, apart, room, move_in_date, foreign_student, notes)
VALUES ('111111', 'Админ Один', 'A3101', 1, 1, DATE '2023-09-01', FALSE, 'Системный администратор'),
('100000', 'Админ Два', 'A3101', 1, 1, DATE '2000-01-01', FALSE, 'Системный администратор'),
('224906', 'Тимур Козлов Олегович', 'R3299', 8, 792, DATE '2024-10-08', FALSE, NULL),
('744039', 'Ирина Семёнова Романовна', 'K3317', 7, 357, DATE '2022-10-24', FALSE, 'Есть аренда личного холодильника'),
('768695', 'Екатерина Смирнова Романовна', 'K4188', 5, 869, DATE '2025-09-12', FALSE, 'Занесён в списки спортивной секции'),
('542727', 'Тимур Титов Владимирович', 'K4416', 7, 265, DATE '2023-10-17', FALSE, 'Есть аренда личного холодильника'),
('944285', 'Пётр Андреев Владимирович', 'K3208', 3, 906, DATE '2021-08-21', FALSE, 'Продлил заселение до конца семестра'),
('578985', 'Lucas Ali Karim', 'B4386', 7, 208, DATE '2022-09-01', TRUE, NULL),
('257122', 'Екатерина Лебедева Олеговна', 'B4453', 8, 445, DATE '2024-08-27', FALSE, NULL),
('432039', 'Алексей Алексеев Павлович', 'S3484', 2, 273, DATE '2023-09-04', FALSE, NULL),
('883864', 'Екатерина Козлова Олеговна', 'C4270', 2, 813, DATE '2021-09-04', FALSE, 'Переселение по заявке от 01.09'),
('146828', 'Софья Козлова Викторовна', 'C4320', 8, 738, DATE '2021-09-16', FALSE, 'Переселение по заявке от 01.09'),
('237590', 'Тимур Захаров Владимирович', 'A4162', 7, 828, DATE '2021-09-13', FALSE, NULL),
('211289', 'John Smith Karim', 'S3155', 6, 311, DATE '2023-09-04', TRUE, 'Занесён в списки спортивной секции'),
('589247', 'Софья Фёдорова Михайловна', 'A3298', 2, 409, DATE '2020-09-21', FALSE, NULL),
('147434', 'Иван Смирнов Романович', 'B3437', 3, 678, DATE '2021-10-09', FALSE, 'Иностранный гражданин, нужна визовая поддержка'),
('658902', 'Наталья Лебедева Михайловна', 'S3442', 7, 479, DATE '2021-09-17', FALSE, 'Занесён в списки спортивной секции'),
('566178', 'Мария Романова Михайловна', 'K4133', 7, 803, DATE '2025-09-01', FALSE, 'Проживает с соседями по комнате'),
('987661', 'Артём Никитин Владимирович', 'M4219', 5, 275, DATE '2025-09-04', FALSE, 'Проблемы с дюбелями в комнате'),
('376522', 'Reza Wang Kim', 'K4210', 6, 603, DATE '2020-09-11', TRUE, NULL),
('373529', 'Анна Петрова Петровна', 'R3164', 5, 97, DATE '2025-09-11', FALSE, 'Проблемы с дюбелями в комнате'),
('578197', 'Екатерина Алексеева Романовна', 'A3459', 6, 514, DATE '2025-09-13', FALSE, NULL),
('956493', 'Сергей Макаров Викторович', 'R3404', 2, 787, DATE '2023-09-19', FALSE, NULL),
('668492', 'Пётр Петров Алексеевич', 'R3112', 5, 435, DATE '2024-09-12', FALSE, 'Иностранный гражданин, нужна визовая поддержка'),
('502764', 'Анна Орлова Константиновна', 'S3432', 7, 806, DATE '2021-09-01', FALSE, NULL),
('390278', 'Ali Patel Kim', 'A4445', 3, 39, DATE '2025-09-11', TRUE, 'Участвует в студсовете общежития'),
('645730', 'Дмитрий Орлов Олегович', 'C4103', 7, 369, DATE '2021-09-11', FALSE, NULL),
('492929', 'Олег Козлов Дмитриевич', 'R4487', 7, 497, DATE '2020-09-27', FALSE, 'Есть аренда личного холодильника'),
('836465', 'Юлия Михайлова Алексеевна', 'S3214', 2, 547, DATE '2021-09-19', FALSE, NULL),
('512379', 'Андрей Павлов Дмитриевич', 'S3112', 4, 921, DATE '2022-09-18', FALSE, NULL),
('474575', 'Николай Морозов Викторович', 'M4209', 3, 529, DATE '2020-09-11', FALSE, 'Есть аренда личного холодильника'),
('251776', 'Michael Sharma Hassan', 'M3180', 4, 158, DATE '2024-09-05', TRUE, NULL),
('442141', 'Олег Кузнецов Андреевич', 'S3164', 8, 569, DATE '2024-09-27', FALSE, 'Проживает с соседями по комнате'),
('816737', 'Пётр Захаров Михайлович', 'C4311', 5, 678, DATE '2021-09-11', FALSE, 'Иностранный гражданин, нужна визовая поддержка'),
('630864', 'Ольга Захарова Михайловна', 'A4376', 6, 807, DATE '2022-10-27', FALSE, 'Проблемы с дюбелями в комнате'),
('718516', 'Алексей Алексеев Дмитриевич', 'S3279', 2, 273, DATE '2023-09-05', FALSE, 'Есть аренда личного холодильника'),
('757327', 'Сергей Новиков Владимирович', 'R3328', 7, 23, DATE '2024-09-22', FALSE, 'Иностранный гражданин, нужна визовая поддержка'),
('453199', 'John Rahman Nguyen', 'K4265', 1, 573, DATE '2025-09-05', TRUE, 'Проживает с соседями по комнате'),
('707074', 'Виктория Соколова Романовна', 'B4475', 5, 19, DATE '2021-10-17', FALSE, NULL),
('753080', 'Иван Кузнецов Алексеевич', 'B4183', 4, 212, DATE '2024-09-23', FALSE, NULL),
('188376', 'Дарья Петрова Алексеевна', 'A4210', 4, 674, DATE '2025-09-11', FALSE, 'Проживает с соседями по комнате'),
('433256', 'Иван Николаев Михайлович', 'A4375', 8, 375, DATE '2022-10-07', FALSE, 'Проживает с соседями по комнате'),
('386926', 'Дарья Титова Петровна', 'A4339', 5, 632, DATE '2020-09-16', FALSE, 'Проживает с соседями по комнате'),
('792645', 'Chen Silva Amin', 'R4218', 2, 220, DATE '2020-10-08', TRUE, NULL),
('549826', 'Ирина Гусева Павловна', 'A3247', 7, 631, DATE '2025-09-05', FALSE, 'Переселение по заявке от 01.09'),
('678089', 'Ирина Титова Ивановна', 'B3229', 5, 184, DATE '2021-09-18', FALSE, 'Продлил заселение до конца семестра'),
('473975', 'Олег Смирнов Николаевич', 'M4220', 8, 981, DATE '2020-09-08', FALSE, 'Есть аренда личного холодильника'),
('481846', 'Алексей Андреев Олегович', 'A3462', 1, 97, DATE '2022-09-11', TRUE, 'Проблемы с дюбелями в комнате'),
('129452', 'Алина Попова Сергеевна', 'M3166', 8, 382, DATE '2021-10-24', FALSE, 'Иностранный гражданин, нужна визовая поддержка'),
('581701', 'Omar Patel Karim', 'C4247', 2, 757, DATE '2021-08-25', TRUE, NULL);

INSERT INTO users (isu, name, email, password_hash, role)
VALUES ('111111', 'Админ дин', 'admin@itmo.ru', '$2a$10$bT78AFFLXTgk2Ufn8ikVWuCoMC8Mir27SA/LsRbdXNRQuoEONLdbm', 'ADMIN'),
       ('100000', 'Админ Два', 'admin2@itmo.ru', '$2a$10$EHGbu6jr3WdEvDb2usEeIePhjA05SeSvh/SGXXnBE.s785v62feWu', 'ADMIN');
