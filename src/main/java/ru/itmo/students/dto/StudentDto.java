package ru.itmo.students.dto; // объявляем пакет для DTO-классов (Data Transfer Object), используемых для передачи данных между слоями приложения

import com.fasterxml.jackson.annotation.JsonProperty; // подключаем аннотацию @JsonProperty, чтобы задать имя JSON-поля, отличное от имени Java-поля

public class StudentDto { // объявляем DTO-класс для передачи данных о студенте (например, в ответах API)

    private String isu; // поле для ИСУ (идентификатора студента)
    private String name; // поле для имени студента

    @JsonProperty("num_group") // указываем, что в JSON это поле должно называться "num_group" (snake_case), а не "numGroup"
    private String numGroup; // поле для номера группы студента

    private String apart; // поле для номера квартиры (или её части) в общежитии
    private String build; // поле для номера корпуса/здания общежития
    private String room; // поле для номера комнаты
    private String moveInDate; // поле для даты заселения (храним строкой, чтобы не усложнять формат)
    private Boolean foreignStudent; // флаг, является ли студент иностранным (Boolean-обёртка допускает null, если данные неизвестны)
    private String notes; // поле для произвольных заметок/комментариев

    public String getIsu() { return isu; } // геттер для ИСУ - используется Jackson при сериализации и кодом при чтении
    public void setIsu(String isu) { this.isu = isu; } // сеттер для ИСУ - используется Jackson при десериализации и кодом при заполнении
    public String getName() { return name; } // геттер для имени студента
    public void setName(String name) { this.name = name; } // сеттер для имени студента
    public String getNumGroup() { return numGroup; } // геттер для номера группы
    public void setNumGroup(String numGroup) { this.numGroup = numGroup; } // сеттер для номера группы
    public String getApart() { return apart; } // геттер для номера квартиры
    public void setApart(String apart) { this.apart = apart; } // сеттер для номера квартиры
    public String getBuild() { return build; } // геттер для номера корпуса
    public void setBuild(String build) { this.build = build; } // сеттер для номера корпуса
    public String getRoom() { return room; } // геттер для номера комнаты
    public void setRoom(String room) { this.room = room; } // сеттер для номера комнаты
    public String getMoveInDate() { return moveInDate; } // геттер для даты заселения
    public void setMoveInDate(String moveInDate) { this.moveInDate = moveInDate; } // сеттер для даты заселения
    public Boolean getForeignStudent() { return foreignStudent; } // геттер для флага иностранного студента
    public void setForeignStudent(Boolean foreignStudent) { this.foreignStudent = foreignStudent; } // сеттер для флага иностранного студента
    public String getNotes() { return notes; } // геттер для заметок
    public void setNotes(String notes) { this.notes = notes; } // сеттер для заметок
}