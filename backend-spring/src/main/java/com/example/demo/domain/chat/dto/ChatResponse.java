package com.example.demo.domain.chat.dto;

import java.util.List;

public record ChatResponse(
        Long documentId,
        String answer,
        List<String> sources
) {
}
