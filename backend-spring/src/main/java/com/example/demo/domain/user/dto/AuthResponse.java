package com.example.demo.domain.user.dto;

public record AuthResponse(
        Long userId,
        String email,
        String nickname,
        String accessToken
) {
}
