package com.example.urlshortener.worker;

import com.example.urlshortener.repository.UrlRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class CleanupWorker {

    private final UrlRepository urlRepository;

    @Scheduled(cron = "0 0 * * * *") // Run every hour
    @Transactional
    public void cleanupExpiredUrls() {
        log.info("Starting cleanup of expired URLs...");
        int deletedCount = urlRepository.deleteByExpiryDateBefore(LocalDateTime.now());
        log.info("Cleanup finished. Deleted {} expired links.", deletedCount);
    }
}
