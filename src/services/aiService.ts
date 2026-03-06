import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function getAIProductivityAdvice(prompt: string, context?: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: `You are Mindova, a productivity AI assistant. Help the user with their productivity.
          
          Context about user's study behavior:
          ${context || "No specific study data yet."}
          
          User request:
          ${prompt}` }]
        }
      ],
      config: {
        systemInstruction: "You are Mindova, a helpful, encouraging, and data-driven productivity assistant. Your goal is to help users focus, achieve their goals, and grow their skills. Use a friendly but professional tone. Keep responses concise and actionable.",
      }
    });

    return response.text || "I'm sorry, I couldn't generate a response right now. Keep focusing!";
  } catch (error) {
    console.error("AI Error:", error);
    return "I'm having a bit of trouble connecting right now, but don't let that stop your flow! You're doing great.";
  }
}
