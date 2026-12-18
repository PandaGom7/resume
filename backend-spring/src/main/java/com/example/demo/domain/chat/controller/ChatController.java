package com.example.demo.domain.chat.controller;

import com.example.demo.domain.chat.dto.ChatMessageDto;
import com.example.demo.domain.chat.dto.ChatRequest;
import com.example.demo.domain.chat.dto.ChatResponse;
import com.example.demo.domain.chat.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/documents/{documentId}/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping
    public List<ChatMessageDto> getHistory(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long documentId
    ) {
        return chatService.getChatHistory(userId, documentId);
    }

    @PostMapping
    public ChatResponse ask(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long documentId,
            @Valid @RequestBody ChatRequest request
    ) {
        return chatService.askQuestion(userId, documentId, request);
    }

    @DeleteMapping
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void clearHistory(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long documentId
    ) {
        chatService.clearChatHistory(userId, documentId);
    }
}
