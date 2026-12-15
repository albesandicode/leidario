# Etapa 1: compila el jar con el wrapper de Maven y JDK 21
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
# Descarga las dependencias en una capa aparte: si solo cambia el código, no se vuelven a bajar
RUN ./mvnw -B dependency:go-offline
COPY src src
# Sin tests: necesitan PostgreSQL y ya los pasa la CI
RUN ./mvnw -B package -DskipTests 

# Etapa 2: solo el JRE y el jar
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# El plan gratis de Render da 512 MB: que la JVM no pida más de lo que hay
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
