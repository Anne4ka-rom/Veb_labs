package ru.itmo.students.exception;

import jakarta.ws.rs.core.Response; // подключаем класс Response, через который строим HTTP-ответ
import jakarta.ws.rs.ext.ExceptionMapper; // подключаем интерфейс ExceptionMapper, который превращает исключение в HTTP-ответ
import jakarta.ws.rs.ext.Provider; // подключаем аннотацию @Provider, которая регистрирует класс в JAX-RS как провайдер

import java.util.Map; // подключаем Map для сборки тела JSON-ответа из пар ключ-значение
import java.util.logging.Level; // подключаем Level для указания уровня логирования
import java.util.logging.Logger; // подключаем Logger для записи сообщений в лог

@Provider // регистрируем класс как JAX-RS-провайдер - контейнер сам подхватит его для обработки исключений
public class ErrorMapper implements ExceptionMapper<RuntimeException> { // объявляем класс ErrorMapper, который маппит любые RuntimeException в HTTP-ответ

    private static final Logger LOG = Logger.getLogger(ErrorMapper.class.getName()); // создаём статический логгер для этого класса

    @Override // переопределяем метод интерфейса ExceptionMapper
    public Response toResponse(RuntimeException e) { // метод, который превращает пойманное исключение в HTTP-ответ
        String msg = e.getMessage() != null ? e.getMessage() : "Ошибка сервера"; // берём текст ошибки из исключения или подставляем дефолтный, если он null
        if ("ИСУ уже существует".equals(msg)) return Response.status(409).entity(Map.of("error", msg)).build();
        LOG.log(Level.WARNING, "Ошибка валидации/обработки: " + msg, e); // пишем в лог на уровне WARNING сообщение и само исключение (со стектрейсом)
        return Response.status(400).entity(Map.of("error", msg, "status", 400)).build(); // собираем ответ со статусом 400 и JSON-телом {error, status} и отдаём его
    }
}