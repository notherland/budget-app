FROM dh-mirror.gitverse.ru/library/maven:3.10.2-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
RUN mvn -B -DskipTests package \
    && cp target/account-app-*.jar /app/application.jar

FROM dh-mirror.gitverse.ru/library/eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=build /app/application.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
