package com.example.demo.domain.document.service;

import com.example.demo.domain.document.dto.PresignedUrlResponse;
import com.example.demo.global.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.time.Duration;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class S3PresignedService {

    private final S3Presigner s3Presigner;

    @Value("${aws.s3.bucket:}")
    private String bucket;

    @Value("${aws.s3.presigned-expiration-minutes:10}")
    private long expirationMinutes;

    public PresignedUrlResponse generateUploadUrl(Long userId, String fileName, String contentType) {
        if (!StringUtils.hasText(bucket) || bucket.startsWith("your-")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "S3_NOT_CONFIGURED", "AWS_S3_BUCKET이 설정되어 있지 않습니다.");
        }

        String sanitizedFileName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String s3Key = String.format("uploads/user-%d/%s_%s", userId, UUID.randomUUID(), sanitizedFileName);

        PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(s3Key)
                .contentType(contentType)
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(expirationMinutes))
                .putObjectRequest(putObjectRequest)
                .build();

        PresignedPutObjectRequest presigned = s3Presigner.presignPutObject(presignRequest);
        return new PresignedUrlResponse(presigned.url().toString(), s3Key);
    }
}
