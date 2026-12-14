package ru.itmo.students;

import jakarta.ws.rs.ApplicationPath; // подключаем аннотацию @ApplicationPath для задания базового пути REST-приложения
import jakarta.ws.rs.core.Application; // подключаем базовый класс Application - от него наследуются JAX-RS-приложения

@ApplicationPath("/api") // вешаем аннотацию на класс, задавая базовый путь /api для всех REST-ресурсов приложения
public class JaxRsApplication extends Application { // объявляем публичный класс JaxRsApplication и наследуем его от Application - точка входа REST-приложения
}