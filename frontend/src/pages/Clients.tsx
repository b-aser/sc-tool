import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClients } from '../hooks/useClients';
import { Client } from '../types';
import { ClientForm } from '../components/ClientForm';
import { ExportImport } from '../components/ExportImport';

export const Clients: React.FC = () => {
  const { clients, loading, deleteClient } = useClients();
  const [showForm, setShowForm] =(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [showExport, setShowExport] = useState(false);
  const navigate = useNavigate();

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this client?')) {
      await deleteClient(id);
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingClient(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a3a5c]"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#1a3a5c]">
          Your Clients ({clients.length})
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowExport(true)}
            className="bg-[#2ecc71] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#27ae60]"
          >
            📤 Export Backup
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="bg-[#1a3a5c] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#2c5f8a]"
          >
            + Add Client
          </button>
        </div>
      </div>

      {showExport && (
        <ExportImport onClose={() => setShowExport(false)} />
      )}

      {showForm && (
        <ClientForm
          client={editingClient}
          onClose={handleFormClose}
        />
      )}

      {clients.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-gray-400">
          No clients yet. Click "Add Client" to get started.
        </div>
      ) : (
        <div className="space-y-4">
          {clients.map((client) => (
            <div
              key={client.id}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => navigate(`/clients/${client.id}`)}
                >
                  <h3 className="font-bold text-[#1a3a5c] text-lg">
                    {client.name}
                  </h3>
                  <div className="text-sm text-gray-600 mt-1 flex flex-wrap gap-4">
                    {client.ndisNumber && (
                      <span>NDIS: {client.ndisNumber}</span>
                    )}
                    <span>
                      {client.sessionCount || 0} sessions ·{' '}
                      {client.totalDuration || 0} mins
                    </span>
                    {client.alertCount && client.alertCount > 0 && (
                      <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                        🚨 {client.alertCount} alert
                        {client.alertCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => navigate(`/clients/${client.id}`)}
                    className="bg-[#1a3a5c] text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#2c5f8a]"
                  >
                    Profile
                  </button>
                  <button
                    onClick={() => navigate(`/clients/${client.id}/timeline`)}
                    className="bg-gray-100 text-[#1a3a5c] px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-200"
                  >
                    Timeline
                  </button>
                  <button
                    onClick={() => handleEdit(client)}
                    className="bg-gray-100 text-[#1a3a5c] px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(client.id)}
                    className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-red-100"
                  >
                    Del
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};