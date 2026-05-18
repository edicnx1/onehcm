'use client';

import Header from '@/components/layouts/Header';
import Sidebar from '@/components/layouts/Sidebar';
import React, { ReactNode } from 'react';

interface MainLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  showSidebar?: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  title = 'Gestion de Paie',
  subtitle = 'CNXOne Paie - SEEG',
  showSidebar = true,
}) => {
  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      {showSidebar && <Sidebar />}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header title={title} subtitle={subtitle} />

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
