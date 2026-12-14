package ru.itmo.students.exception;

import jakarta.ws.rs.ForbiddenException; // подключаем исключение ForbiddenException, которое сигнализирует об отказе в доступе
import jakarta.ws.rs.core.Response; // подключаем класс Response, из котого строим HTTP-ответ
import jakarta.ws.rs.ext.ExceptionMapper; // подключаем интерфейс ExceptionMapper, который превращает исключение в HTTP-ответ
import jakarta.ws.rs.ext.Provider; // подключаем аннотацию @Provider, который регистрирует маппер в JAX-RS автоматически

import java.util.LinkedHashMap; // подключаем LinkedHashMap, который сохраняет порядок вставки ключей в JSON
import java.util.Map; // подключаем интерфейс Map, который является типом для тела ответа

@Provider // помечаем класс как JAX-RS-провайдер, чтобы контейнер его подхватил
public class ForbiddenExceptionMapper implements ExceptionMapper<ForbiddenException> { // объявляем маппер для ForbiddenException
    @Override // переопределяем метод интерфейса ExceptionMapper
    public Response toResponse(ForbiddenException e) { // метод превращает пойманное исключение в HTTP-ответ
        String msg = e.getMessage() != null ? e.getMessage() : "Доступ запрещён"; // берём сообщение из исключения либо подставляем дефолтный текст
        Map<String, Object> body = new LinkedHashMap<>(); // создаём упорядоченную мапу для тела JSON-ответа
        body.put("error", msg); // кладём в тело текст ошибки
        body.put("status", 403); // кладём в тело HTTP-статус 403
        return Response.status(403).entity(body).build(); // собираем и возвращаем ответ со статусом 403 и телом-мапой
    }
}