package ru.itmo.students.config;

import jakarta.annotation.Resource; // подключаем аннотацию @Resource для внедрения ресурсов по JNDI-имени
import jakarta.enterprise.context.ApplicationScoped; // подключаем аннотацию @ApplicationScoped для создания бина один раз на всё приложение
import jakarta.enterprise.inject.Produces; // подключаем аннотацию @Produces для отметки метода-фабрики, отдающей объект в CDI-контейнер
import org.jooq.DSLContext; // подключаем интерфейс DSLContext для основного входа в jOOQ для построения запросов
import org.jooq.SQLDialect; // подключаем перечисление SQLDialect для задования диалект SQL (PostgreSQL)
import org.jooq.impl.DSL; // подключаем класс DSL - фабрику для создания DSLContext
import javax.sql.DataSource; // подключаем интерфейс DataSource для соединения с БД

@ApplicationScoped // помечаем класс как application-scoped бин (один экземпляр на всё приложение)
public class JooqProducer { // объявляем публичный класс JooqProducer - CDI-продюсер для jOOQ
    @Resource(lookup = "java:jboss/datasources/StudentDS") // внедряем DataSource по JNDI-имени, настроенному в WildFly/JBoss
    DataSource dataSource; // поле для хранения внедрённого источника соединений с БД

    @Produces // помечаем метод как продюсер для внедрения его результата туда, где нужен DSLContext
    public DSLContext createDSL() {
        return DSL.using(dataSource, SQLDialect.POSTGRES); // создаём DSLContext на основе DataSource и диалекта PostgreSQL и возвращаем его
    }
}