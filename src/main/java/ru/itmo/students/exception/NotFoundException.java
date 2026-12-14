package ru.itmo.students.exception;

public class NotFoundException extends RuntimeException { // объявляем публичный класс NotFoundException и наследуем его от RuntimeException
    public NotFoundException(String message) { // объявляем публичный конструктор, принимающий текст сообщения об ошибке
        super(message); // передаём сообщение в конструктор родителя, чтобы его можно было получить через getMessage()
    }
}