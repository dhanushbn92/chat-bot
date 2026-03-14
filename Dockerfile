# Build Stage
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

# Run Stage
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# Explicitly set the port to 8080 (Cloud Run default)
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT java -Dspring.profiles.active=prod -Dserver.port=${PORT} -jar app.jar
