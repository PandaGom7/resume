package com.example.demo.domain.document.dto;

import jakarta.validation.constraints.NotBlank;

public record DocumentCreateRequest(
        @NotBlank String fileName,
        @NotBlank String s3Key,
        @NotBlank String fileType
) {
}
