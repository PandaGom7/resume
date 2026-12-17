package com.example.demo.domain.document.controller;

import com.example.demo.domain.document.dto.*;
import com.example.demo.domain.document.service.DocumentService;
import com.example.demo.domain.document.service.S3PresignedService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final S3PresignedService s3PresignedService;
    private final DocumentService documentService;

    @PostMapping("/presigned-url")
    public PresignedUrlResponse getPresignedUrl(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody PresignedUrlRequest request
    ) {
        return s3PresignedService.generateUploadUrl(userId, request.fileName(), request.contentType());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public DocumentSummaryResponse registerDocument(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody DocumentCreateRequest request
    ) {
        return documentService.registerDocument(userId, request);
    }

    @GetMapping
    public List<DocumentSummaryResponse> getMyDocuments(@AuthenticationPrincipal Long userId) {
        return documentService.getMyDocuments(userId);
    }

    @GetMapping("/{documentId}")
    public DocumentDetailResponse getDocumentDetail(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long documentId
    ) {
        return documentService.getDocumentDetail(userId, documentId);
    }

    @DeleteMapping("/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long documentId
    ) {
        documentService.deleteDocument(userId, documentId);
    }
}
