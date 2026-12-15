FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml ./
COPY src ./src
RUN mvn -B -ntp package && cp /root/.m2/repository/org/postgresql/postgresql/42.6.0/postgresql-42.6.0.jar /app/driver.jar

FROM quay.io/wildfly/wildfly:30.0.1.Final-jdk17
COPY --from=build --chown=jboss:jboss /app/target/student-backend.war /opt/jboss/wildfly/standalone/deployments/
COPY --from=build --chown=jboss:jboss /app/driver.jar /opt/jboss/wildfly/modules/system/layers/base/org/postgresql/main/postgresql-42.6.0.jar
RUN cat > /opt/jboss/wildfly/modules/system/layers/base/org/postgresql/main/module.xml <<'MODULE'
<?xml version="1.0" encoding="UTF-8"?>
<module xmlns="urn:jboss:module:1.9" name="org.postgresql">
    <resources>
        <resource-root path="postgresql-42.6.0.jar"/>
    </resources>
    <dependencies>
        <module name="javax.api"/>
        <module name="javax.transaction.api"/>
    </dependencies>
</module>
MODULE

# Поддерживаем и старые рабочие копии Windows с окончаниями строк CRLF.
COPY --chown=jboss:jboss --chmod=755 setup-wildfly.sh /tmp/setup-wildfly.sh
RUN sed -i 's/\r$//' /tmp/setup-wildfly.sh && /bin/sh -n /tmp/setup-wildfly.sh

EXPOSE 8080
CMD ["/bin/sh", "/tmp/setup-wildfly.sh"]
