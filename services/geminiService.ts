
import { GoogleGenAI, Chat } from "@google/genai";
import { Analysis } from "../types";

let aiInstance: GoogleGenAI | null = null;

const getApiKey = (): string | null => {
    return (process.env.GEMINI_API_KEY as string | undefined) || (process.env.API_KEY as string | undefined) || null;
};

const getAI = (): GoogleGenAI => {
    if (aiInstance) return aiInstance;
    const apiKey = getApiKey();
    if (!apiKey) {
        throw new Error("Missing Google Gemini API key. Please set GEMINI_API_KEY in your environment.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
    return aiInstance;
};

const parseJsonFromText = <T,>(text: string): T => {
    let jsonStr = text.trim();
    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = jsonStr.match(fenceRegex);

    if (match && match[2]) {
        jsonStr = match[2].trim();
    }
    
    try {
        return JSON.parse(jsonStr) as T;
    } catch (e) {
        console.error("Failed to parse JSON response:", e);
        throw new Error("The AI returned a response that was not valid JSON. Please try again.");
    }
};

const isValidAnalysisItem = (item: any): boolean => {
    return typeof item === 'object' && item !== null && typeof item.summary === 'string' && typeof item.clause === 'string';
}

export const analyzeContract = async (contractText: string): Promise<Analysis> => {
    const prompt = `
        You are an expert AI legal assistant specializing in contract analysis. Your task is to meticulously analyze the following contract text and provide a structured summary in a specific JSON format.

        Analyze the contract below and identify:
        1.  **Key Obligations**: The primary duties, responsibilities, and promises for each party involved.
        2.  **Red Flags**: Potential risks, ambiguities, one-sided clauses, or unfavorable terms that could be disadvantageous.
        3.  **Important Deadlines**: All specific dates, timeframes, or events that trigger an action.

        You MUST return the analysis in a single, valid JSON object. Do not include any text, explanations, or markdown fences like \`\`\`json before or after the JSON object.
        The JSON object MUST have three keys: "obligations", "redFlags", and "deadlines".
        The value for each key must be an array of JSON objects.
        Each object in the array must have two string keys:
        1. "summary": A concise, clear, and actionable summary of a single point.
        2. "clause": The exact, verbatim text from the contract that corresponds to the summary. It is critical that this is an accurate and complete quote from the source text.

        Here is an example of the required output format:
        {
          "obligations": [
            { "summary": "Party A must deliver goods by Nov 1, 2024.", "clause": "Party A must deliver the specified goods by November 1st, 2024." }
          ],
          "redFlags": [
            { "summary": "Termination for convenience only benefits Party A.", "clause": "Termination for convenience is only available to Party A, creating an imbalance." }
          ],
          "deadlines": [
            { "summary": "Final delivery is due Nov 1, 2024.", "clause": "Final product delivery: November 1st, 2024." }
          ]
        }

        If the provided text is not a contract or is too vague to analyze, you MUST return a JSON object with empty arrays for all keys.

        Contract Text to Analyze:
        ---
        ${contractText}
        ---
    `;

    try {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-04-17",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.1,
            },
        });

        const analysisText = response.text;
        if (!analysisText) {
            throw new Error("Received an empty response from the AI.");
        }

        const parsedAnalysis = parseJsonFromText<Analysis>(analysisText);

        // Deeper validation for the new structure
        if (
            !parsedAnalysis ||
            !Array.isArray(parsedAnalysis.obligations) || !parsedAnalysis.obligations.every(isValidAnalysisItem) ||
            !Array.isArray(parsedAnalysis.redFlags) || !parsedAnalysis.redFlags.every(isValidAnalysisItem) ||
            !Array.isArray(parsedAnalysis.deadlines) || !parsedAnalysis.deadlines.every(isValidAnalysisItem)
        ) {
             throw new Error("AI response is missing required fields or has an incorrect structure. Please try again.");
        }

        return parsedAnalysis;

    } catch (error) {
        console.error("Error analyzing contract with Gemini API:", error);
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to get analysis from AI. The service may be temporarily unavailable.");
    }
};

export const startChat = (contractText: string): Chat => {
    const ai = getAI();
    const chat = ai.chats.create({
        model: 'gemini-2.5-flash-preview-04-17',
        config: {
            systemInstruction: `You are an expert legal AI assistant. You will be answering questions about a contract. Your knowledge is strictly limited to the text of the contract provided below. Do not use external knowledge or make assumptions. Answer concisely and refer back to the contract text when possible.

Contract Text:
---
${contractText}
---`,
        },
    });
    return chat;
};
