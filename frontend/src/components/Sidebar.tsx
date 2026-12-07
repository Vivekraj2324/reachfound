import { Link, NavLink } from "react-router-dom";
import {
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Mail,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AvatarInitials } from "@/components/ui/avatar";
import type { User } from "@/types";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/app/overview", label: "Overview", icon: LayoutDashboard },
      { to: "/app/profile", label: "My Profile", icon: UserCheck },
      { to: "/app/discover", label: "Discover Founders", icon: Compass },
      { to: "/app/startups", label: "Startup Directory", icon: Building2 },
    ],
  },
  {
    label: "Outreach",
    items: [
      { to: "/app/email-studio", label: "Email Studio", icon: Mail },
      { to: "/app/outreach", label: "Outreach Tracker", icon: Send },
    ],
  },
  {
    label: "Account",
    items: [{ to: "/app/settings", label: "Settings", icon: Settings }],
  },
];

export function Sidebar({
  user,
  onLogout,
  onCloseMobile,
}: {
  user: User | null;
  onLogout: () => void;
  onCloseMobile?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-white px-3.5 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link
            to="/app/overview"
            className="flex items-center gap-2.5"
            onClick={onCloseMobile}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[15px] font-bold tracking-tight text-slate-900">
                ReachFound
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Founder Networking
              </div>
            </div>
          </Link>
          {onCloseMobile && (
            <button
              type="button"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="space-y-5" aria-label="Application navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-900">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            Safe Test Mode Active
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-blue-700">
            Test emails are delivered solely to your verified inbox.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <AvatarInitials name={user?.full_name || "User"} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user?.full_name}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" />
          </Button>
        </div>
      </div>
    </div>
  );
}

