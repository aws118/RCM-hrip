import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuthStore } from '@/stores/auth';

export const Navigation: React.FC = () => {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <nav className="bg-blue-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold">
              HRIP
            </Link>
            {user && (
              <div className="ml-10 space-x-4">
                <Link href="/dashboard" className="hover:opacity-80">
                  Dashboard
                </Link>
                <Link href="/claims" className="hover:opacity-80">
                  Claims
                </Link>
                <Link href="/workbench" className="hover:opacity-80">
                  Workbench
                </Link>
                <Link href="/analytics" className="hover:opacity-80">
                  Analytics
                </Link>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-4">
            {user && (
              <>
                <span>{user.email}</span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-blue-700 rounded hover:bg-blue-800"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
