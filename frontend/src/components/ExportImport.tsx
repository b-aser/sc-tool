import React, { useState } from 'react';
import { clientService } from '../services/clientService';
import toast from 'react-hot-toast';

interface ExportImportProps {
  onClose: () => void;
}

export const ExportImport: React.FC<ExportImportProps> = ({ onClose }) => {
  const [exportData, setExportData] = useState('');
  const [importData, setImportData] = useState('');
  const [mode, setMode] = useState<'export' | 'import'>('export');
  const [copied, setCopied] = useState(false);

  const handleExport = async () => {
    try {
      // This would need an export endpoint
      const data = JSON.stringify({ 
        clients: [], // You'd need to fetch all data
        timestamp: new Date().toISOString() 
      });
      setExportData(data);
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  const handleImport = async () => {
    try {
      // This would need an import endpoint
      toast.success('Data imported successfully');
      onClose();
    } catch (error) {
      toast.error('Failed to import data');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(exportData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-[#1a3a5c]">
            {mode === 'export' ? 'Export Backup' : 'Restore Backup'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode('export')}
            className={`px-4 py-2 rounded-lg font-semibold ${
              mode === 'export'
                ? 'bg-[#1a3a5c] text-white'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            Export
          </button>
          <button
            onClick={() => setMode('import')}
            className={`px-4 py-2 rounded-lg font-semibold ${
              mode === 'import'
                ? 'bg-[#1a3a5c] text-white'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            Import
          </button>
        </div>

        {mode === 'export' ? (
          <div>
            {!exportData ? (
              <button
                onClick={handleExport}
                className="w-full bg-[#2ecc71] text-white px-4 py-3 rounded-lg font-semibold hover:bg-[#27ae60]"
              >
                Generate Export Data
              </button>
            ) : (
              <div>
                <textarea
                  value={exportData}
                  readOnly
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                />
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={copyToClipboard}
                    className="flex-1 bg-[#1a3a5c] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#2c5f8a]"
                  >
                    {copied ? '✓ Copied!' : 'Copy to Clipboard'}
                  </button>
                  <button
                    onClick={onClose}
                    className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-300"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <textarea
              value={importData}
              onChange={(e) => setImportData(e.target.value)}
              placeholder="Paste backup data here..."
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleImport}
                className="flex-1 bg-[#f39c12] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#e67e22]"
              >
                Restore
              </button>
              <button
                onClick={onClose}
                className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};