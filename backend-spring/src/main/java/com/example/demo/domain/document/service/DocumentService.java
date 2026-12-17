package com.example.demo.domain.document.service;

import com.example.demo.domain.chat.repository.ChatMessageRepository;
import com.example.demo.domain.document.dto.DocumentCreateRequest;
import com.example.demo.domain.document.dto.DocumentDetailResponse;
import com.example.demo.domain.document.dto.DocumentSummaryResponse;
import com.example.demo.domain.document.dto.InterviewQuestionDto;
import com.example.demo.domain.document.entity.Document;
import com.example.demo.domain.document.entity.DocumentStatus;
import com.example.demo.domain.document.repository.DocumentRepository;
import com.example.demo.domain.document.repository.InterviewQuestionRepository;
import com.example.demo.domain.user.entity.User;
import com.example.demo.domain.user.repository.UserRepository;
import com.example.demo.global.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final InterviewQuestionRepository interviewQuestionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final DocumentAsyncProcessor documentAsyncProcessor;

    public DocumentSummaryResponse registerDocument(Long userId, DocumentCreateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "사용자를 찾을 수 없습니다."));

        Document document = Document.builder()
                .user(user)
                .fileName(request.fileName())
                .s3Key(request.s3Key())
                .fileType(request.fileType().toUpperCase())
                .status(DocumentStatus.PENDING)
                .build();

        // DB 커밋 후 비동기 스레드가 안전하게 조회할 수 있도록 save 완료 후 호출
        Document saved = documentRepository.save(document);
        documentAsyncProcessor.processAsync(saved.getId());

        return DocumentSummaryResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<DocumentSummaryResponse> getMyDocuments(Long userId) {
        return documentRepository.findAllByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(DocumentSummaryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDetailResponse getDocumentDetail(Long userId, Long documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없거나 접근 권한이 없습니다."));

        List<InterviewQuestionDto> questions = interviewQuestionRepository
                .findAllByDocumentIdOrderByIdAsc(documentId).stream()
                .map(InterviewQuestionDto::from)
                .toList();

        return DocumentDetailResponse.of(document, questions);
    }

    @Transactional
    public void deleteDocument(Long userId, Long documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없거나 접근 권한이 없습니다."));

        chatMessageRepository.deleteAllByDocumentId(documentId);
        interviewQuestionRepository.deleteAllByDocumentId(documentId);
        documentRepository.delete(document);
    }
}
