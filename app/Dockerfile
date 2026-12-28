FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

ARG JAR_FILE=build/hello-world-api-*.jar
COPY ${JAR_FILE} /app/app.jar

ENV PORT=8081
EXPOSE 8081

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
