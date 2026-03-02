import api from './api';
import { Session, GenerateNoteRequest, GenerateNoteResponse, ApiResponse } from '../types';

export const sessionService = {
  async getByClient(clientId: string): Promise<Session[]> {
    const response = await api.get<ApiResponse<Session[]>>(`/clients/${clientId}/sessions`);
    return response.data.data || [];
  },

  async generateNote(data: GenerateNoteRequest): Promise<GenerateNoteResponse> {
    const response = await api.post<ApiResponse<GenerateNoteResponse>>('/sessions/generate', data);
    if (!response.data.data) throw new Error('Failed to generate note');
    return response.data.data;
  },

  async saveNote(clientId: string, session: Partial<Session>): Promise<Session> {
    const response = await api.post<ApiResponse<Session>>(`/clients/${clientId}/sessions`, session);
    if (!response.data.data) throw new Error('Failed to save note');
    return response.data.data;
  },

  async bulkParse(clientId: string, text: string): Promise<any[]> {
    const response = await api.post<ApiResponse<any[]>>('/sessions/bulk-parse', { clientId, text });
    return response.data.data || [];
  },

  async bulkSave(clientId: string, notes: any[]): Promise<{ count: number }> {
    const response = await api.post<ApiResponse<{ count: number }>>('/sessions/bulk-save', { clientId, notes });
    if (!response.data.data) throw new Error('Failed to save bulk notes');
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/sessions/${id}`);
  }
};