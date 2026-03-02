import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-[#1a3a5c] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="bg-[#2ecc71] rounded-lg px-3 py-1 mr-4">
                <span className="font-bold text-sm">NDIS</span>
              </div>
              <span className="font-semibold text-lg">SC Progress Note Tool</span>
            </div>
            
            <div className="flex items-center space-x-4">
              {user && (
                <>
                  <Link
                    to="/"
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      location.pathname === '/' 
                        ? 'bg-white text-[#1a3a5c]' 
                        : 'text-gray-300 hover:bg-[#2c5f8a]'
                    }`}
                  >
                    Clients
                  </Link>
                  <Link
                    to="/write"
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      location.pathname === '/write' 
                        ? 'bg-white text-[#1a3a5c]' 
                        : 'text-gray-300 hover:bg-[#2c5f8a]'
                    }`}
                  >
                    Write Note
                  </Link>
                  <div className="ml-4 flex items-center space-x-3">
                    <span className="text-sm text-gray-300">{user.name}</span>
                    <button
                      onClick={handleLogout}
                      className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded-md text-sm"
                    >
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};