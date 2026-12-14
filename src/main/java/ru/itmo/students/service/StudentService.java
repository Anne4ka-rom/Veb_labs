package ru.itmo.students.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.core.SecurityContext;
import ru.itmo.students.dto.StudentDto;
import ru.itmo.students.exception.NotFoundException;
import ru.itmo.students.notify.NodeNotifier;
import ru.itmo.students.repository.StudentRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.regex.Pattern;

@ApplicationScoped
public class StudentService {
    @Inject StudentRepository repository;
    @Inject JournalService journal;
    @Inject NodeNotifier notifier;

    private static final Pattern ISU_PATTERN = Pattern.compile("^[1-9]\\d{5}$");
    private static final Pattern GROUP_PATTERN = Pattern.compile("^[A-Za-z][34][1-4]\\d{2}$");

    public List<StudentDto> getAll(String name, String group, String isu,
                                   Integer room, String apart, Boolean foreignStudent,
                                   String sort, String order, int page, int size) {
        return repository.findAll(name, group, isu, room, apart, foreignStudent,
                sort, order, page, size);
    }

    public long count(String name, String group, String isu,
                      Integer room, String apart, Boolean foreignStudent) {
        return repository.count(name, group, isu, room, apart, foreignStudent);
    }

    public StudentDto getByIsu(String isu) {
        return repository.findByIsu(isu).orElseThrow(() -> new NotFoundException("Студент не найден"));
    }

    public StudentDto create(StudentDto s, SecurityContext ctx) {
        validate(s);
        if (repository.findByIsu(s.getIsu()).isPresent()) {
            throw new RuntimeException("ИСУ уже существует");
        }
        repository.save(s);

        String actorIsu = ctx != null && ctx.getUserPrincipal() != null
                ? ctx.getUserPrincipal().getName() : null;
        String actorRole = ctx != null && ctx.isUserInRole("ADMIN") ? "ADMIN" : "USER";

        journal.log("created", s.getIsu(), s.getName(), actorIsu, actorRole);
        notifier.notify("created", s.getIsu(), s.getName(), actorIsu);

        return s;
    }

    public StudentDto update(String isu, StudentDto s, SecurityContext ctx) {
        getByIsu(isu);
        s.setIsu(isu);
        validate(s);
        repository.update(s);

        String actorIsu = ctx != null && ctx.getUserPrincipal() != null
                ? ctx.getUserPrincipal().getName() : null;
        String actorRole = ctx != null && ctx.isUserInRole("ADMIN") ? "ADMIN" : "USER";

        journal.log("updated", isu, s.getName(), actorIsu, actorRole);
        notifier.notify("updated", isu, s.getName(), actorIsu);
        return s;
    }

    public StudentDto patch(String isu, StudentDto p, SecurityContext ctx) {
        StudentDto s = getByIsu(isu);
        if (p.getName() != null) s.setName(p.getName());
        if (p.getNumGroup() != null) s.setNumGroup(p.getNumGroup());
        if (p.getApart() != null) s.setApart(p.getApart());
        if (p.getRoom() != null) s.setRoom(p.getRoom());
        if (p.getMoveInDate() != null) s.setMoveInDate(p.getMoveInDate());
        if (p.getForeignStudent() != null) s.setForeignStudent(p.getForeignStudent());
        if (p.getNotes() != null) s.setNotes(p.getNotes());
        validate(s);
        repository.update(s);

        String actorIsu = ctx != null && ctx.getUserPrincipal() != null
                ? ctx.getUserPrincipal().getName() : null;
        String actorRole = ctx != null && ctx.isUserInRole("ADMIN") ? "ADMIN" : "USER";

        journal.log("updated", isu, s.getName(), actorIsu, actorRole);
        notifier.notify("updated", isu, s.getName(), actorIsu);
        return s;
    }

    public void delete(String isu, SecurityContext ctx) {
        StudentDto s = getByIsu(isu);

        if ("111111".equals(isu) || "000000".equals(isu)) {
            throw new RuntimeException("Нельзя удалить системного администратора");
        }

        if (!repository.delete(isu)) {
            throw new NotFoundException("Студент не найден");
        }

        String actorIsu = ctx != null && ctx.getUserPrincipal() != null
                ? ctx.getUserPrincipal().getName() : null;
        String actorRole = ctx != null && ctx.isUserInRole("ADMIN") ? "ADMIN" : "USER";

        journal.log("deleted", isu, s.getName(), actorIsu, actorRole);
        notifier.notify("deleted", isu, s.getName(), actorIsu);
    }

    private void validate(StudentDto s) {
        if (s == null) throw new RuntimeException("Тело запроса пустое");
        if (s.getName() == null || s.getName().trim().split("\\s+").length < 2)
            throw new RuntimeException("ФИО: минимум 2 слова");
        if (s.getIsu() == null || !ISU_PATTERN.matcher(s.getIsu()).matches())
            throw new RuntimeException("ИСУ: 6 цифр, первая не 0");

        if ("111111".equals(s.getIsu()) || "100000".equals(s.getIsu())) {
            throw new RuntimeException("ИСУ " + s.getIsu() + " зарезервирован для системных нужд");
        }

        if (s.getNumGroup() == null || !GROUP_PATTERN.matcher(s.getNumGroup()).matches())
            throw new RuntimeException("Группа: формат A3124");

        int apart;
        try { apart = Integer.parseInt(s.getApart()); }
        catch (Exception e) { throw new RuntimeException("Общежитие: должно быть числом 1-8"); }
        if (apart < 1 || apart > 8) throw new RuntimeException("Общежитие: 1-8");

        int room;
        try { room = Integer.parseInt(s.getRoom()); }
        catch (Exception e) { throw new RuntimeException("Комната: должна быть числом 1-1000"); }
        if (room < 1 || room > 1000) throw new RuntimeException("Комната: 1-1000");

        try { LocalDate.parse(s.getMoveInDate()); }
        catch (Exception e) { throw new RuntimeException("Дата: YYYY-MM-DD"); }

        if (s.getForeignStudent() == null) s.setForeignStudent(false);
    }
}