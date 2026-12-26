import { Outlet } from "@tanstack/react-router";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { useAuth } from "../../providers/auth.provider";
import { Loader2 } from "lucide-react";
import { AuthState } from "../../types/auth";
import config from "../../lib/config";

export const DashboardLayout = () => {
  const { authState, user } = useAuth();

  // Show loading state while authenticating
  if (authState === AuthState.AUTHENTICATING) {
    return (
      <div className="min-h-screen bg-(--color-cream) flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-[#0D9488]" />
          <p className="text-(--color-slate) text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F7F8FA]">
      {/* Sidebar - Hidden on mobile, visible on md+ */}
      <Sidebar user={user ?? undefined} className="hidden md:flex" />

      {/* Main Content Area */}
      <main className="flex min-h-screen flex-1 flex-col">
        {config.isStaging && (
          <div className="bg-[#0D9488] text-white px-4 py-1.5 text-center text-xs font-medium tracking-wide">
            STAGING ENVIRONMENT · Skin-AI running in Clinician Advisory / Shadow Mode · {config.apiUrl}
          </div>
        )}
        {/* Content with padding for bottom nav on mobile */}
        <div className="flex-1 p-4 pb-24 md:p-6 md:pb-8 lg:p-8">
          <Outlet />
        </div>
      </main>

      {/* Bottom Navigation - Visible on mobile, hidden on md+ */}
      <BottomNav className="md:hidden" />
    </div>
  );
};
