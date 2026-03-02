import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { claudeApi } from '../utils/claudeApi';

export const claudeController = {
  async askQuestion(req: AuthRequest, res: Response) {
    try {
      const { question, context } = req.body;
      
      // Format the prompt with context
      const prompt = `You are an NDIS Support Coordination assistant. 
Context: ${JSON.stringify(context)}
Question: ${question}

Answer helpfully and concisely.`;

      const answer = await claudeApi.sendPrompt(prompt, 2000);
      
      return res.json({ success: true, data: { answer } });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to get answer' });
    }
  }
};