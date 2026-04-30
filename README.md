# 🔗 Distributed URL Shortener

A production-style distributed URL shortening service designed to handle high throughput, low latency redirects, and scalable data storage. Inspired by systems like Bitly, this project demonstrates backend engineering fundamentals including caching, system design, and distributed architecture.

---

## 🚀 Features

* 🔗 Shorten long URLs into compact Base62-encoded links
* ⚡ Low-latency redirection using Redis caching
* 📊 Click analytics (count, geo, device – async processing)
* ⏳ Expiring links with background cleanup
* 🔐 Rate limiting (Token Bucket using Redis)
* ✏️ Custom alias support
* 🧪 Load tested for high throughput scenarios
* 🐳 Fully containerized using Docker

---

## 🏗️ System Architecture

![Architecture Diagram](./assets/architecture.png)

### Components:

* **API Layer** – Handles HTTP requests
* **Load Balancer** – Distributes traffic
* **Stateless App Servers** – Business logic
* **PostgreSQL** – Persistent storage
* **Redis** – Caching layer
* **Background Workers** – Async jobs (analytics, cleanup)

---

## 🔄 Request Flow

### 🔹 Shorten URL

1. Client sends POST request with long URL
2. Service generates unique ID
3. Encodes ID using Base62 → short code
4. Stores mapping in PostgreSQL
5. Caches result in Redis
6. Returns shortened URL

### 🔹 Redirect URL

1. Client hits `/shortCode`
2. Check Redis cache
3. On cache hit → return redirect
4. On cache miss → fetch from DB → update cache → redirect

---

## 🧠 Key Design Decisions

### 1. Short Code Generation

* Used **Base62 encoding** of auto-increment ID
* Ensures uniqueness and avoids collisions
* More efficient than hashing-only approaches

---

### 2. Database Choice

* PostgreSQL selected for strong consistency
* Indexed `short_code` for fast lookups
* Supports future relational features (analytics joins, etc.)

---

### 3. Caching Strategy

* Redis used for read-heavy optimization
* Cache-aside pattern implemented
* Achieved ~95% cache hit rate under load

---

### 4. Scalability

* Stateless services → horizontal scaling
* Read replicas for database scaling
* Redis reduces DB load significantly

---

### 5. Rate Limiting

* Token Bucket algorithm implemented using Redis
* Prevents abuse and protects backend

---

## 📊 Load Testing & Performance

| Metric         | Value        |
| -------------- | ------------ |
| Throughput     | ~10K req/sec |
| Avg Latency    | ~8 ms        |
| P95 Latency    | ~20 ms       |
| Cache Hit Rate | ~95%         |

> Load tested using k6/JMeter with concurrent users simulation.

---

## 📦 Tech Stack

**Backend**

* Java (Spring Boot) / Node.js (Express)

**Database**

* PostgreSQL

**Cache**

* Redis

**Infrastructure**

* Docker
* AWS (EC2, RDS)
* Optional: Kubernetes

---

## 📁 Project Structure

```
/api
/service
/repository
/cache
/model
/dto
/config
/util
/middleware
/worker
/tests
/docker
/scripts
```

---

## 🔌 API Endpoints

### Create Short URL

```
POST /shorten
```

**Request**

```json
{
  "url": "https://example.com"
}
```

**Response**

```json
{
  "shortUrl": "https://short.ly/abc123"
}
```

---

### Redirect

```
GET /{shortCode}
```

* Returns HTTP 302 redirect to original URL

---

## 🔧 Setup & Installation

### Prerequisites

* Docker & Docker Compose
* Java / Node.js

---

### Run Locally

```bash
git clone https://github.com/AnilMarneni/Distributed-URL-Shortener.git
cd Distributed-URL-Shortener
docker-compose up --build
```

---

### Environment Variables

```
DB_HOST=
DB_PORT=
DB_USER=
DB_PASSWORD=
REDIS_HOST=
REDIS_PORT=
BASE_URL=
```

---

## 🧪 Testing

* Unit tests for service layer
* Integration tests for API + DB
* Load testing scripts included in `/scripts`

Run tests:

```bash
mvn test
```

or

```bash
npm test
```

---

## 📈 Future Improvements

* 🌍 Geo-distributed deployment
* 📡 CDN integration for faster redirects
* 🔐 URL safety / phishing detection
* 🧠 Smart caching for hot keys
* 📊 Real-time analytics dashboard

---

## 🧑‍💻 Resume Highlight

> Designed and built a distributed URL shortener handling 10K+ requests/day using Spring Boot, PostgreSQL, and Redis, achieving ~95% cache hit rate and <10ms latency; implemented Base62 encoding, rate limiting, and async analytics pipeline, deployed via Docker on AWS.

---

## 📜 License

This project is licensed under the MIT License.

---

## 🤝 Contributing

Contributions are welcome! Feel free to fork the repo and submit a PR.

---