package com.example.demo.domain.document.dto;

import com.example.demo.domain.document.entity.Document;
import com.example.demo.domain.document.entity.DocumentStatus;

import java.time.LocalDateTime;
import java.util.List;

public record DocumentDetailResponse(
        Long id,
        String fileName,
        String s3Key,
        String fileType,
        DocumentStatus status,
        LocalDateTime createdAt,
        List<InterviewQuestionDto> questions
) {
    public static DocumentDetailResponse of(Document doc, List<InterviewQuestionDto> questions) {
        return new DocumentDetailResponse(
                doc.getId(),
                doc.getFileName(),
                doc.getS3Key(),
                doc.getFileType(),
                doc.getStatus(),
                doc.getCreatedAt(),
                questions
        );
    }
}
