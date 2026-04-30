package com.example.urlshortener.service;

import com.example.urlshortener.cache.RedisService;
import com.example.urlshortener.dto.ShortenRequest;
import com.example.urlshortener.dto.ShortenResponse;
import com.example.urlshortener.model.Url;
import com.example.urlshortener.repository.UrlRepository;
import com.example.urlshortener.util.IdGenerator;
import com.example.urlshortener.worker.AnalyticsWorker;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UrlServiceTest {

    @Mock
    private UrlRepository urlRepository;
    @Mock
    private RedisService redisService;
    @Mock
    private AnalyticsWorker analyticsWorker;
    @Mock
    private IdGenerator idGenerator;

    @InjectMocks
    private UrlServiceImpl urlService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void shortenUrl_ShouldReturnResponse_WhenValidRequest() {
        // Arrange
        ShortenRequest request = new ShortenRequest();
        request.setUrl("https://google.com");
        when(idGenerator.nextId()).thenReturn(12345L);

        // Act
        ShortenResponse response = urlService.shortenUrl(request);

        // Assert
        assertNotNull(response);
        assertEquals("3D7", response.getShortCode()); // Base62 of 12345
        verify(urlRepository, times(1)).save(any(Url.class));
        verify(redisService, times(1)).cacheUrl(anyString(), anyString(), anyLong());
    }

    @Test
    void getLongUrl_ShouldReturnFromCache_WhenHit() {
        // Arrange
        String shortCode = "abc";
        String longUrl = "https://example.com";
        when(redisService.getUrl(shortCode)).thenReturn(longUrl);

        // Act
        String result = urlService.getLongUrl(shortCode);

        // Assert
        assertEquals(longUrl, result);
        verify(urlRepository, never()).findByShortCode(anyString());
        verify(analyticsWorker, times(1)).logClick(shortCode);
    }
}
