# 🔗 Distributed URL Shortener

A high-performance, scalable backend system that converts long URLs into short links and redirects users with minimal latency.

Built using **Spring Boot, PostgreSQL, Redis, and Docker**, this project demonstrates real-world backend architecture including caching, clean layering, and async processing.

---

## 🚀 Features

* 🔗 URL shortening (Base62 encoding)
* ⚡ Fast redirection (cache-first strategy)
* 🧠 Redis caching for low latency
* 🗄️ PostgreSQL for persistent storage
* 🧱 Clean layered architecture
* 🧪 REST APIs with DTO separation
* 🐳 Dockerized infrastructure
* 📊 (Planned) Analytics tracking

---

## 🏗️ System Architecture

> 📌 Add your architecture diagram inside the `assets/` folder and reference it below

![System Architecture](assets/Architecture.png)

### Flow Overview

```
Client → Controller → Service → Cache (Redis)
                              → DB (PostgreSQL)
```

* Cache-first lookup for fast redirects
* DB fallback on cache miss
* Stateless API for scalability

---

## 🎨 UI Preview

> 📌 Add your UI screenshots inside the `assets/` folder

### 🏠 Homepage

![Homepage](assets/Home.png)

### 🔗 To Generate

![Generating](assets/Generating.png)

### 📊 Result

![Result](assets/Result.png)

### 📊 Error

![Error](assets/Error.png)

---

## 🧱 Project Structure

```
src/main/java/com/example/urlshortener/

├── api/          # Controllers (REST endpoints)
├── service/      # Business logic
├── repository/   # Database access
├── cache/        # Redis integration
├── model/        # Entity classes
├── dto/          # Request/response objects
├── config/       # Configuration classes
├── util/         # Helper utilities (Base62, ID generation)
├── middleware/   # Filters (rate limiting, logging)
├── worker/       # Async jobs (analytics, cleanup)
├── exception/    # Global error handling
└── constants/    # App-wide constants
```

---

## ⚙️ Tech Stack

| Layer      | Technology            |
| ---------- | --------------------- |
| Backend    | Spring Boot (Java 21) |
| Database   | PostgreSQL            |
| Cache      | Redis                 |
| Build Tool | Maven                 |
| Container  | Docker                |

---

## 🐳 Docker Setup

### Start services

```bash
docker compose up -d
```

### Stop services

```bash
docker compose down
```

---

## 🔧 Configuration

Update in:

```
src/main/resources/application.properties
```

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/url_shortener
spring.datasource.username=postgres
spring.datasource.password=password

spring.jpa.hibernate.ddl-auto=update

spring.redis.host=localhost
spring.redis.port=6379
```

---

## ▶️ Running the Application

```bash
mvn spring-boot:run
```

Server starts at:

```
http://localhost:8080
```

---

## 📡 API Endpoints

### 🔗 Create Short URL

**POST** `/api/shorten`

#### Request

```json
{
  "url": "https://google.com"
}
```

#### Response

```json
{
  "shortCode": "b",
  "shortUrl": "http://localhost:8080/b"
}
```

---

### 🔁 Redirect (Next Step / Optional)

**GET** `/{shortCode}`

* Redirects to original URL
* Uses Redis for fast lookup

---

## 🧠 Key Design Decisions

* **Cache-first strategy** → Reduces DB load and latency
* **Base62 encoding** → Compact and URL-friendly short codes
* **Layered architecture** → Maintainable and scalable
* **Dockerized setup** → Easy local and production deployment

---

## ⚠️ Edge Cases Handled

* Invalid URLs
* Duplicate entries (optional improvement)
* Cache miss fallback
* Expired links (future enhancement)

---

## 🔮 Future Improvements

* 📊 Analytics dashboard (click tracking)
* ⏳ Expiry-based links
* 🚦 Rate limiting (Redis-based)
* 🌍 CDN integration
* 🔐 Authentication & user accounts
* 📦 Distributed ID generation (Snowflake)

---

## 🧪 Testing

Run tests using:

```bash
mvn test
```

---

## 👨‍💻 Author

**Anil Marneni**

---

## ⭐ Final Note

This project is designed to demonstrate **real-world backend engineering concepts**, including scalability, caching strategies, and clean architecture.

If you found this useful, consider giving it a ⭐
