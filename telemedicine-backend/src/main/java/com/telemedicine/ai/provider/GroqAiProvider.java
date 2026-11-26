package com.telemedicine.ai.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Groq AI Provider implementation.
 * Connects to the Groq API (https://api.groq.com/openai/v1/chat/completions)
 * using the model specified in application configuration.
 */
@Primary
@Component
public class GroqAiProvider implements AiProvider {

    private static final Logger logger = LoggerFactory.getLogger(GroqAiProvider.class);

    @Value("${groq.api.key}")
    private String apiKey;

    @Value("${groq.base-url:https://api.groq.com/openai/v1/chat/completions}")
    private String baseUrl;

    @Value("${groq.model:openai/gpt-oss-120b}")
    private String model;

    @Value("${groq.timeout:60}")
    private int timeoutSeconds;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getProviderName() {
        return "Groq (" + model + ")";
    }

    @Override
    public String generateResponse(String userPrompt, String systemPrompt) {
        if (apiKey == null || apiKey.isBlank() || apiKey.equals("YOUR_GROQ_API_KEY_HERE")) {
            logger.error("Groq AI Error: API Key is missing. Current key value: '{}'", apiKey);
            throw new RuntimeException("Groq AI Service Error: API key is missing or invalid. Please configure GROQ_API_KEY in .env or application.properties.");
        }

        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(Math.min(timeoutSeconds, 10)))
                .build();

        try {
            Map<String, Object> body = new HashMap<>();
            body.put("model", model);
            
            List<Map<String, String>> messages = List.of(
                    Map.of("role", "system", "content", systemPrompt),
                    Map.of("role", "user", "content", userPrompt)
            );
            body.put("messages", messages);
            body.put("temperature", 0.7);

            String jsonPayload = objectMapper.writeValueAsString(body);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode messageNode = root.path("choices").get(0).path("message").path("content");
                if (!messageNode.isMissingNode() && !messageNode.asText().isBlank()) {
                    return messageNode.asText().trim();
                }
                throw new RuntimeException("Groq returned an empty response from model '" + model + "'.");
            }

            // Parse error details from Groq response body
            String rawBody = response.body();
            String groqMessage = rawBody;
            try {
                JsonNode errNode = objectMapper.readTree(rawBody).path("error").path("message");
                if (!errNode.isMissingNode()) groqMessage = errNode.asText();
            } catch (Exception ignore) {}

            logger.error("Groq API returned HTTP {}: {}", response.statusCode(), rawBody);

            if (response.statusCode() == 429) {
                throw new RuntimeException(
                    "AI quota exhausted for this API key. The Groq limit has been reached. " +
                    "Details: " + groqMessage + ". " +
                    "Please wait for the quota to reset or supply a new GROQ_API_KEY."
                );
            } else if (response.statusCode() == 404) {
                throw new RuntimeException(
                    "AI model '" + model + "' was not found on Groq (HTTP 404). " +
                    "Update GROQ_MODEL in environment/application.properties to openai/gpt-oss-120b."
                );
            } else if (response.statusCode() == 401) {
                throw new RuntimeException(
                    "Groq API authentication failed (HTTP 401). Check that GROQ_API_KEY is configured correctly."
                );
            }

            throw new RuntimeException("Groq API error (HTTP " + response.statusCode() + "): " + groqMessage);

        } catch (RuntimeException ex) {
            // Re-throw already-formatted messages directly
            throw ex;
        } catch (Exception ex) {
            logger.error("Error communicating with Groq API", ex);
            throw new RuntimeException(
                "Groq AI Service Error: Unable to reach Groq API at '" + baseUrl + "'. " +
                "Details: " + ex.getMessage(), ex);
        }
    }
}

