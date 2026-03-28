package ai.dhanush.chat_bot.controller;

import ai.dhanush.chat_bot.entity.UploadedFile;
import ai.dhanush.chat_bot.service.KnowledgeBaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import lombok.extern.slf4j.Slf4j;
import java.util.List;

@RestController
@RequestMapping("/api/knowledge-base")
@RequiredArgsConstructor
@Slf4j
public class KnowledgeBaseController {

    private final KnowledgeBaseService knowledgeBaseService;

    /**
     * Upload a document.
     * @param visibility "public" (default) or "private" (admin-only retrieval)
     *                   Only admins can upload private documents.
     */
    @PostMapping
    public String addBasicTraining(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "visibility", defaultValue = "public") String visibility,
            Authentication authentication) {

        // Only admins may create private documents
        if ("private".equalsIgnoreCase(visibility) && !isAdmin(authentication)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only admins can upload private documents.");
        }

        knowledgeBaseService.addDocuments(file.getResource(), visibility);
        return "Document added successfully";
    }

    @GetMapping
    public List<UploadedFile> getAllUploadedFiles() {
        log.info("Received request to get all uploaded files");
        List<UploadedFile> files = knowledgeBaseService.getAllUploadedFiles();
        log.info("Successfully retrieved {} files from service", files.size());
        return files;
    }

    @DeleteMapping
    public String deleteDocumentsByDocId(@RequestParam("docId") String docId) {
        knowledgeBaseService.deleteDocumentsByDocId(docId);
        return "Document deleted successfully";
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
