import api from './api';
import { ApiResponse } from '../types';

export const claudeService = {
  async askQuestion(question: string, context: any): Promise<string> {
    const response = await api.post<ApiResponse<{ answer: string }>>('/claude/ask', { question, context });
    if (!response.data.data) throw new Error('Failed to get answer');
    return response.data.data.answer;
  }
};