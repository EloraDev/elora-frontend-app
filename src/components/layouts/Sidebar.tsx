import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "../../lib/utils";
import {
  Home,
  Camera,
  Calendar,
  ClipboardCheck,
  Building2,
  PlaySquare,
  FileText,
  User,
  LogOut,
} from "lucide-react";
import type { LoginUser } from "../../features/auth/types";
import { useAuth } from "../../providers/auth.provider";
import { BrandLogo } from "../brand/BrandLogo";

interface SidebarProps {
  user?: LoginUser;
  className?: string;
}

const navItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Feed",
    href: "/dashboard/feed",
    icon: PlaySquare,
  },
  {
    name: "Skin Check-In",
    href: "/dashboard/scan",
    icon: Camera,
  },
  {
    name: "Clinician Review",
    href: "/dashboard/clinician-review",
    icon: ClipboardCheck,
  },
  {
    name: "B2B & Connect",
    href: "/dashboard/b2b-connect",
    icon: Building2,
  },
  {
    name: "Consultations",
    href: "/dashboard/appointments",
    icon: Calendar,
  },
  {
    name: "Medical History",
    href: "/dashboard/history",
    icon: FileText,
  },
  {
    name: "Profile",
    href: "/dashboard/profile",
    icon: User,
  },
];

export const Sidebar = ({ user, className }: SidebarProps) => {
  const router = useRouterState();
  const { logout } = useAuth();
  const currentPath = router.location.pathname;

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return currentPath === "/dashboard";
    }
    return currentPath.startsWith(href);
  };

  return (
    <aside
      className={cn(
        "sticky top-0 h-screen w-64 flex-col border-r border-gray-200 bg-white lg:w-72",
        className
      )}
    >
      {/* Logo */}
      <div className="border-b border-gray-100 p-6">
        <Link to="/dashboard" className="flex items-center gap-2">
          <BrandLogo className="h-8 w-auto" />
        </Link>
      </div>

      {/* User Profile Section */}
      {user && (
        <div className="border-b border-gray-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-[#F7F8FA] p-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#3A9BA5]/10">
              <span className="text-lg font-semibold text-(--color-brown)">
                {user.first_name?.[0]}
                {user.last_name?.[0]}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-(--color-gray-darker) truncate">
                {user.first_name} {user.last_name}
              </p>
              <p className="text-xs text-(--color-slate) truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all",
                active
                  ? "bg-[#3A9BA5]/10 text-[#2A7B85] shadow-sm shadow-[#3A9BA5]/5"
                  : "text-(--color-slate) hover:bg-gray-50 hover:text-(--color-gray-darker)"
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="border-t border-gray-100 p-4">
        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-(--color-slate) transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};
