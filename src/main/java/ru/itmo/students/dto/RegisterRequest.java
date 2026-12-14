package ru.itmo.students.dto;

public class RegisterRequest { // объявляем публичный класс RegisterRequest - DTO запроса на регистрацию пользователя
    public String isu; // поле для ИСУ регистрируемого студента
    public String email; // поле для email регистрируемого пользователя
    public String password; // поле для пароля регистрируемого пользователя
}