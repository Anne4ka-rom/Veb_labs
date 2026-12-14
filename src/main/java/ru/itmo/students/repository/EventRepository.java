package ru.itmo.students.repository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.Record;
import org.jooq.Table;
import org.jooq.impl.DSL;
import ru.itmo.students.dto.StudentEvent;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;

@ApplicationScoped
public class EventRepository {

    @Inject
    DSLContext dsl;

    private static final Table<Record> JOURNAL    = DSL.table("journal");
    private static final Field<Long>   ID         = DSL.field("id", Long.class);
    private static final Field<OffsetDateTime> TS = DSL.field("ts", OffsetDateTime.class);
    private static final Field<String> ACTION     = DSL.field("action", String.class);
    private static final Field<String> ST_ISU     = DSL.field("student_isu", String.class);
    private static final Field<String> ST_NAME    = DSL.field("student_name", String.class);
    private static final Field<String> ACTOR_ISU  = DSL.field("actor_isu", String.class);
    private static final Field<String> ACTOR_ROLE = DSL.field("actor_role", String.class);

    public StudentEvent insert(String action, String studentIsu, String studentName,
                       String actorIsu, String actorRole) {
        return map(dsl.insertInto(JOURNAL)
                .columns(ACTION, ST_ISU, ST_NAME, ACTOR_ISU, ACTOR_ROLE)
                .values(action, studentIsu, studentName, actorIsu, actorRole)
                .returningResult(ID, TS, ACTION, ST_ISU, ST_NAME, ACTOR_ISU, ACTOR_ROLE).fetchSingle());
    }

    public List<StudentEvent> find(int page, int size, String studentIsu, String action) {
        Condition c = DSL.trueCondition();
        if (studentIsu != null && !studentIsu.isBlank()) c = c.and(ST_ISU.eq(studentIsu));
        if (action != null && !action.isBlank())         c = c.and(ACTION.eq(action));

        return dsl.select(ID, TS, ACTION, ST_ISU, ST_NAME, ACTOR_ISU, ACTOR_ROLE)
                .from(JOURNAL)
                .where(c)
                .orderBy(TS.desc(), ID.desc())
                .limit(size)
                .offset(page * size)
                .fetch()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    public long count(String studentIsu, String action) {
        Condition c = DSL.trueCondition();
        if (studentIsu != null && !studentIsu.isBlank()) c = c.and(ST_ISU.eq(studentIsu));
        if (action != null && !action.isBlank())         c = c.and(ACTION.eq(action));
        return dsl.selectCount().from(JOURNAL).where(c).fetchOne(0, long.class);
    }

    private StudentEvent map(Record r) {
        StudentEvent d = new StudentEvent();
        d.id = r.get(ID);
        OffsetDateTime ts = r.get(TS);
        d.ts = ts != null ? ts.toInstant().toString() : null;
        d.action = r.get(ACTION);
        d.studentIsu = r.get(ST_ISU);
        d.studentName = r.get(ST_NAME);
        d.actorIsu = r.get(ACTOR_ISU);
        d.actorRole = r.get(ACTOR_ROLE);
        return d;
    }
}