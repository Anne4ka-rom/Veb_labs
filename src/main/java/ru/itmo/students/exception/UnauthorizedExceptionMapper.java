package ru.itmo.students.exception;

import jakarta.ws.rs.NotAuthorizedException; // подключаем исключение NotAuthorizedException, которое JAX-RS кидает его при отсутствии/невалидности авторизации
import jakarta.ws.rs.core.Response; // подключаем класс Response для построения HTTP-ответа
import jakarta.ws.rs.ext.ExceptionMapper; // подключаем интерфейс ExceptionMapper, который превращает исключение в HTTP-ответ
import jakarta.ws.rs.ext.Provider; // подключаем аннотацию @Provider, который регистрирует класс в JAX-RS-рантайме автоматически

import java.util.LinkedHashMap; // подключаем LinkedHashMap, который сохраняет порядок вставки ключей в JSON
import java.util.Map; // подключаем интерфейс Map, который является типом для тела ответа

@Provider // помечаем класс как JAX-RS-провайдер, чтобы он был зарегистрирован автоматически
public class UnauthorizedExceptionMapper implements ExceptionMapper<NotAuthorizedException> { // объявляем маппер для NotAuthorizedException
    @Override // переопределяем метод интерфейса ExceptionMapper
    public Response toResponse(NotAuthorizedException e) { // метод превращает пойманное исключение в HTTP-ответ
        Map<String, Object> body = new LinkedHashMap<>(); // создаём тело ответа как Map с сохранением порядка полей
        body.put("error", "Требуется авторизация"); // кладём в тело сообщение об ошибке
        body.put("status", 401); // кладём в тело HTTP-статус 401
        return Response.status(401).entity(body).build(); // собираем и возвращаем ответ со статусом 401 и телом
    }
}