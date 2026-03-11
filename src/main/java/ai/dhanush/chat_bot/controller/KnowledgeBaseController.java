package ai.dhanush.chat_bot.controller;

import ai.dhanush.chat_bot.entity.UploadedFile;
import ai.dhanush.chat_bot.service.KnowledgeBaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/knowledge-base")
@RequiredArgsConstructor
public class KnowledgeBaseController {

    private final KnowledgeBaseService knowledgeBaseService;

    @PostMapping
    public String addBasicTraining(@RequestParam("file") MultipartFile file) {
        knowledgeBaseService.addDocuments(file.getResource());
        return "Document added successfully";
    }

    @GetMapping
    public List<UploadedFile> getAllUploadedFiles() {
        return knowledgeBaseService.getAllUploadedFiles();
    }

    @DeleteMapping
    public String deleteDocumentsByDocId(@RequestParam("docId") String docId) {
        knowledgeBaseService.deleteDocumentsByDocId(docId);
        return "Document deleted successfully";
    }
}
