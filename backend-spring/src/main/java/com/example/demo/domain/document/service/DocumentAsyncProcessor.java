package com.example.demo.domain.document.service;

import com.example.demo.domain.document.client.AiWorkerClient;
import com.example.demo.domain.document.entity.Document;
import com.example.demo.domain.document.entity.DocumentStatus;
import com.example.demo.domain.document.entity.InterviewQuestion;
import com.example.demo.domain.document.repository.DocumentRepository;
import com.example.demo.domain.document.repository.InterviewQuestionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentAsyncProcessor {

    private final DocumentRepository documentRepository;
    private final InterviewQuestionRepository interviewQuestionRepository;
    private final AiWorkerClient aiWorkerClient;

    @Async("documentTaskExecutor")
    public void processAsync(Long documentId) {
        Document document = documentRepository.findById(documentId).orElse(null);
        if (document == null) {
            log.warn("비동기 처리 대상 문서를 찾을 수 없습니다. documentId={}", documentId);
            return;
        }

        try {
            document.updateStatus(DocumentStatus.PROCESSING);
            documentRepository.save(document);

            AiWorkerClient.ProcessResponse response = aiWorkerClient.processDocument(
                    document.getId(),
                    document.getS3Key(),
                    document.getFileType()
            );

            if (response != null && response.questions() != null) {
                List<InterviewQuestion> entities = response.questions().stream()
                        .map(q -> InterviewQuestion.builder()
                                .document(document)
                                .questionText(q.questionText())
                                .intentSummary(q.intentSummary())
                                .build())
                        .toList();
                interviewQuestionRepository.saveAll(entities);
            }

            document.updateStatus(DocumentStatus.COMPLETED);
            documentRepository.save(document);
            log.info("문서 비동기 인덱싱 및 질문 생성 완료: documentId={}", documentId);
        } catch (Exception e) {
            log.error("문서 비동기 처리 실패: documentId={}", documentId, e);
            document.updateStatus(DocumentStatus.FAILED);
            documentRepository.save(document);
        }
    }
}
