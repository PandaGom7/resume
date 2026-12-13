package com.example.demo.domain.document.client;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
@RequiredArgsConstructor
public class AiWorkerClient {

    private final RestClient aiWorkerRestClient;

    public ProcessResponse processDocument(Long documentId, String s3Key, String fileType) {
        ProcessRequest body = new ProcessRequest(documentId, s3Key, fileType.toUpperCase());
        return aiWorkerRestClient.post()
                .uri("/api/v1/documents/process")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(ProcessResponse.class);
    }

    public AiChatResponse chat(Long documentId, String question) {
        AiChatRequest body = new AiChatRequest(documentId, question);
        return aiWorkerRestClient.post()
                .uri("/api/v1/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(AiChatResponse.class);
    }

    public record ProcessRequest(
            @JsonProperty("document_id") Long documentId,
            @JsonProperty("s3_key") String s3Key,
            @JsonProperty("file_type") String fileType
    ) {
    }

    public record AiQuestionItem(
            @JsonProperty("question_text") String questionText,
            @JsonProperty("intent_summary") String intentSummary
    ) {
    }

    public record ProcessResponse(
            @JsonProperty("document_id") Long documentId,
            @JsonProperty("chunks_count") int chunksCount,
            List<AiQuestionItem> questions
    ) {
    }

    public record AiChatRequest(
            @JsonProperty("document_id") Long documentId,
            String question
    ) {
    }

    public record AiChatResponse(
            @JsonProperty("document_id") Long documentId,
            String answer,
            List<String> sources
    ) {
    }
}
