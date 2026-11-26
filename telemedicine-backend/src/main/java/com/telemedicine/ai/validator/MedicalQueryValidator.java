package com.telemedicine.ai.validator;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Pattern;

/**
 * Validates user queries to ensure they are related to healthcare and medicine
 * before sending prompts to the LLM backend.
 */
@Component
public class MedicalQueryValidator {

    public static final String REJECTION_MESSAGE =
            "I'm your AI Medical Assistant and can only answer healthcare-related questions.";

    // Allowed Healthcare Categories & Keywords
    private static final List<String> HEALTHCARE_KEYWORDS = List.of(
            // Symptoms & Body Parts
            "symptom", "fever", "headache", "pain", "cough", "cold", "flu", "sore throat", "nausea",
            "vomiting", "dizziness", "fatigue", "tired", "swelling", "bleeding", "ache", "stomach",
            "chest", "heart", "lung", "liver", "kidney", "skin", "rash", "eye", "ear", "throat",
            "blood", "pressure", "pulse", "sugar", "glucose", "joint", "muscle", "bone", "cramp",
            "breath", "shortness of breath", "infection", "virus", "bacterial", "allergy", "allergic",

            // Diseases & Conditions
            "disease", "condition", "illness", "diabetes", "asthma", "cancer", "tumor", "hypertension",
            "stroke", "cardiac", "pneumonia", "bronchitis", "covid", "corona", "dengue", "malaria",
            "typhoid", "tb", "tuberculosis", "hiv", "aids", "arthritis", "migraine", "ulcer",
            "cholesterol", "thyroid", "anemia", "eczema", "psoriasis", "insomnia", "apnea",

            // Medicines & Treatments
            "medicine", "medication", "drug", "pill", "tablet", "capsule", "syrup", "ointment",
            "dose", "dosage", "prescription", "antibiotic", "painkiller", "paracetamol", "ibuprofen",
            "aspirin", "insulin", "vaccine", "vaccination", "booster", "injection", "treatment",
            "therapy", "cure", "remedy", "side effect", "contraindication", "surgery", "operation",

            // Nutrition & Fitness
            "nutrition", "diet", "calorie", "protein", "vitamin", "mineral", "supplement",
            "exercise", "workout", "fitness", "weight", "obesity", "underweight", "bmi", "fat",
            "hydration", "water intake", "meal plan", "healthy food", "fasting",

            // Mental Health
            "mental health", "anxiety", "depression", "stress", "panic", "phobia", "trauma",
            "bipolar", "psychology", "psychiatry", "counseling", "therapist", "mindfulness",

            // First Aid & Emergency
            "first aid", "emergency", "burn", "wound", "cut", "fracture", "sprain", "dislocation",
            "cpr", "choking", "bite", "poison", "stroke", "seizure", "fainting", "unconscious",

            // Care & Life Stages
            "pregnancy", "pregnant", "trimester", "fetal", "maternal", "baby", "infant", "newborn",
            "child", "pediatric", "toddler", "elderly", "senior", "geriatric", "aging", "dementia",
            "alzheimer", "nursing", "preventive", "checkup", "screening", "medical test", "report",
            "blood test", "urinalysis", "xray", "x-ray", "mri", "ct scan", "ultrasound", "biopsy",

            // Medical Roles & General Health Words
            "doctor", "physician", "nurse", "health", "healthcare", "medical", "hospital", "clinic",
            "patient", "vital", "pulse", "stetho"
    );

    // Explicit Non-Medical Indicators (Programming, Math, Finance, Politics, Entertainment, Tech, etc.)
    private static final List<String> NON_MEDICAL_INDICATORS = List.of(
            // Programming & Technology
            "code", "coding", "program", "programming", "python", "java", "javascript", "html",
            "css", "react", "spring", "node", "sql", "database", "git", "github", "algorithm",
            "function", "class", "variable", "array", "loop", "compile", "bug", "software",
            "developer", "framework", "maven", "vite", "docker", "kubernetes", "linux", "windows",

            // Mathematics
            "math", "mathematics", "solve", "equation", "derivative", "integral", "algebra",
            "geometry", "calculus", "matrix", "trigonometry", "pythagoras", "theorem",

            // Finance & Business
            "stock", "share price", "crypto", "bitcoin", "investment", "bank", "loan", "forex",
            "credit card", "real estate", "mutual fund", "trading", "profit", "revenue",

            // Entertainment, Gaming & Sports
            "movie", "film", "actor", "actress", "netflix", "anime", "cartoon", "song", "album",
            "singer", "music", "game", "gaming", "playstation", "xbox", "nintendo", "fifa",
            "cricket", "football", "soccer", "basketball", "nba", "ipl", "score", "match",

            // Politics & News
            "president", "prime minister", "parliament", "election", "vote", "political",
            "party", "democrat", "republican", "government policy", "war", "sanction",

            // Others
            "hack", "hacking", "sport", "sports", "coding"
    );

    // Common Medical Greetings / Introductions allowed
    private static final Pattern GREETING_PATTERN = Pattern.compile(
            "^(hi|hello|hey|good morning|good afternoon|good evening|who are you|what can you do|help)[!.]?$",
            Pattern.CASE_INSENSITIVE
    );

    /**
     * Validates if a user's prompt is related to healthcare.
     *
     * @param prompt User message text.
     * @return true if the prompt is healthcare-related or a greeting; false otherwise.
     */
    public boolean isValidMedicalQuery(String prompt) {
        if (prompt == null || prompt.trim().isBlank()) {
            return false;
        }

        String cleaned = prompt.trim().toLowerCase();

        // 1. Allow common greetings
        if (GREETING_PATTERN.matcher(cleaned).matches()) {
            return true;
        }

        // 2. Check for explicit non-medical keywords (reject immediately)
        for (String nonMedical : NON_MEDICAL_INDICATORS) {
            if (cleaned.contains(nonMedical)) {
                // Exceptions where a non-medical word might overlap (e.g. "blood count" vs "count")
                if (isMedicalContextOverride(cleaned)) {
                    break;
                }
                return false;
            }
        }

        // 3. Check if query contains any healthcare-related keywords
        for (String keyword : HEALTHCARE_KEYWORDS) {
            if (cleaned.contains(keyword)) {
                return true;
            }
        }

        // 4. Fallback check for short health-oriented sentences
        if (cleaned.contains("feel") || cleaned.contains("hurt") || cleaned.contains("sick") 
                || cleaned.contains("body") || cleaned.contains("eat") || cleaned.contains("sleep")) {
            return true;
        }

        return false;
    }

    private boolean isMedicalContextOverride(String cleaned) {
        // Overrides if query contains strong health context despite a flagged token
        return cleaned.contains("health") || cleaned.contains("doctor") || cleaned.contains("symptom");
    }
}
