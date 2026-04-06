import { GoogleGenAI, Type } from "@google/genai";
import { Question } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateQuiz(
  subject: string, 
  pattern: string = "General Knowledge", 
  language: string = "English",
  count: number = 5,
  attachments: { data: string, mimeType: string }[] = [],
  quizMode: 'Fresh' | 'PYQ' = 'Fresh'
): Promise<Question[]> {
  const parts: any[] = [];

  const modeInstruction = quizMode === 'PYQ' 
    ? "SIMULATE ACTUAL PREVIOUS YEAR QUESTIONS (PYQs). The questions should be exactly like real exam questions from previous years, covering the same difficulty, standard, and core topics that frequently appear in these competitive exams."
    : "Generate FRESH, ORIGINAL practice questions based on the latest syllabus and current trends for this exam.";

  const conciseInstruction = "IMPORTANT: Keep each question CONCISE (ideally 1-2 lines). Avoid overly long or complex phrasing unless absolutely necessary for the exam pattern.";
  const bilingualInstruction = "IMPORTANT: Provide every question and its options in BOTH English and Hindi. The 'question' field should be in English, and 'questionHindi' should be in Hindi. Similarly for 'options' (English) and 'optionsHindi' (Hindi).";

  if (attachments.length > 0) {
    attachments.forEach(att => {
      parts.push({
        inlineData: {
          data: att.data.split(',')[1] || att.data,
          mimeType: att.mimeType
        }
      });
    });
    parts.push({
      text: `Analyze the provided media (image, PDF, or video) to understand the EXAM PATTERN and QUESTION TYPES.
      ${modeInstruction}
      ${conciseInstruction}
      ${bilingualInstruction}
      DO NOT copy the exact questions from the media. Instead, generate NEW, ORIGINAL questions that match the same style, difficulty, and type as seen in the media.
      Subject: "${subject || 'Auto-detect from media'}"
      Pattern: "${pattern}"
      Number of questions: ${count}
      For each question, identify the specific TOPIC it belongs to.
      Provide the output in a structured JSON format.`
    });
  } else {
    parts.push({
      text: `Generate a quiz with ${count} multiple-choice questions about "${subject}". 
      The quiz should follow the pattern of "${pattern}" exams.
      ${modeInstruction}
      ${conciseInstruction}
      ${bilingualInstruction}
      For each question, identify the specific TOPIC it belongs to.
      Provide the output in a structured JSON format.`
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING },
            questionHindi: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            optionsHindi: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            correctAnswer: { type: Type.STRING },
            explanation: { type: Type.STRING },
            topic: { type: Type.STRING },
          },
          required: ["id", "question", "questionHindi", "options", "optionsHindi", "correctAnswer", "explanation", "topic"],
        },
      },
    },
  });

  try {
    const questions = JSON.parse(response.text || "[]");
    return questions;
  } catch (error) {
    console.error("Failed to parse quiz response:", error);
    throw new Error("Failed to generate quiz. Please try again.");
  }
}
