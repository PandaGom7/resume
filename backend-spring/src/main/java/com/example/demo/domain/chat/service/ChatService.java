package com.example.demo.domain.chat.service;

import com.example.demo.domain.chat.dto.ChatMessageDto;
import com.example.demo.domain.chat.dto.ChatRequest;
import com.example.demo.domain.chat.dto.ChatResponse;
import com.example.demo.domain.chat.entity.ChatMessage;
import com.example.demo.domain.chat.entity.ChatRole;
import com.example.demo.domain.chat.repository.ChatMessageRepository;
import com.example.demo.domain.document.client.AiWorkerClient;
import com.example.demo.domain.document.entity.Document;
import com.example.demo.domain.document.repository.DocumentRepository;
import com.example.demo.global.exception.ApiException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final DocumentRepository documentRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AiWorkerClient aiWorkerClient;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getChatHistory(Long userId, Long documentId) {
        documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없거나 접근 권한이 없습니다."));

        return chatMessageRepository.findAllByDocumentIdOrderByCreatedAtAsc(documentId).stream()
                .map(msg -> ChatMessageDto.from(msg, deserializeSources(msg.getSourcesJson())))
                .toList();
    }

    @Transactional
    public void clearChatHistory(Long userId, Long documentId) {
        documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없거나 접근 권한이 없습니다."));
        chatMessageRepository.deleteAllByDocumentId(documentId);
    }

    public ChatResponse askQuestion(Long userId, Long documentId, ChatRequest request) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "문서를 찾을 수 없거나 접근 권한이 없습니다."));

        // 1. 사용자 질문 저장
        chatMessageRepository.save(ChatMessage.builder()
                .document(document)
                .role(ChatRole.USER)
                .content(request.question())
                .build());

        // 2. FastAPI(ai-worker) RAG 호출
        AiWorkerClient.AiChatResponse aiResponse = aiWorkerClient.chat(documentId, request.question());
        String answer = aiResponse != null && aiResponse.answer() != null
                ? aiResponse.answer()
                : "답변을 생성하지 못했습니다.";
        List<String> sources = aiResponse != null && aiResponse.sources() != null
                ? aiResponse.sources()
                : Collections.emptyList();

        // 3. AI 답변 및 참고 근거 청크 저장
        chatMessageRepository.save(ChatMessage.builder()
                .document(document)
                .role(ChatRole.ASSISTANT)
                .content(answer)
                .sourcesJson(serializeSources(sources))
                .build());

        return new ChatResponse(documentId, answer, sources);
    }

    private String serializeSources(List<String> sources) {
        if (sources == null || sources.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(sources);
        } catch (Exception e) {
            return null;
        }
    }

    private List<String> deserializeSources(String sourcesJson) {
        if (sourcesJson == null || sourcesJson.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(sourcesJson, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
