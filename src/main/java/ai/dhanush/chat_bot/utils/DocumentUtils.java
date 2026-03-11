package ai.dhanush.chat_bot.utils;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.core.io.Resource;

import java.util.List;
import java.util.stream.Collectors;

public class DocumentUtils {

    public static List<Document> getDocsFromPdf(Resource resource, String docId, String fileName) {
        TikaDocumentReader tikaDocumentReader = new TikaDocumentReader(resource);
        List<Document> rawDocs = tikaDocumentReader.read();
        List<Document> docAfterSplitting = splitDocs(rawDocs);
        return enrichMetadataWithDocDetails(docId, fileName, docAfterSplitting);
    }

    private static List<Document> enrichMetadataWithDocDetails(String docId,
                                                               String fileName,
                                                               List<Document> docAfterSplitting) {
        return docAfterSplitting.stream().peek(docs -> {
            docs.getMetadata().put("docId", docId);
            docs.getMetadata().put("fileName", fileName);
        }).collect(Collectors.toList());
    }

    private static List<Document> splitDocs(List<Document> rawDocs) {
        TokenTextSplitter splitter = new TokenTextSplitter(500, 100, 5, 10000, true, List.of('.', '?', '!', '\n'));
        return splitter.apply(rawDocs);
    }
}
