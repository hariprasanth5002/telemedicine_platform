package com.telemedicine.ai;

import com.telemedicine.ai.dto.ChatRequest;
import com.telemedicine.ai.dto.ChatResponse;
import com.telemedicine.ai.provider.AiProvider;
import com.telemedicine.ai.service.AiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller exposing AI Medical Assistant endpoints.
 */
@RestController
@RequestMapping
public class AiController {

    @Autowired
    private AiService aiService;

    @Autowired
    private AiProvider aiProvider;

    /**
     * Endpoint for medical AI chat interactions.
     * Mapped to both /api/ai/chat and /api/v1/ai/chat.
     *
     * @param request JSON containing user message
     * @return ChatResponse containing reply, provider, and timestamp
     */
    @PostMapping({"/api/ai/chat", "/api/v1/ai/chat"})
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatRequest request) {
        ChatResponse response = aiService.processChat(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Returns the currently configured AI provider/model name.
     * Useful for the frontend to display which model is active.
     */
    @GetMapping({"/api/ai/models", "/api/v1/ai/models"})
    public ResponseEntity<Map<String, String>> getModelInfo() {
        return ResponseEntity.ok(Map.of(
            "provider", aiProvider.getProviderName(),
            "status", "active"
        ));
    }
}
