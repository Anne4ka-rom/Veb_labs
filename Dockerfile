FROM quay.io/wildfly/wildfly:30.0.1.Final-jdk17

# WAR
COPY --chown=jboss:jboss target/student-backend.war /opt/jboss/wildfly/standalone/deployments/

# PostgreSQL driver module
RUN mkdir -p /opt/jboss/wildfly/modules/system/layers/base/org/postgresql/main \
 && curl -L -o /opt/jboss/wildfly/modules/system/layers/base/org/postgresql/main/postgresql-42.6.0.jar \
    https://repo1.maven.org/maven2/org/postgresql/postgresql/42.6.0/postgresql-42.6.0.jar \
 && cat > /opt/jboss/wildfly/modules/system/layers/base/org/postgresql/main/module.xml <<'MODULE'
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

# setup script -> копируем сразу с владельцем jboss и правами на исполнение
COPY --chown=jboss:jboss --chmod=755 setup-wildfly.sh /usr/local/bin/setup-wildfly.sh

EXPOSE 8080
CMD ["/bin/sh", "/usr/local/bin/setup-wildfly.sh"]