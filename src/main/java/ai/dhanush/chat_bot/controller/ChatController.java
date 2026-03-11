package ai.dhanush.chat_bot.controller;

import ai.dhanush.chat_bot.response.ConversationHistory;
import ai.dhanush.chat_bot.response.ConversationWithTitle;
import ai.dhanush.chat_bot.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.apache.tika.utils.StringUtils;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/new")
    public Map<String, String> createConversation() {
        return Map.of("conversationId", chatService.startConversation());
    }

    @PostMapping
    public Flux<String> chat(@RequestParam String conversationId, @RequestParam String query) {
        if (StringUtils.isEmpty(conversationId)) {
            conversationId = chatService.startConversation();
        }
        return chatService.retrieveAnswer(conversationId, query);
    }

    @GetMapping("/history/{conversationId}")
    public List<ConversationHistory> getConversationHistory(@PathVariable String conversationId) {
        return chatService.getConversationHistory(conversationId);
    }

    @GetMapping()
    public List<ConversationWithTitle> getAllConversationWithTitles() {
        return chatService.getConversationIdWithTile();
    }

    @DeleteMapping
    public String deleteConversation(@RequestParam String conversationId) {
        chatService.deleteConversation(conversationId);
        return "Conversation deleted successfully";
    }
}
