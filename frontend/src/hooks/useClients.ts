import { useState, useEffect } from 'react';
import { clientService } from '../services/clientService';
import { Client } from '../types';
import toast from 'react-hot-toast';

export const useClients = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await clientService.getAll();
      setClients(data);
      setError(null);
    } catch (err) {
      setError('Failed to load clients');
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  const createClient = async (client: Partial<Client>) => {
    try {
      const newClient = await clientService.create(client);
      setClients(prev => [...prev, newClient]);
      toast.success('Client created successfully');
      return newClient;
    } catch (err) {
      toast.error('Failed to create client');
      throw err;
    }
  };

  const updateClient = async (id: string, client: Partial<Client>) => {
    try {
      const updated = await clientService.update(id, client);
      setClients(prev => prev.map(c => c.id === id ? updated : c));
      toast.success('Client updated successfully');
      return updated;
    } catch (err) {
      toast.error('Failed to update client');
      throw err;
    }
  };

  const deleteClient = async (id: string) => {
    try {
      await clientService.delete(id);
      setClients(prev => prev.filter(c => c.id !== id));
      toast.success('Client deleted successfully');
    } catch (err) {
      toast.error('Failed to delete client');
      throw err;
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  return {
    clients,
    loading,
    error,
    loadClients,
    createClient,
    updateClient,
    deleteClient
  };
};