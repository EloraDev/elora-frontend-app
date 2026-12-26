import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "../../lib/utils";
import { Home, PlaySquare, Camera, ClipboardCheck, User } from "lucide-react";

interface BottomNavProps {
  className?: string;
}

const navItems = [
  {
    name: "Home",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Feed",
    href: "/dashboard/feed",
    icon: PlaySquare,
  },
  {
    name: "Check-In",
    href: "/dashboard/scan",
    icon: Camera,
  },
  {
    name: "Review",
    href: "/dashboard/clinician-review",
    icon: ClipboardCheck,
  },
  {
    name: "Profile",
    href: "/dashboard/profile",
    icon: User,
  },
];

export const BottomNav = ({ className }: BottomNavProps) => {
  const router = useRouterState();
  const currentPath = router.location.pathname;

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return currentPath === "/dashboard";
    }
    return currentPath.startsWith(href);
  };

  return (
    <nav
      className={cn(
        "safe-area-inset-bottom fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white/95 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur",
        className
      )}
    >
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex max-w-[80px] flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 transition-all",
                active
                  ? "bg-[#3A9BA5]/10 text-[#2A7B85]"
                  : "text-(--color-slate)"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0",
                  active && "text-[#2A7B85]"
                )}
              />
              <span
                className={cn(
                  "text-[10px] font-medium",
                  active && "text-[#2A7B85]"
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
