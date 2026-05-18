'use client';

import DashboardHeader from '@/components/layouts/dashboard/DashboardHeader';
import DashboardSidebar from '@/components/layouts/dashboard/DashboardSidebar';

export default function AdminSpaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="db-root">
      <DashboardSidebar />
      <div className="db-main">
        <DashboardHeader />
        <main className="db-content">{children}</main>
      </div>
    </div>
  );
}
