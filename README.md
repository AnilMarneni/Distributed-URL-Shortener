# 🚀 Distributed URL Shortener (MAANG Edition)

Shortenly is a production-grade, high-performance URL shortening service designed for massive scale and sub-10ms redirection latency.

## 🏗️ Architecture
- **Distributed ID Generation**: Uses a **Snowflake** algorithm to generate globally unique, sortable IDs without database contention.
- **Cache-First Strategy**: Redis sits in front of PostgreSQL to handle high-read traffic (redirects).
- **Asynchronous Processing**: Analytics and cleanup tasks are offloaded to background workers to maintain a snappy user experience.
- **Rate Limiting**: IP-based rate limiting via Redis to prevent DDoS and abuse.

## 🛠️ Tech Stack
- **Language**: Java 25
- **Framework**: Spring Boot 4.0.6
- **Database**: PostgreSQL 15
- **Cache**: Redis 7
- **Infrastructure**: Docker & Docker Compose
- **Build Tool**: Maven

## 📂 Project Structure
```text
src/main/java/com/example/urlshortener/
├── api/             # REST Controllers
├── cache/           # Redis Abstractions
├── config/          # Bean Configurations
├── dto/             # Data Transfer Objects
├── exception/       # Global Error Handling
├── model/           # JPA Entities
├── repository/      # Spring Data JPA Repositories
├── service/         # Business Logic
├── util/            # SnowFlake & Base62 Utils
└── worker/          # Async Analytics & Cleanup
```

## 🚀 Setup & Execution

### 1. Prerequisites
- Docker & Docker Compose
- JDK 25

### 2. Launch Infrastructure
```bash
docker-compose up -d
```

### 3. Build & Run
```bash
./mvnw clean spring-boot:run
```

## 📡 API Endpoints

### Shorten URL
- **Endpoint**: `POST /api/shorten`
- **Body**: `{ "url": "https://your-long-url.com" }`
- **Response**: `{ "shortCode": "abc", "shortUrl": "http://localhost:8080/abc" }`

### Redirect
- **Endpoint**: `GET /{shortCode}`
- **Behavior**: Returns a `302 Found` with the `Location` header set to the original URL.

## 🔐 Scalability & Production Readiness
- **Stateless Design**: The application can be scaled horizontally by adding more instances behind a load balancer.
- **Database Indexing**: The `short_code` column is indexed for $O(log N)$ lookups in case of cache misses.
- **Observability**: Structured logging and async analytics provide deep insights into link performance.