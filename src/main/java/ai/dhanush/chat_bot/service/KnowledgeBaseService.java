package ai.dhanush.chat_bot.service;

import ai.dhanush.chat_bot.entity.UploadedFile;
import ai.dhanush.chat_bot.repository.UploadedFileRepository;
import ai.dhanush.chat_bot.utils.DocumentUtils;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class KnowledgeBaseService {

    private final VectorStore vectorStore;
    private final UploadedFileRepository uploadedFileRepository;

    private void addDocuments(List<Document> documents) {
        log.info("Adding {} documents to the vector store", documents.size());
        vectorStore.add(documents);
    }

    /**
     * Ingests a PDF resource into the vector store with the given visibility.
     *
     * @param resource   the PDF resource
     * @param visibility "public" (all users) or "private" (admin only)
     */
    public void addDocuments(Resource resource, String visibility) {
        String safeVisibility = "private".equalsIgnoreCase(visibility) ? "private" : "public";
        String filename = resource.getFilename();
        String docId = UUID.randomUUID().toString();

        List<Document> documents = DocumentUtils.getDocsFromPdf(resource, docId, filename, safeVisibility);
        addDocuments(documents);

        uploadedFileRepository.save(UploadedFile
                .builder()
                .fileName(filename)
                .docId(docId)
                .uploadedAt(LocalDateTime.now())
                .visibility(safeVisibility)
                .build());

        log.info("Added document '{}' with visibility '{}' and docId '{}'", filename, safeVisibility, docId);
    }

    public List<UploadedFile> getAllUploadedFiles() {
        log.info("Querying repository for all uploaded files...");
        List<UploadedFile> files = uploadedFileRepository.findAll();
        log.info("Repository returned {} files", files.size());
        return files;
    }

    @Transactional
    public void deleteDocumentsByDocId(String docId) {
        vectorStore.delete(new Filter.Expression(Filter.ExpressionType.EQ,
                new Filter.Key("docId"), new Filter.Value(docId)));
        log.info("Deleted documents with docId: {} in vector database", docId);

        uploadedFileRepository.deleteByDocId(docId);
        log.info("Deleted documents with docId: {} in postgresql database", docId);
    }
}
