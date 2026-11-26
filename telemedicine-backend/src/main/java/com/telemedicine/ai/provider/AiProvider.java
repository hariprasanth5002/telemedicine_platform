package com.telemedicine.ai.provider;

/**
 * Pluggable interface for AI providers (Ollama, local LLM, etc.).
 * Allows swapping the provider in the future without changing business logic.
 */
public interface AiProvider {

    /**
     * Generates a text response for the given user prompt and system prompt.
     *
     * @param userPrompt The user's input prompt.
     * @param systemPrompt Instructions defining the persona and boundaries.
     * @return Model response text.
     */
    String generateResponse(String userPrompt, String systemPrompt);

    /**
     * Returns the human-readable provider name (e.g., "Ollama").
     */
    String getProviderName();
}
