package ai.dhanush.chat_bot.service;

import ai.dhanush.chat_bot.response.ConversationHistory;
import ai.dhanush.chat_bot.response.ConversationWithTitle;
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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;
import reactor.core.publisher.Flux;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final VectorStore vectorStore;
    private final ChatModel chatModel;
    private final ChatMemoryRepository chatMemoryRepository;

    private final TreeMap<String, ConversationWithTitle> conversationTitleMap = new TreeMap<>();

    @Value("classpath:prompts/rag-system-message.txt")
    private Resource ragResource;
    @Value("classpath:prompts/title-generation-message.txt")
    private Resource titleGenerationResource;

    public String startConversation() {
        String conversationId = UUID.randomUUID().toString();
        chatMemoryRepository.saveAll(conversationId, new ArrayList<>());
        return conversationId;
    }

    public Flux<String> retrieveAnswer(String conversationId, String query) {
        log.info("Received query: {}", query);

        RetrievalAugmentationAdvisor retrievalAugmentationAdvisor = RetrievalAugmentationAdvisor
                .builder()
                .documentRetriever(VectorStoreDocumentRetriever.builder()
                        //Can add filter expression here to filter documents based on metadata
                        //Or can add at the time of querying
                        .similarityThreshold(0.50)
                        .vectorStore(vectorStore)
                        .build())
                .queryAugmenter(ContextualQueryAugmenter.builder()
                        .allowEmptyContext(true)
                        .build())
                .build();

        ChatMemory chatMemory = MessageWindowChatMemory.builder()
                .chatMemoryRepository(chatMemoryRepository)
                .maxMessages(10)
                .build();

        MessageChatMemoryAdvisor chatMemoryAdvisor = MessageChatMemoryAdvisor
                .builder(chatMemory).build();

        ChatClient chatClient = ChatClient.builder(chatModel)
                .defaultAdvisors(chatMemoryAdvisor, retrievalAugmentationAdvisor)
                .defaultSystem(ragResource)
                .build();

        if (!conversationTitleMap.containsKey(conversationId)||
            conversationTitleMap.get(conversationId).title() == null ||
            conversationTitleMap.get(conversationId).title().equalsIgnoreCase("New Chat")) {
            String title = generateTitleForConversation(query);
            conversationTitleMap.put(conversationId, new ConversationWithTitle(conversationId, title));
        }


        return chatClient.prompt()
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .user(query)
                .stream().content();
    }

    public List<ConversationHistory> getConversationHistory(String conversationId) {
        List<Message> byConversationId = chatMemoryRepository.findByConversationId(conversationId);

        return byConversationId.stream()
                .map(message -> new ConversationHistory(message.getMessageType().getValue(),
                        message.getText()))
                .collect(Collectors.toList());
    }

    public List<ConversationWithTitle> getConversationIdWithTile() {
//        List<String> conversationIds = chatMemoryRepository.findConversationIds();
//        conversationIds.forEach(id-> {
//            if (!conversationTitleMap.containsKey(id) ||
//            conversationTitleMap.get(id).title() == null ||
//            conversationTitleMap.get(id).title().equalsIgnoreCase("New Chat")) {
//                String title = chatMemoryRepository.findByConversationId(id).get(0).getText();
//                String title = generateTitleForConversation(chatMemoryRepository.findByConversationId(id));
//                conversationTitleMap.put(id, new ConversationWithTitle(id, title));
//            }
//        });
        List<ConversationWithTitle> conversationWithTitles = new ArrayList<>(conversationTitleMap.values());
//        Collections.reverse(conversationWithTitles);
        return conversationWithTitles;
    }

//    private String generateTitleForConversation(List<Message> messages) {
//
//        if (CollectionUtils.isEmpty(messages)) {
//            return "New Chat";
//        }
//        String conversation = messages.stream().map(m -> m.getMessageType().getValue() + ": " + m.getText())
//                .collect(Collectors.joining("\n"));
//
//        return ChatClient.builder(chatModel).build()
//                .prompt()
//                .system(titleGenerationResource)
//                .user("Conversation: " + conversation)
//                .call().content();
//    }

    private String generateTitleForConversation(String query) {
        return ChatClient.builder(chatModel).build()
                .prompt()
                .system(titleGenerationResource)
                .user(query)
                .call().content();
    }

    public void deleteConversation(String conversationId) {
        chatMemoryRepository.deleteByConversationId(conversationId);
        conversationTitleMap.remove(conversationId);
        log.info("Deleted conversation with id: {}", conversationId);
    }
}
