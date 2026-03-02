import api from './api';
import { Client, ApiResponse } from '../types';

export const clientService = {
  async getAll(): Promise<Client[]> {
    const response = await api.get<ApiResponse<Client[]>>('/clients');
    return response.data.data || [];
  },

  async getOne(id: string): Promise<Client> {
    const response = await api.get<ApiResponse<Client>>(`/clients/${id}`);
    if (!response.data.data) throw new Error('Client not found');
    return response.data.data;
  },

  async create(client: Partial<Client>): Promise<Client> {
    const response = await api.post<ApiResponse<Client>>('/clients', client);
    if (!response.data.data) throw new Error('Failed to create client');
    return response.data.data;
  },

  async update(id: string, client: Partial<Client>): Promise<Client> {
    const response = await api.put<ApiResponse<Client>>(`/clients/${id}`, client);
    if (!response.data.data) throw new Error('Failed to update client');
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/clients/${id}`);
  }
};