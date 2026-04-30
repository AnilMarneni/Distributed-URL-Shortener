package com.example.urlshortener.worker;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class AnalyticsWorker {

    @Async
    public void logClick(String shortCode) {
        log.info("Async Analytics: Link {} clicked at {}", shortCode, System.currentTimeMillis());
        // In a real system, you would save this to a timeseries DB or a separate analytics table
        // For MVP, we just log it.
    }
}
