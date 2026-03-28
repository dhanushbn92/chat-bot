package ai.dhanush.chat_bot.service;

import ai.dhanush.chat_bot.response.ConversationHistory;
import ai.dhanush.chat_bot.response.ConversationWithTitle;
import ai.dhanush.chat_bot.tools.GoogleCalendarTool;
import ai.dhanush.chat_bot.tools.TimeTool;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.rag.advisor.RetrievalAugmentationAdvisor;
import org.springframework.ai.rag.generation.augmentation.ContextualQueryAugmenter;
import org.springframework.ai.rag.retrieval.search.VectorStoreDocumentRetriever;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;


@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final VectorStore vectorStore;
    private final ChatModel chatModel;
    private final ChatMemoryRepository chatMemoryRepository;
    private final ai.dhanush.chat_bot.repository.ConversationRepository conversationRepository;

    @Value("classpath:prompts/rag-system-message.txt")
    private Resource ragResource;
    @Value("classpath:prompts/title-generation-message.txt")
    private Resource titleGenerationResource;

    public String startConversation(String userId) {
        String conversationId = UUID.randomUUID().toString();
        
        if (!"anonymousUser".equals(userId)) {
            ai.dhanush.chat_bot.entity.Conversation conversation = ai.dhanush.chat_bot.entity.Conversation.builder()
                    .conversationId(conversationId)
                    .userId(userId)
                    .title("New Journey")
                    .createdAt(LocalDateTime.now())
                    .build();
            
            conversationRepository.save(conversation);
        }
        
        chatMemoryRepository.saveAll(conversationId, new ArrayList<>());
        return conversationId;
    }

    public Flux<String> retrieveAnswer(String conversationId, String userId, String query, String googleAccessToken, boolean isAdmin) {
        log.info("Received query for conversation {}: {} (admin={})", conversationId, query, isAdmin);

        ai.dhanush.chat_bot.entity.Conversation conversation = null;
        if (!"anonymousUser".equals(userId)) {
            // Verify ownership
            conversation = conversationRepository
                    .findByConversationIdAndUserId(conversationId, userId)
                    .orElseThrow(() -> new RuntimeException("Conversation not found or access denied"));
        }

        // Non-admins only see public documents; admins see everything
        VectorStoreDocumentRetriever.Builder retrieverBuilder = VectorStoreDocumentRetriever.builder()
                .similarityThreshold(0.50)
                .topK(2)
                .vectorStore(vectorStore);

        if (!isAdmin) {
            retrieverBuilder.filterExpression(
                    new Filter.Expression(Filter.ExpressionType.EQ,
                            new Filter.Key("visibility"),
                            new Filter.Value("public")));
        }

        RetrievalAugmentationAdvisor retrievalAugmentationAdvisor = RetrievalAugmentationAdvisor
                .builder()
                .documentRetriever(retrieverBuilder.build())
                .queryAugmenter(ContextualQueryAugmenter.builder()
                        .allowEmptyContext(true)
                        .build())
                .build();

        ChatMemory chatMemory = MessageWindowChatMemory.builder()
                .chatMemoryRepository(chatMemoryRepository)
                .maxMessages(4)
                .build();

        MessageChatMemoryAdvisor chatMemoryAdvisor = MessageChatMemoryAdvisor
                .builder(chatMemory).build();

        log.info("Configuring ChatClient with tools. Token present: {}", (googleAccessToken != null && !googleAccessToken.isBlank()));
        ChatClient.Builder chatClientBuilder = ChatClient.builder(chatModel)
                .defaultAdvisors(chatMemoryAdvisor, retrievalAugmentationAdvisor)
                .defaultAdvisors(new org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor())
                .defaultSystem(ragResource)
                .defaultTools(new TimeTool(), new GoogleCalendarTool(googleAccessToken));

        if (conversation != null && (conversation.getTitle() == null ||
                conversation.getTitle().equalsIgnoreCase("New Journey") ||
                conversation.getTitle().equalsIgnoreCase("New Chat"))) {
            String title = generateTitleForConversation(query);
            // Truncate to ensure it fits in character varying(255)
            if (title != null && title.length() > 250) {
                title = title.substring(0, 247) + "...";
            }
            conversation.setTitle(title);
            conversationRepository.save(conversation);
        }

        return chatClientBuilder.build().prompt()
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .user(query)
                .stream().content();
    }

    public List<ConversationHistory> getConversationHistory(String conversationId, String userId) {
        if (!"anonymousUser".equals(userId)) {
            // Verify ownership before returning history
            conversationRepository.findByConversationIdAndUserId(conversationId, userId)
                    .orElseThrow(() -> new RuntimeException("Access denied"));
        }

        List<Message> byConversationId = chatMemoryRepository.findByConversationId(conversationId);

        return byConversationId.stream()
                .map(message -> new ConversationHistory(message.getMessageType().getValue(),
                        message.getText()))
                .collect(Collectors.toList());
    }

    public List<ConversationWithTitle> getConversationIdWithTile(String userId) {
        if ("anonymousUser".equals(userId)) {
            return Collections.emptyList();
        }
        return conversationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(c -> new ConversationWithTitle(c.getConversationId(), c.getTitle()))
                .collect(Collectors.toList());
    }

    private String generateTitleForConversation(String query) {
        return ChatClient.builder(chatModel).build()
                .prompt()
                .system(titleGenerationResource)
                .user(query)
                .call().content();
    }

    public void deleteConversation(String conversationId, String userId) {
        ai.dhanush.chat_bot.entity.Conversation conversation = conversationRepository
                .findByConversationIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new RuntimeException("Access denied"));

        chatMemoryRepository.deleteByConversationId(conversationId);
        conversationRepository.delete(conversation);
        log.info("Deleted conversation with id: {} for user: {}", conversationId, userId);
    }
}
