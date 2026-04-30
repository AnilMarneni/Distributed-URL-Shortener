package com.example.urlshortener.service;

import com.example.urlshortener.dto.ShortenRequest;
import com.example.urlshortener.dto.ShortenResponse;
import com.example.urlshortener.model.Url;
import com.example.urlshortener.repository.UrlRepository;
import com.example.urlshortener.util.Base62Encoder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class UrlServiceImpl implements UrlService {

    private final UrlRepository urlRepository;

    @Override
    public ShortenResponse shortenUrl(ShortenRequest request) {

        // Step 1: Save temporarily to get ID
        Url url = Url.builder()
                .longUrl(request.getUrl())
                .createdAt(LocalDateTime.now())
                .build();

        url = urlRepository.save(url);

        // Step 2: Generate short code
        String shortCode = Base62Encoder.encode(url.getId());
        url.setShortCode(shortCode);

        // Step 3: Save again
        urlRepository.save(url);

        return ShortenResponse.builder()
                .shortCode(shortCode)
                .shortUrl("http://localhost:8080/" + shortCode)
                .build();
    }
}