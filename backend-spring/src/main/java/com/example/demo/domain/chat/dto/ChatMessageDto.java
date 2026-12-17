package com.example.demo.domain.chat.dto;

import com.example.demo.domain.chat.entity.ChatMessage;
import com.example.demo.domain.chat.entity.ChatRole;

import java.time.LocalDateTime;
import java.util.List;

public record ChatMessageDto(
        Long id,
        ChatRole role,
        String content,
        LocalDateTime createdAt,
        List<String> sources
) {
    public static ChatMessageDto from(ChatMessage msg, List<String> sources) {
        return new ChatMessageDto(msg.getId(), msg.getRole(), msg.getContent(), msg.getCreatedAt(), sources);
    }
}
