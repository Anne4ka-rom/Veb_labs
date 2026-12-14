package ru.itmo.students.exception;

import jakarta.ws.rs.core.Response; // подключаем класс Response для построения HTTP-ответа из маппера
import jakarta.ws.rs.ext.ExceptionMapper; // подключаем интерфейс ExceptionMapper, который превращает исключение в HTTP-ответ
import jakarta.ws.rs.ext.Provider; // подключаем аннотацию @Provider, который регистрирует класс в JAX-RS как провайдер

import java.util.LinkedHashMap; // подключаем LinkedHashMap для тела ответа с сохранением порядка ключей
import java.util.Map; // подключаем интерфейс Map для тела ответа в виде ключ-значение

@Provider // регистрируем класс как JAX-RS-провайдер, чтобы он автоматически подхватился контейнером
public class NotFoundExceptionMapper implements ExceptionMapper<NotFoundException> { // объявляем публичный класс-маппер для своего NotFoundException
    @Override // переопределяем единственный метод интерфейса ExceptionMapper
    public Response toResponse(NotFoundException e) { // метод превращает пойманное исключение в готовый HTTP-ответ
        String msg = e.getMessage() != null ? e.getMessage() : "Не найдено"; // берём сообщение из исключения, а если его нет, подставляем дефолтное
        Map<String, Object> body = new LinkedHashMap<>(); // создаём упорядоченную мапу для тела JSON-ответа
        body.put("error", msg); // кладём в тело текст ошибки
        body.put("status", 404); // кладём в тело HTTP-статус 404 для наглядности
        return Response.status(404).entity(body).build(); // собираем и возвращаем ответ со статусом 404 и телом-мапой
    }
}