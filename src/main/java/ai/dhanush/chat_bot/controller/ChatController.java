package ai.dhanush.chat_bot.controller;

import ai.dhanush.chat_bot.response.ConversationHistory;
import ai.dhanush.chat_bot.response.ConversationWithTitle;
import ai.dhanush.chat_bot.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/new")
    public Map<String, String> createConversation(Principal principal) {
        return Map.of("conversationId", chatService.startConversation(getUserId(principal)));
    }

    @PostMapping
    public Flux<String> chat(
            @RequestParam String conversationId,
            @RequestParam String query,
            @RequestHeader(value = "X-Google-Access-Token", required = false) String googleAccessToken,
            Principal principal,
            Authentication authentication) {
        return chatService.retrieveAnswer(
                conversationId,
                getUserId(principal),
                query,
                googleAccessToken,
                isAdmin(authentication));
    }

    @GetMapping("/history/{conversationId}")
    public List<ConversationHistory> getConversationHistory(@PathVariable String conversationId, Principal principal) {
        return chatService.getConversationHistory(conversationId, getUserId(principal));
    }

    @GetMapping()
    public List<ConversationWithTitle> getAllConversationWithTitles(Principal principal) {
        return chatService.getConversationIdWithTile(getUserId(principal));
    }

    @DeleteMapping
    public String deleteConversation(@RequestParam String conversationId, Principal principal) {
        chatService.deleteConversation(conversationId, getUserId(principal));
        return "Conversation deleted successfully";
    }

    private String getUserId(Principal principal) {
        return principal != null ? principal.getName() : "anonymousUser";
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
