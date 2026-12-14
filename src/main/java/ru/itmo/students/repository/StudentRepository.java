package ru.itmo.students.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Record;
import org.jooq.SortField;
import org.jooq.impl.DSL;
import ru.itmo.students.dto.StudentDto;
import ru.itmo.students.jooq.tables.Students;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@ApplicationScoped
public class StudentRepository {

    @Inject
    DSLContext dsl;

    private static final String HIDDEN_ISU_1 = "111111";
    private static final String HIDDEN_ISU_2 = "100000";

    private Condition buildFilter(String name, String group, String isu,
                                  Integer room, String apart, Boolean foreignStudent) {
        Condition condition = Students.STUDENTS.ISU.ne(HIDDEN_ISU_1)
                .and(Students.STUDENTS.ISU.ne(HIDDEN_ISU_2));

        if (name != null && !name.isBlank()) {
            condition = condition.and(Students.STUDENTS.NAME.containsIgnoreCase(name));
        }
        if (group != null && !group.isBlank()) {
            condition = condition.and(Students.STUDENTS.NUM_GROUP.containsIgnoreCase(group));
        }
        if (isu != null && !isu.isBlank()) {
            condition = condition.and(Students.STUDENTS.ISU.contains(isu));
        }
        if (room != null) {
            condition = condition.and(Students.STUDENTS.ROOM.eq(room));
        }
        if (apart != null && !apart.isBlank()) {
            try {
                condition = condition.and(Students.STUDENTS.APART.eq(Integer.parseInt(apart)));
            } catch (NumberFormatException e) {
                condition = condition.and(DSL.falseCondition());
            }
        }
        if (foreignStudent != null) {
            condition = condition.and(Students.STUDENTS.FOREIGN_STUDENT.eq(foreignStudent));
        }
        return condition;
    }

    public List<StudentDto> findAll(String name, String group, String isu,
                                    Integer room, String apart, Boolean foreignStudent,
                                    String sort, String order, int page, int size) {
        if (size < 1) size = 20;
        if (size > 100) size = 100;
        if (page < 0) page = 0;

        boolean isDesc = "desc".equalsIgnoreCase(order);
        SortField<?> orderField;

        switch (sort == null ? "isu" : sort) {
            case "name":       orderField = isDesc ? Students.STUDENTS.NAME.desc()        : Students.STUDENTS.NAME.asc(); break;
            case "num_group":  orderField = isDesc ? Students.STUDENTS.NUM_GROUP.desc()   : Students.STUDENTS.NUM_GROUP.asc(); break;
            case "room":       orderField = isDesc ? Students.STUDENTS.ROOM.desc()        : Students.STUDENTS.ROOM.asc(); break;
            case "apart":      orderField = isDesc ? Students.STUDENTS.APART.desc()       : Students.STUDENTS.APART.asc(); break;
            case "moveInDate": orderField = isDesc ? Students.STUDENTS.MOVE_IN_DATE.desc(): Students.STUDENTS.MOVE_IN_DATE.asc(); break;
            default:           orderField = isDesc ? Students.STUDENTS.ISU.desc()         : Students.STUDENTS.ISU.asc(); break;
        }

        return dsl.selectFrom(Students.STUDENTS)
                .where(buildFilter(name, group, isu, room, apart, foreignStudent))
                .orderBy(orderField)
                .limit(size)
                .offset(page * size)
                .fetch()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    public long count(String name, String group, String isu,
                      Integer room, String apart, Boolean foreignStudent) {
        return dsl.selectCount()
                .from(Students.STUDENTS)
                .where(buildFilter(name, group, isu, room, apart, foreignStudent))
                .fetchOne(0, long.class);
    }

    public Optional<StudentDto> findByIsu(String isu) {
        return dsl.selectFrom(Students.STUDENTS)
                .where(Students.STUDENTS.ISU.eq(isu))
                .fetchOptional()
                .map(this::map);
    }

    public boolean save(StudentDto s) {
        return dsl.insertInto(Students.STUDENTS)
                .set(Students.STUDENTS.ISU, s.getIsu())
                .set(Students.STUDENTS.NAME, s.getName())
                .set(Students.STUDENTS.NUM_GROUP, s.getNumGroup())
                .set(Students.STUDENTS.APART, s.getApart() != null ? Integer.parseInt(s.getApart()) : 1)
                .set(Students.STUDENTS.ROOM, s.getRoom() != null ? Integer.parseInt(s.getRoom()) : 1)
                .set(Students.STUDENTS.MOVE_IN_DATE, LocalDate.parse(s.getMoveInDate()))
                .set(Students.STUDENTS.FOREIGN_STUDENT, s.getForeignStudent())
                .set(Students.STUDENTS.NOTES, s.getNotes())
                .onConflict(Students.STUDENTS.ISU).doNothing()
                .execute() == 1;
    }

    public boolean update(StudentDto s) {
        return dsl.update(Students.STUDENTS)
                .set(Students.STUDENTS.NAME, s.getName())
                .set(Students.STUDENTS.NUM_GROUP, s.getNumGroup())
                .set(Students.STUDENTS.APART, s.getApart() != null ? Integer.parseInt(s.getApart()) : 1)
                .set(Students.STUDENTS.ROOM, s.getRoom() != null ? Integer.parseInt(s.getRoom()) : 1)
                .set(Students.STUDENTS.MOVE_IN_DATE, LocalDate.parse(s.getMoveInDate()))
                .set(Students.STUDENTS.FOREIGN_STUDENT, s.getForeignStudent())
                .set(Students.STUDENTS.NOTES, s.getNotes())
                .where(Students.STUDENTS.ISU.eq(s.getIsu()))
                .execute() == 1;
    }

    public boolean delete(String isu) {
        return dsl.deleteFrom(Students.STUDENTS)
                .where(Students.STUDENTS.ISU.eq(isu))
                .execute() > 0;
    }

    private StudentDto map(Record r) {
        StudentDto d = new StudentDto();
        d.setIsu(r.get(Students.STUDENTS.ISU));
        d.setName(r.get(Students.STUDENTS.NAME));
        d.setNumGroup(r.get(Students.STUDENTS.NUM_GROUP));
        d.setApart(r.get(Students.STUDENTS.APART) != null ? String.valueOf(r.get(Students.STUDENTS.APART)) : null);
        d.setRoom(r.get(Students.STUDENTS.ROOM) != null ? String.valueOf(r.get(Students.STUDENTS.ROOM)) : null);
        d.setMoveInDate(r.get(Students.STUDENTS.MOVE_IN_DATE) != null ? r.get(Students.STUDENTS.MOVE_IN_DATE).toString() : null);
        d.setForeignStudent(r.get(Students.STUDENTS.FOREIGN_STUDENT));
        d.setNotes(r.get(Students.STUDENTS.NOTES));
        return d;
    }
}