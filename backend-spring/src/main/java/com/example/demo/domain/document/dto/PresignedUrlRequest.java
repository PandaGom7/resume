package com.example.demo.domain.document.dto;

import jakarta.validation.constraints.NotBlank;

public record PresignedUrlRequest(
        @NotBlank String fileName,
        @NotBlank String contentType
) {
}
