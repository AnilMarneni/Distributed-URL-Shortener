package com.example.urlshortener.cache;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class RedisService {

    private final StringRedisTemplate redisTemplate;
    private static final String URL_PREFIX = "url:";
    private static final String RATE_LIMIT_PREFIX = "rate_limit:";

    public void cacheUrl(String shortCode, String longUrl, long ttlInHours) {
        try {
            redisTemplate.opsForValue().set(URL_PREFIX + shortCode, longUrl, ttlInHours, TimeUnit.HOURS);
        } catch (Exception e) {
            log.error("Failed to cache URL in Redis: {}", e.getMessage());
        }
    }

    public String getUrl(String shortCode) {
        try {
            return redisTemplate.opsForValue().get(URL_PREFIX + shortCode);
        } catch (Exception e) {
            log.error("Failed to get URL from Redis: {}", e.getMessage());
            return null;
        }
    }

    public boolean isAllowed(String clientId, int limit, int windowInSeconds) {
        try {
            String key = RATE_LIMIT_PREFIX + clientId;
            Long count = redisTemplate.opsForValue().increment(key);
            if (count != null && count == 1) {
                redisTemplate.expire(key, windowInSeconds, TimeUnit.SECONDS);
            }
            return count != null && count <= limit;
        } catch (Exception e) {
            log.error("Redis rate limiter failed, bypassing: {}", e.getMessage());
            return true; // Bypass rate limiting if Redis is down
        }
    }
}
