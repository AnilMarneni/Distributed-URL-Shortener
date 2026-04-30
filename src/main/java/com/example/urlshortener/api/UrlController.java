package com.example.urlshortener.api;

import com.example.urlshortener.cache.RedisService;
import com.example.urlshortener.dto.ShortenRequest;
import com.example.urlshortener.dto.ShortenResponse;
import com.example.urlshortener.exception.CustomException;
import com.example.urlshortener.service.UrlService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequiredArgsConstructor
public class UrlController {

    private final UrlService urlService;
    private final RedisService redisService;

    @PostMapping("/api/shorten")
    public ResponseEntity<ShortenResponse> shorten(@RequestBody ShortenRequest request, HttpServletRequest servletRequest) {
        // Simple rate limiting based on IP
        String clientIp = servletRequest.getRemoteAddr();
        if (!redisService.isAllowed(clientIp, 10, 60)) {
            throw new CustomException("Rate limit exceeded. Try again in a minute.", 429);
        }

        return ResponseEntity.ok(urlService.shortenUrl(request));
    }

    @GetMapping("/{shortCode:[a-zA-Z0-9]+}")
    public ResponseEntity<Void> redirect(@PathVariable String shortCode) {
        String longUrl = urlService.getLongUrl(shortCode);
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(longUrl))
                .build();
    }
}