package com.example.demo.domain.document.dto;

import com.example.demo.domain.document.entity.Document;
import com.example.demo.domain.document.entity.DocumentStatus;

import java.time.LocalDateTime;

public record DocumentSummaryResponse(
        Long id,
        String fileName,
        String fileType,
        DocumentStatus status,
        LocalDateTime createdAt
) {
    public static DocumentSummaryResponse from(Document doc) {
        return new DocumentSummaryResponse(
                doc.getId(),
                doc.getFileName(),
                doc.getFileType(),
                doc.getStatus(),
                doc.getCreatedAt()
        );
    }
}
