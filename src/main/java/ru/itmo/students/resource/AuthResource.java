package ru.itmo.students.resource;

import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jooq.DSLContext;
import org.mindrot.jbcrypt.BCrypt;
import ru.itmo.students.dto.LoginRequest;
import ru.itmo.students.dto.RegisterRequest;
import ru.itmo.students.jooq.tables.RefreshTokens;
import ru.itmo.students.jooq.tables.Students;
import ru.itmo.students.jooq.tables.Users;
import ru.itmo.students.security.JwtUtil;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.logging.Logger;
import java.util.regex.Pattern;

@Path("/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {

    private static final Logger LOG = Logger.getLogger(AuthResource.class.getName());

    private static final String ACCESS_COOKIE = "accessToken";
    private static final String REFRESH_COOKIE = "refreshToken";

    private static final Pattern ISU_PATTERN   = Pattern.compile("^[1-9]\\d{5}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    @Inject DSLContext dsl;
    @Inject JwtUtil jwtUtil;

    // Secure-флаг cookie. Включать (COOKIE_SECURE=true / -Dcookie.secure=true) только при работе по HTTPS,
    // иначе браузер не отправит cookie по http://localhost.
    @Inject
    @ConfigProperty(name = "cookie.secure", defaultValue = "false")
    boolean cookieSecure;

    @POST
    @Path("/login")
    public Response login(LoginRequest req) {
        if (req == null || req.isu == null || req.password == null) {
            return error(400, "Введите ИСУ и пароль");
        }
        if (!ISU_PATTERN.matcher(req.isu).matches()) {
            return error(400, "ИСУ: 6 цифр, первая не 0");
        }

        var user = dsl.selectFrom(Users.USERS).where(Users.USERS.ISU.eq(req.isu)).fetchOne();
        if (user == null || !BCrypt.checkpw(req.password, user.get(Users.USERS.PASSWORD_HASH))) {
            LOG.warning("Неудачный вход для ИСУ=" + req.isu);
            return error(401, "Неверный ИСУ или пароль");
        }

        String role = user.get(Users.USERS.ROLE);
        String access  = jwtUtil.generateAccess(req.isu, role);
        String refresh = jwtUtil.generateRefresh(req.isu);
        LocalDateTime expiresAt = LocalDateTime.now().plus(jwtUtil.getRefreshTtlMs(), ChronoUnit.MILLIS);

        upsertRefreshToken(req.isu, refresh, expiresAt);

        LOG.info("Вход: ИСУ=" + req.isu);
        // Токены уходят только в HttpOnly-cookie, в теле — публичные данные пользователя
        return withAuthCookies(Response.ok(userBody(req.isu, role)), access, refresh).build();
    }

    @POST
    @Path("/register")
    public Response register(RegisterRequest req) {
        if (req == null || req.isu == null || req.password == null || req.email == null) {
            return error(400, "Все поля обязательны");
        }
        if (!ISU_PATTERN.matcher(req.isu).matches()) {
            return error(400, "ИСУ: 6 цифр, первая не 0");
        }
        if (!EMAIL_PATTERN.matcher(req.email).matches()) {
            return error(400, "Некорректный адрес электронной почты");
        }
        if (req.password.length() < 4) {
            return error(400, "Пароль: минимум 4 символа");
        }

        if (dsl.selectFrom(Users.USERS).where(Users.USERS.ISU.eq(req.isu)).fetchOne() != null) {
            return error(409, "Пользователь с таким ИСУ уже зарегистрирован.");
        }
        if (dsl.selectFrom(Users.USERS).where(Users.USERS.EMAIL.eq(req.email)).fetchOne() != null) {
            return error(409, "Пользователь с таким адресом электронной почты уже зарегистрирован.");
        }

        var student = dsl.selectFrom(Students.STUDENTS)
                .where(Students.STUDENTS.ISU.eq(req.isu)).fetchOne();
        if (student == null) {
            return error(403, "Студент не добавлен администратором.");
        }

        dsl.insertInto(Users.USERS)
                .set(Users.USERS.ISU, req.isu)
                .set(Users.USERS.NAME, student.get(Students.STUDENTS.NAME))
                .set(Users.USERS.EMAIL, req.email)
                .set(Users.USERS.PASSWORD_HASH, BCrypt.hashpw(req.password, BCrypt.gensalt()))
                .set(Users.USERS.ROLE, "USER")
                .execute();

        LOG.info("Регистрация: ИСУ=" + req.isu);
        return Response.status(201).entity(Map.of("message", "Аккаунт активирован!")).build();
    }

    // refresh-токен приходит в HttpOnly-cookie, тело запроса не нужно
    @POST
    @Path("/refresh")
    public Response refresh(@CookieParam(REFRESH_COOKIE) String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return error(401, "Недействительный токен");
        }

        var claims = jwtUtil.parse(refreshToken);
        if (claims == null || !"refresh".equals(claims.get("type", String.class))) {
            return error(401, "Недействительный токен");
        }

        String isu = claims.getSubject();
        var user = dsl.selectFrom(Users.USERS).where(Users.USERS.ISU.eq(isu)).fetchOne();
        if (user == null) {
            return error(401, "Токен отозван или истёк");
        }

        var stored = dsl.selectFrom(RefreshTokens.REFRESH_TOKENS)
                .where(RefreshTokens.REFRESH_TOKENS.USER_ISU.eq(isu))
                .fetchOne();

        if (stored == null || !BCrypt.checkpw(refreshToken, stored.get(RefreshTokens.REFRESH_TOKENS.TOKEN_HASH))) {
            return error(401, "Токен отозван или истёк");
        }

        LocalDateTime storedExp = stored.get(RefreshTokens.REFRESH_TOKENS.EXPIRES_AT);
        if (storedExp != null && storedExp.isBefore(LocalDateTime.now())) {
            return error(401, "Срок действия токена обновления истёк. Войдите заново.");
        }

        String role = user.get(Users.USERS.ROLE);
        String newAccess  = jwtUtil.generateAccess(isu, role);
        String newRefresh = jwtUtil.generateRefresh(isu); // ротация refresh-токена
        LocalDateTime newExpiresAt = LocalDateTime.now().plus(jwtUtil.getRefreshTtlMs(), ChronoUnit.MILLIS);

        upsertRefreshToken(isu, newRefresh, newExpiresAt);
        return withAuthCookies(Response.ok(userBody(isu, role)), newAccess, newRefresh).build();
    }

    // Текущий пользователь по access-cookie. React вызывает его при загрузке страницы (F5).
    @GET
    @Path("/me")
    public Response me(@CookieParam(ACCESS_COOKIE) String accessToken) {
        var claims = (accessToken == null || accessToken.isBlank()) ? null : jwtUtil.parse(accessToken);
        if (claims == null || !"access".equals(claims.get("type", String.class))) {
            return error(401, "Требуется авторизация");
        }

        String isu = claims.getSubject();
        var user = dsl.selectFrom(Users.USERS).where(Users.USERS.ISU.eq(isu)).fetchOne();
        if (user == null) {
            return error(401, "Требуется авторизация");
        }
        // Роль берём из БД, а не из токена — она всегда актуальна
        return Response.ok(userBody(isu, user.get(Users.USERS.ROLE))).build();
    }

    // Выход: инвалидируем refresh-токен в БД и стираем обе cookie (Max-Age=0)
    @POST
    @Path("/logout")
    public Response logout(@CookieParam(REFRESH_COOKIE) String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            var claims = jwtUtil.parse(refreshToken);
            if (claims != null && claims.getSubject() != null) {
                dsl.deleteFrom(RefreshTokens.REFRESH_TOKENS)
                        .where(RefreshTokens.REFRESH_TOKENS.USER_ISU.eq(claims.getSubject()))
                        .execute();
            }
        }
        return Response.noContent()
                .header(HttpHeaders.SET_COOKIE, cookie(ACCESS_COOKIE, "", 0))
                .header(HttpHeaders.SET_COOKIE, cookie(REFRESH_COOKIE, "", 0))
                .build();
    }

    private Response.ResponseBuilder withAuthCookies(Response.ResponseBuilder rb, String access, String refresh) {
        return rb
                .header(HttpHeaders.SET_COOKIE, cookie(ACCESS_COOKIE, access, jwtUtil.getAccessTtlMs() / 1000))
                .header(HttpHeaders.SET_COOKIE, cookie(REFRESH_COOKIE, refresh, jwtUtil.getRefreshTtlMs() / 1000));
    }

    // Собираем Set-Cookie вручную: так SameSite гарантированно попадает в заголовок на любой версии JAX-RS.
    // HttpOnly — JS не может прочитать токен (защита от XSS); SameSite=Lax — защита от CSRF.
    private String cookie(String name, String value, long maxAgeSeconds) {
        return name + "=" + value
                + "; Path=/"
                + "; Max-Age=" + maxAgeSeconds
                + "; HttpOnly"
                + "; SameSite=Lax"
                + (cookieSecure ? "; Secure" : "");
    }

    private Map<String, Object> userBody(String isu, String role) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("isu", isu);
        body.put("role", role);
        return body;
    }

    private void upsertRefreshToken(String isu, String rawRefresh, LocalDateTime expiresAt) {
        var existing = dsl.selectFrom(RefreshTokens.REFRESH_TOKENS)
                .where(RefreshTokens.REFRESH_TOKENS.USER_ISU.eq(isu))
                .fetchOne();

        if (existing == null) {
            dsl.insertInto(RefreshTokens.REFRESH_TOKENS)
                    .set(RefreshTokens.REFRESH_TOKENS.USER_ISU, isu)
                    .set(RefreshTokens.REFRESH_TOKENS.TOKEN_HASH, BCrypt.hashpw(rawRefresh, BCrypt.gensalt()))
                    .set(RefreshTokens.REFRESH_TOKENS.EXPIRES_AT, expiresAt)
                    .execute();
        } else {
            dsl.update(RefreshTokens.REFRESH_TOKENS)
                    .set(RefreshTokens.REFRESH_TOKENS.TOKEN_HASH, BCrypt.hashpw(rawRefresh, BCrypt.gensalt()))
                    .set(RefreshTokens.REFRESH_TOKENS.EXPIRES_AT, expiresAt)
                    .where(RefreshTokens.REFRESH_TOKENS.USER_ISU.eq(isu))
                    .execute();
        }
    }

    private Response error(int status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", message);
        body.put("status", status);
        return Response.status(status).entity(body).build();
    }
}