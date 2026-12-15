import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

export async function generateBrandAI(
  company: { name: string; industry: string; location: string; brandVoice: string; guidelines?: string | null },
  taskPrompt: string,
  language = 'English',
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_KEY_HERE') return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = [
      `You are the Chief AI Marketing Architect for BHARAT AI MARKETING OS.`,
      `Active Brand: ${company.name}`,
      `Industry: ${company.industry}`,
      `Location: ${company.location}`,
      `Brand Voice: ${company.brandVoice}`,
      company.guidelines ? `Strict Brand Rules: ${company.guidelines}` : '',
      `Output Language: ${language} (write naturally in ${language} script where applicable).`,
      `Be concrete, actionable, and tailored to Indian SMEs.`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${systemInstruction}\n\nTask:\n${taskPrompt}`,
    });
    return response.text || null;
  } catch (err) {
    console.error('Gemini API error:', err);
    return null;
  }
}