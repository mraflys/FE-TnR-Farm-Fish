import type { ReactNode } from "react";
import DashboardSidebar from "@/components/dashboard-sidebar";
import { AuthProvider } from "@/lib/auth-context";

// Layout dashboard: sidebar kiri + konten. Proteksi route dilakukan di
// proxy.ts (server) dan AuthProvider (client, untuk kasus cookie berubah
// setelah render awal).
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen">
        <DashboardSidebar />
        <main className="flex-1 px-6 py-8">{children}</main>
      </div>
    </AuthProvider>
  );
}
