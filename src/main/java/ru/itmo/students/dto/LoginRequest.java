package ru.itmo.students.dto;

public class LoginRequest { // объявляем публичный класс LoginRequest - DTO тела запроса на логин
    public String isu; // поле для ИСУ студента, приходящего в теле запроса логина
    public String password; // поле для пароля студента, приходящего в теле запроса логина
}