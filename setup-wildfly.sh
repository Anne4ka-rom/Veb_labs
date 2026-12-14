#!/bin/sh
set -e

# WildFly в offline-режиме (embed-server) не требует живой БД.
# Небольшая пауза на всякий случай, если контейнер стартует раньше db.
sleep 5

CLI_FILE=/tmp/wildfly-setup.cli
cat > "$CLI_FILE" <<'EOF'
embed-server --std-out=echo
/subsystem=datasources/jdbc-driver=postgresql:add(driver-name=postgresql,driver-module-name=org.postgresql,driver-class-name=org.postgresql.Driver)
data-source add --name=StudentDS --jndi-name=java:jboss/datasources/StudentDS --driver-name=postgresql --connection-url=jdbc:postgresql://db:5432/students --user-name=students --password=students --enabled=true
stop-embedded-server
EOF

/opt/jboss/wildfly/bin/jboss-cli.sh --file="$CLI_FILE" || echo "WARNING: jboss-cli failed, continuing"
rm -f "$CLI_FILE"

exec /opt/jboss/wildfly/bin/standalone.sh -b 0.0.0.0