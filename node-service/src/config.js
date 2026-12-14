export const config = {
    port: Number(process.env.PORT || 3001),
    java: process.env.JAVA_URL || 'http://java-service:8080/student-backend/api',
    internalSecret: process.env.INTERNAL_SECRET,
};
