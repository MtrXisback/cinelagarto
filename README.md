# 🎬 CineLagarto

> Plataforma Full Stack para gestión y reserva de entradas de cine desarrollada bajo una arquitectura de microservicios.

CineLagarto es un proyecto académico orientado a simular una plataforma moderna de cine, permitiendo consultar cartelera, seleccionar funciones y asientos, realizar reservas, gestionar compras y generar entradas mediante códigos QR.

El sistema cuenta además con un panel administrativo para gestionar películas, infraestructura, funciones, reservas y control de acceso.

La solución fue desarrollada utilizando **Angular y Spring Boot**, aplicando una arquitectura distribuida con **API Gateway, Service Discovery mediante Eureka, comunicación entre microservicios y autenticación basada en JWT**.

---

## 🚀 Funcionalidades principales

### 👤 Experiencia del cliente

- Registro e inicio de sesión de usuarios.
- Autenticación mediante JWT.
- Visualización de cartelera.
- Consulta del detalle de películas.
- Selección de funciones disponibles.
- Selección visual de asientos.
- Reserva temporal de butacas.
- Checkout con temporizador de expiración.
- Simulación de pagos mediante tarjeta o Yape.
- Consulta de reservas realizadas.
- Generación de código QR asociado a la compra.
- Control del estado de las entradas.

> **Nota:** la pasarela de pagos es una simulación desarrollada con fines académicos. No procesa transacciones financieras reales.

---

### 🛠️ Panel administrativo

El sistema incluye un módulo administrativo protegido mediante roles y guards.

Permite administrar:

- Dashboard administrativo.
- Películas.
- Películas destacadas.
- Cines.
- Salas.
- Funciones.
- Reservas.
- Control de acceso mediante QR.

El módulo de control de acceso utiliza la cámara del dispositivo para leer el código QR de la compra y validar las entradas.

El sistema detecta diferentes estados, entre ellos:

- Entrada válida.
- Entrada admitida.
- Entrada utilizada previamente.
- Compra cancelada.
- Compra no encontrada.

Esto permite evitar la reutilización de una misma entrada.

---

# 🏗️ Arquitectura

CineLagarto utiliza una arquitectura basada en microservicios.

```mermaid
flowchart LR

    USER[Cliente / Administrador]

    FRONT[Angular 22\nFrontend]

    NGINX[Nginx\nReverse Proxy]

    GATEWAY[Spring Cloud\nAPI Gateway]

    EUREKA[Eureka\nService Discovery]

    USERS[Usuarios\n:8085]
    MOVIES[Películas\n:8081]
    INFRA[Infraestructura\n:8082]
    FUNCTIONS[Funciones\n:8083]
    BOOKINGS[Reservas\n:8084]

    DB[(MySQL 8)]

    USER --> FRONT
    FRONT --> NGINX
    NGINX --> GATEWAY

    GATEWAY --> EUREKA

    GATEWAY --> USERS
    GATEWAY --> MOVIES
    GATEWAY --> INFRA
    GATEWAY --> FUNCTIONS
    GATEWAY --> BOOKINGS

    USERS --> DB
    MOVIES --> DB
    INFRA --> DB
    FUNCTIONS --> DB
    BOOKINGS --> DB

    USERS -.-> EUREKA
    MOVIES -.-> EUREKA
    INFRA -.-> EUREKA
    FUNCTIONS -.-> EUREKA
    BOOKINGS -.-> EUREKA
```

El acceso a los servicios backend se centraliza mediante el **API Gateway**, mientras que **Eureka Server** permite el descubrimiento dinámico de los microservicios.

---

# 🧩 Microservicios

| Servicio | Responsabilidad |
|---|---|
| `ms-cine-gateway` | Punto de entrada al backend, routing, JWT y balanceo |
| `ms-cine-discovery` | Service Discovery mediante Eureka |
| `ms-cine-usuarios` | Usuarios, autenticación, autorización y JWT |
| `ms-cine-pelicula` | Gestión de películas |
| `ms-cine-infrestructura` | Gestión de cines, salas y asientos |
| `ms-cine-funciones` | Programación y gestión de funciones |
| `ms-cine-reservas` | Reservas, compras, entradas y validación |
| `cine-frontend` | Aplicación web desarrollada en Angular |

La comunicación entre determinados servicios utiliza **Spring Cloud OpenFeign** y descubrimiento mediante Eureka.

---

# 💻 Stack tecnológico

## Frontend

- Angular 22
- TypeScript 6
- RxJS
- Angular Router
- Angular Guards
- HTTP Interceptors
- Tailwind CSS
- SCSS
- `qrcode`
- `html5-qrcode`

## Backend

- Java 17
- Spring Boot 4
- Spring Cloud
- Spring Cloud Gateway
- Netflix Eureka
- OpenFeign
- Spring Security
- Spring Data JPA
- JWT
- Springdoc OpenAPI
- Lombok

## Base de datos

- MySQL 8
- JPA / Hibernate

## Infraestructura

- Docker
- Docker Compose
- Nginx
- Let's Encrypt
- Certbot

---

# 🔐 Seguridad

La aplicación utiliza autenticación basada en **JSON Web Tokens (JWT)**.

El frontend implementa:

- `AuthGuard`
- `AdminGuard`
- `ClienteGuard`
- Interceptor HTTP para envío automático del token

El backend aplica autenticación y autorización mediante **Spring Security**, mientras que el API Gateway centraliza el acceso hacia los diferentes servicios.

La navegación y funcionalidades disponibles dependen del rol del usuario.

---

# 🎟️ Sistema de reservas

El flujo principal de compra funciona de la siguiente manera:

```mermaid
sequenceDiagram

    participant C as Cliente
    participant A as Angular
    participant G as API Gateway
    participant R as Reservas
    participant F as Funciones

    C->>A: Selecciona película y función
    A->>G: Solicita disponibilidad
    G->>F: Consulta función y asientos

    F-->>G: Disponibilidad
    G-->>A: Asientos disponibles

    C->>A: Selecciona butacas
    A->>G: Crear reserva
    G->>R: Reservar asientos

    R-->>A: Compra temporal + tiempo de expiración

    C->>A: Confirma pago
    A->>G: Confirmar compra
    G->>R: Registrar pago

    R-->>A: Compra confirmada
    A-->>C: Entrada + código QR
```

Las reservas cuentan con un tiempo limitado antes de expirar, permitiendo liberar automáticamente las butacas que no completan el proceso de compra.

---

# 📱 Control de acceso mediante QR

Cada compra confirmada genera un identificador único que puede representarse mediante un código QR.

El panel administrativo incorpora un lector QR utilizando:

```text
html5-qrcode
```

El sistema permite validar entradas mediante:

- Cámara del dispositivo.
- Código QR.
- Ingreso manual del identificador de compra.

Una vez utilizada la entrada, el sistema registra su validación para impedir reutilizaciones posteriores.

---

# 💳 Checkout

CineLagarto incluye un flujo completo de checkout con:

- Resumen de función.
- Asientos seleccionados.
- Precio total.
- Temporizador de reserva.
- Simulación de tarjeta.
- Simulación de Yape mediante QR.
- Confirmación de compra.
- Generación posterior del QR de ingreso.

> Las formas de pago implementadas son simulaciones académicas y no realizan cobros reales.

La arquitectura permite incorporar posteriormente proveedores reales como Mercado Pago, Niubiz, Culqi u otras pasarelas.

---

# 📂 Estructura del proyecto

```text
cinelagarto/
│
├── cine-frontend/
│   └── Aplicación Angular
│
├── ms-cine-gateway/
│   └── API Gateway
│
├── ms-cine-discovery/
│   └── Eureka Server
│
├── ms-cine-usuarios/
│   └── Usuarios y autenticación
│
├── ms-cine-pelicula/
│   └── Gestión de películas
│
├── ms-cine-infrestructura/
│   └── Cines, salas y asientos
│
├── ms-cine-funciones/
│   └── Programación de funciones
│
├── ms-cine-reservas/
│   └── Reservas, compras y entradas
│
├── docker/
│   ├── nginx/
│   ├── mysql/
│   └── Dockerfiles
│
├── deploy/
│
├── scripts/
│
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

# 🐳 Ejecución con Docker

La forma recomendada de ejecutar el proyecto completo es mediante Docker Compose.

## Requisitos

- Docker
- Docker Compose
- Git

## 1. Clonar el repositorio

```bash
git clone https://github.com/MtrXisback/cinelagarto.git
cd cinelagarto
```

## 2. Crear archivo de variables de entorno

Linux / macOS:

```bash
cp .env.example .env
```

Windows:

```powershell
copy .env.example .env
```

## 3. Configurar variables

Edita el archivo:

```text
.env
```

Ejemplo:

```env
HTTP_PORT=80
HTTPS_PORT=443

MYSQL_ROOT_PASSWORD=tu_password

JWT_SECRET=coloca_aqui_un_secreto_seguro

SPRING_PROFILES_ACTIVE=prod
```

> Para producción se recomienda utilizar contraseñas y secretos seguros diferentes a los valores de ejemplo.

## 4. Construir y ejecutar

```bash
docker compose up -d --build
```

Docker iniciará:

- MySQL
- Eureka Server
- Servicio de películas
- Servicio de infraestructura
- Servicio de funciones
- Servicio de reservas
- Servicio de usuarios
- API Gateway
- Frontend Angular
- Nginx
- Certbot

## 5. Verificar contenedores

```bash
docker compose ps
```

## 6. Detener el proyecto

```bash
docker compose down
```

Para eliminar también los volúmenes:

```bash
docker compose down -v
```

---

# 🌐 Reverse Proxy y HTTPS

El frontend y las APIs son expuestos mediante **Nginx**.

Las solicitudes:

```text
/cine/*
```

son redirigidas internamente hacia el API Gateway.

La infraestructura también contempla generación y renovación de certificados HTTPS mediante:

- Certbot
- Let's Encrypt

---

# 📖 API Documentation

Los microservicios utilizan **Springdoc OpenAPI**, permitiendo documentar y explorar los endpoints REST mediante Swagger/OpenAPI durante el desarrollo.

---

# 🎯 Objetivos técnicos del proyecto

Además de implementar las funcionalidades propias de un sistema de cine, CineLagarto fue desarrollado como ejercicio práctico para trabajar conceptos de:

- Arquitectura de microservicios.
- Service Discovery.
- API Gateway.
- Comunicación entre servicios.
- Autenticación y autorización.
- Manejo de JWT.
- Seguridad basada en roles.
- Persistencia distribuida.
- Reservas temporales.
- Dockerización.
- Reverse Proxy.
- Gestión de infraestructura.
- Desarrollo Full Stack.
- Lectura y generación de códigos QR.

---

# 🔮 Posibles mejoras

El proyecto puede continuar evolucionando mediante:

- Integración con una pasarela de pagos real.
- Implementación de Redis para reservas temporales.
- Observabilidad con Prometheus y Grafana.
- Centralización de logs.
- Distributed tracing.
- Config Server.
- Mensajería asíncrona con RabbitMQ o Kafka.
- Mayor cobertura de pruebas unitarias e integración.
- Pipeline CI/CD.
- Despliegue automatizado en Cloud.

---

# 🎓 Contexto

Proyecto académico desarrollado como parte de la formación en **Computación e Informática**, aplicando tecnologías utilizadas en desarrollo Full Stack y arquitecturas distribuidas.

El objetivo del proyecto fue ir más allá de una aplicación CRUD tradicional, separando responsabilidades mediante microservicios e incorporando autenticación, reservas, control de acceso, infraestructura y despliegue mediante contenedores.

---

# 👨‍💻 Autor

**Miguel Alonso Villon Alcantara**

Desarrollador Full Stack Jr.

- GitHub: [@MtrXisback](https://github.com/MtrXisback)

---

⭐ Si este proyecto te resulta interesante, puedes dejar una estrella en el repositorio.
