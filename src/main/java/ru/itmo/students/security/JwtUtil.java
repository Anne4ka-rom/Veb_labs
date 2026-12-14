package ru.itmo.students.security;

import io.jsonwebtoken.Claims; // подключаем интерфейс Claims для представления набора утверждений (полей) внутри JWT
import io.jsonwebtoken.Jwts; // подключаем фабрику Jwts для создания и парсинга JWT-токенов через неё
import io.jsonwebtoken.security.Keys; // подключаем утилиту Keys, которая из байтов секрета делает SecretKey для подписи
import jakarta.annotation.PostConstruct; // подключаем аннотацию @PostConstruct - метод выполнится после создания бина
import jakarta.enterprise.context.ApplicationScoped; // подключаем аннотацию @ApplicationScoped для создания бина один раз на всё приложение
import jakarta.inject.Inject; // подключаем аннотацию @Inject для внедрения зависимостей CDI
import org.eclipse.microprofile.config.inject.ConfigProperty; // подключаем аннотацию @ConfigProperty для чтения значения из конфигурации

import javax.crypto.SecretKey; // подключаем интерфейс SecretKey - тип ключа для HMAC-подписи
import java.util.Date; // подключаем класс Date для указания времени выпуска и истечения токена

@ApplicationScoped // помечаем класс как application-scoped бин (один экземпляр на всё приложение)
public class JwtUtil { // объявляем публичный класс JwtUtil - утилита для генерации и разбора JWT-токенов

    @Inject // внедряем значение секрета из конфигурации в это поле
    @ConfigProperty(name = "jwt.secret", defaultValue = "mySuperSecretKeyForJwtTokenGenerationMustBeLongEnough123456") // читаем свойство jwt.secret, при отсутствии берём значение по умолчанию
    String secret; // поле с секретом для подписи токенов

    @Inject // внедряем значение времени жизни access-токена из конфигурации
    @ConfigProperty(name = "jwt.access.ttl.ms", defaultValue = "900000") // читаем свойство jwt.access.ttl.ms, по умолчанию 15 минут в миллисекундах
    long accessTtlMs; // поле с временем жизни access-токена в миллисекундах

    @Inject // внедряем значение времени жизни refresh-токена из конфигурации
    @ConfigProperty(name = "jwt.refresh.ttl.ms", defaultValue = "604800000") // читаем свойство jwt.refresh.ttl.ms, по умолчанию 7 дней в миллисекундах
    long refreshTtlMs; // поле с временем жизни refresh-токена в миллисекундах

    private SecretKey key; // приватное поле для готового ключа подписи, собранного из секрета

    @PostConstruct // метод вызывается автоматически после внедрения зависимостей и создания бина
    public void init() { // метод инициализации ключа подписи
        this.key = Keys.hmacShaKeyFor(secret.getBytes()); // собираем HMAC-ключ из байтов секрета и сохраняем в поле
    }

    public String generateAccess(String isu, String role) { // метод генерации access-токена по номеру ИСУ и роли
        return Jwts.builder() // начинаем строить новый JWT через builder
                .subject(isu) // кладём в subject номер ИСУ пользователя
                .claim("role", role) // добавляем кастомное поле role с ролью пользователя
                .claim("type", "access") // добавляем кастомное поле type со значением access
                .issuedAt(new Date()) // ставим время выпуска токена на текущий момент
                .expiration(new Date(System.currentTimeMillis() + accessTtlMs)) // ставим время истечения на текущее время + TTL access-токена
                .signWith(key) // подписываем токен нашим HMAC-ключом
                .compact(); // собираем токен в итоговую строку и возвращаем её
    }

    public String generateRefresh(String isu) { // метод генерации refresh-токена по номеру ИСУ
        return Jwts.builder() // начинаем строить новый JWT через builder
                .subject(isu) // кладём в subject номер ИСУ пользователя
                .claim("type", "refresh") // добавляем кастомное поле type со значением refresh
                .issuedAt(new Date()) // ставим время выпуска токена на текущий момент
                .expiration(new Date(System.currentTimeMillis() + refreshTtlMs)) // ставим время истечения на текущее время + TTL refresh-токена
                .signWith(key) // подписываем токен нашим HMAC-ключом
                .compact(); // собираем токен в итоговую строку и возвращаем её
    }

    public Claims parse(String token) { // метод разбора и проверки токена, возвращает его payload или null при ошибке
        try { // оборачиваем в try, чтобы не пробрасывать исключения наружу
            return Jwts.parser() // создаём парсер JWT
                    .verifyWith(key) // указываем ключ, которым проверяется подпись токена
                    .build() // собираем настроенный парсер
                    .parseSignedClaims(token) // парсим подписанный токен и проверяем подпись (при невалидности бросит исключение)
                    .getPayload(); // достаём из результата payload - набор claim-ов
        } catch (Exception e) { // ловим любое исключение
            return null; // при ошибке возвращаем null, который является сигналом, что токен невалиден
        }
    }

    public long getRefreshTtlMs() { return refreshTtlMs; } // геттер для времени жизни refresh-токена
    public long getAccessTtlMs() { return accessTtlMs; } // геттер для времени жизни access-токена (нужен для Max-Age cookie)
}