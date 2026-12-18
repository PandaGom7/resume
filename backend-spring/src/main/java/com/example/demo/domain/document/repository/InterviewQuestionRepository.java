package com.example.demo.domain.document.repository;

import com.example.demo.domain.document.entity.InterviewQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InterviewQuestionRepository extends JpaRepository<InterviewQuestion, Long> {
    List<InterviewQuestion> findAllByDocumentIdOrderByIdAsc(Long documentId);
    void deleteAllByDocumentId(Long documentId);
}
