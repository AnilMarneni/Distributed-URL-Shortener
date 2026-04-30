package com.example.urlshortener.service;

import com.example.urlshortener.dto.ShortenRequest;
import com.example.urlshortener.dto.ShortenResponse;

public interface UrlService {
    ShortenResponse shortenUrl(ShortenRequest request);
    String getLongUrl(String shortCode);
}