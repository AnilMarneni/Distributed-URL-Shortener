package com.example.urlshortener.service;

import com.example.urlshortener.cache.RedisService;
import com.example.urlshortener.dto.ShortenRequest;
import com.example.urlshortener.dto.ShortenResponse;
import com.example.urlshortener.exception.CustomException;
import com.example.urlshortener.model.Url;
import com.example.urlshortener.repository.UrlRepository;
import com.example.urlshortener.util.Base62Encoder;
import com.example.urlshortener.util.IdGenerator;
import com.example.urlshortener.worker.AnalyticsWorker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.validator.routines.UrlValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class UrlServiceImpl implements UrlService {

    private final UrlRepository urlRepository;
    private final RedisService redisService;
    private final AnalyticsWorker analyticsWorker;
    private final IdGenerator idGenerator;

    @Override
    @Transactional
    public ShortenResponse shortenUrl(ShortenRequest request) {
        log.info("Shortening URL: {}", request.getUrl());

        // Server-side validation
        UrlValidator validator = new UrlValidator(new String[]{"http", "https"});
        if (!validator.isValid(request.getUrl())) {
            throw new CustomException("Invalid URL format. Please provide a valid http/https link.", 400);
        }

        long id = idGenerator.nextId();
        String shortCode = Base62Encoder.encode(id);

        Url url = Url.builder()
                .id(id)
                .shortCode(shortCode)
                .longUrl(request.getUrl())
                .createdAt(LocalDateTime.now())
                .expiryDate(LocalDateTime.now().plusDays(30))
                .build();

        urlRepository.save(url);
        redisService.cacheUrl(shortCode, request.getUrl(), 24);

        return ShortenResponse.builder()
                .shortCode(shortCode)
                .shortUrl("http://localhost:8081/" + shortCode)
                .build();
    }

    @Override
    public String getLongUrl(String shortCode) {
        log.info("Retrieving long URL for code: {}", shortCode);

        String cachedUrl = redisService.getUrl(shortCode);
        if (cachedUrl != null) {
            analyticsWorker.logClick(shortCode);
            return cachedUrl;
        }

        Url url = urlRepository.findByShortCode(shortCode)
                .orElseThrow(() -> new CustomException("Short URL not found", 404));

        if (url.getExpiryDate() != null && url.getExpiryDate().isBefore(LocalDateTime.now())) {
            urlRepository.delete(url);
            throw new CustomException("Short URL has expired", 410);
        }

        redisService.cacheUrl(shortCode, url.getLongUrl(), 24);
        analyticsWorker.logClick(shortCode);

        return url.getLongUrl();
    }
}