import api from './api';
import { Alert, ApiResponse } from '../types';

export const alertService = {
  async getByClient(clientId: string): Promise<Alert[]> {
    const response = await api.get<ApiResponse<Alert[]>>(`/clients/${clientId}/alerts`);
    return response.data.data || [];
  },

  async create(clientId: string, text: string): Promise<Alert> {
    const response = await api.post<ApiResponse<Alert>>(`/clients/${clientId}/alerts`, { text });
    if (!response.data.data) throw new Error('Failed to create alert');
    return response.data.data;
  },

  async dismiss(clientId: string, alertId: string): Promise<void> {
    await api.patch(`/clients/${clientId}/alerts/${alertId}/dismiss`);
  },

  async dismissAll(clientId: string): Promise<void> {
    await api.post(`/clients/${clientId}/alerts/dismiss-all`);
  }
};