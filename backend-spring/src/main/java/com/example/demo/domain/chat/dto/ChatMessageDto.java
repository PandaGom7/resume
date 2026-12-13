package com.example.demo.domain.chat.dto;

import com.example.demo.domain.chat.entity.ChatMessage;
import com.example.demo.domain.chat.entity.ChatRole;

import java.time.LocalDateTime;

public record ChatMessageDto(
        Long id,
        ChatRole role,
        String content,
        LocalDateTime createdAt
) {
    public static ChatMessageDto from(ChatMessage msg) {
        return new ChatMessageDto(msg.getId(), msg.getRole(), msg.getContent(), msg.getCreatedAt());
    }
}
