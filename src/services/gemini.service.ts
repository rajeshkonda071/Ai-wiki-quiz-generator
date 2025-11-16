import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../utils/logger';
import { CategoryResult } from '../utils/types';

export default class GeminiService {
  private genAI: GoogleGenerativeAI;
  private readonly model = 'gemini-pro';
  private readonly embeddingModel = 'embedding-001';

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async categorizeEmail(subject: string, body: string): Promise<CategoryResult> {
    try {
      const model = this.genAI.getGenerativeModel({
        model: this.model,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              category: {
                type: 'STRING',
                enum: ['Interested', 'Meeting Booked', 'Not Interested', 'Spam', 'Out of Office'],
              },
              confidence: {
                type: 'NUMBER',
              },
            },
            required: ['category'],
          },
        },
        systemInstruction: `You are an expert email classifier. Your task is to analyze the provided email text and categorize it into one of the following labels:
        
- Interested: The sender shows interest in the product or service
- Meeting Booked: The sender has confirmed a meeting
- Not Interested: The sender explicitly declines the offer
- Spam: The email is unsolicited or spam
- Out of Office: The sender is out of office

Respond with ONLY a JSON object containing the category field. Be precise and confident in your categorization.`,
      });

      const prompt = `Subject: ${subject}\n\nBody: ${body}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();

      const parsed = JSON.parse(responseText);

      return {
        category: parsed.category || 'Uncategorized',
        confidence: parsed.confidence || 0.5,
      } as CategoryResult;
    } catch (error) {
      logger.error('Error categorizing email:', error);
      return {
        category: 'Uncategorized',
        confidence: 0,
      };
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const model = this.genAI.getGenerativeModel({ model: this.embeddingModel });

      const result = await model.embedContent(text);
      const embedding = result.embedding;

      return embedding.values || [];
    } catch (error) {
      logger.error('Error generating embedding:', error);
      throw error;
    }
  }

  async generateSuggestedReply(
    originalEmailSubject: string,
    originalEmailBody: string,
    contextData: string
  ): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({
        model: this.model,
        systemInstruction: `You are a professional email assistant. Your task is to draft helpful, relevant, and concise email replies based on the context provided and the original email.

Rules:
- Be professional and courteous
- Keep the reply concise (under 150 words)
- Use the context provided to inform your response
- Only use information from the provided context
- Sign off appropriately`,
      });

      const prompt = `Original Email:
Subject: ${originalEmailSubject}
Body: ${originalEmailBody}

Context Information:
${contextData}

Please draft a professional reply to this email based ONLY on the information provided. The reply should be helpful, relevant, and professional.`;

      const result = await model.generateContent(prompt);
      const replyText = result.response.text();

      return replyText;
    } catch (error) {
      logger.error('Error generating suggested reply:', error);
      throw error;
    }
  }
}
