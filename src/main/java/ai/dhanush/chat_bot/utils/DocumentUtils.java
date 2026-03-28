package ai.dhanush.chat_bot.utils;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.core.io.Resource;

import java.util.List;
import java.util.stream.Collectors;

public class DocumentUtils {

    public static List<Document> getDocsFromPdf(Resource resource, String docId, String fileName, String visibility) {
        TikaDocumentReader tikaDocumentReader = new TikaDocumentReader(resource);
        List<Document> rawDocs = tikaDocumentReader.read();
        List<Document> docAfterSplitting = splitDocs(rawDocs);
        return enrichMetadataWithDocDetails(docId, fileName, visibility, docAfterSplitting);
    }

    private static List<Document> enrichMetadataWithDocDetails(String docId,
                                                               String fileName,
                                                               String visibility,
                                                               List<Document> docAfterSplitting) {
        return docAfterSplitting.stream().peek(doc -> {
            doc.getMetadata().put("docId", docId);
            doc.getMetadata().put("fileName", fileName);
            // Stored as string in PGVector JSONB metadata for filter expressions
            doc.getMetadata().put("visibility", visibility);
        }).collect(Collectors.toList());
    }

    private static List<Document> splitDocs(List<Document> rawDocs) {
        TokenTextSplitter splitter = new TokenTextSplitter(500, 100, 5, 10000, true, List.of('.', '?', '!', '\n'));
        return splitter.apply(rawDocs);
    }
}
