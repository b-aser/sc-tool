import api from './api';
import { BudgetItem, Task, Document, ApiResponse } from '../types';

export const profileService = {
  // Budget
  async getBudget(clientId: string): Promise<BudgetItem[]> {
    const response = await api.get<ApiResponse<BudgetItem[]>>(`/clients/${clientId}/budget`);
    return response.data.data || [];
  },

  async updateBudget(clientId: string, budget: BudgetItem[]): Promise<BudgetItem[]> {
    const response = await api.put<ApiResponse<BudgetItem[]>>(`/clients/${clientId}/budget`, budget);
    if (!response.data.data) throw new Error('Failed to update budget');
    return response.data.data;
  },

  async updateBudgetItem(clientId: string, itemId: string, updates: Partial<BudgetItem>): Promise<BudgetItem> {
    const response = await api.put<ApiResponse<BudgetItem>>(`/clients/${clientId}/budget/${itemId}`, updates);
    if (!response.data.data) throw new Error('Failed to update budget item');
    return response.data.data;
  },

  // Tasks
  async getTasks(clientId: string): Promise<Task[]> {
    const response = await api.get<ApiResponse<Task[]>>(`/clients/${clientId}/tasks`);
    return response.data.data || [];
  },

  async updateTasks(clientId: string, tasks: Task[]): Promise<Task[]> {
    const response = await api.put<ApiResponse<Task[]>>(`/clients/${clientId}/tasks`, tasks);
    if (!response.data.data) throw new Error('Failed to update tasks');
    return response.data.data;
  },

  async updateTaskStatus(clientId: string, taskId: string, status: 'pending' | 'done'): Promise<Task> {
    const response = await api.patch<ApiResponse<Task>>(`/clients/${clientId}/tasks/${taskId}`, { status });
    if (!response.data.data) throw new Error('Failed to update task');
    return response.data.data;
  },

  async scanNotesForTasks(clientId: string): Promise<Task[]> {
    const response = await api.post<ApiResponse<Task[]>>(`/clients/${clientId}/tasks/scan`);
    return response.data.data || [];
  },

  // Documents
  async getDocuments(clientId: string): Promise<Document[]> {
    const response = await api.get<ApiResponse<Document[]>>(`/clients/${clientId}/documents`);
    return response.data.data || [];
  },

  async uploadDocument(clientId: string, file: File, type: string, extract: boolean): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    formData.append('extract', String(extract));

    const response = await api.post<ApiResponse<Document>>(`/clients/${clientId}/documents/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    if (!response.data.data) throw new Error('Failed to upload document');
    return response.data.data;
  },

  async processDocumentText(clientId: string, text: string, type: string, fileName?: string): Promise<any> {
    const response = await api.post<ApiResponse<any>>(`/clients/${clientId}/documents/process`, {
      text,
      type,
      fileName
    });
    if (!response.data.data) throw new Error('Failed to process document');
    return response.data.data;
  },

  async deleteDocument(clientId: string, documentId: string): Promise<void> {
    await api.delete(`/clients/${clientId}/documents/${documentId}`);
  }
};