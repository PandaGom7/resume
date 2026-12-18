package com.example.demo.domain.document.dto;

public record PresignedUrlResponse(
        String uploadUrl,
        String s3Key
) {
}
