package com.example.demo.domain.document.dto;

import com.example.demo.domain.document.entity.InterviewQuestion;

public record InterviewQuestionDto(
        Long id,
        String questionText,
        String intentSummary
) {
    public static InterviewQuestionDto from(InterviewQuestion q) {
        return new InterviewQuestionDto(q.getId(), q.getQuestionText(), q.getIntentSummary());
    }
}
