# Java 21 + Spring Boot (Gradle) Dockerfile
# TODO: Configure multi-stage build (Gradle build -> Eclipse Temurin 21 JRE)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY build/libs/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
