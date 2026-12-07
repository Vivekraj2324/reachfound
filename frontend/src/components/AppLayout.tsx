import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Compass, Mail, Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/Sidebar";

const ROUTE_TITLES: Record<string, string> = {
  "/app/overview": "Overview",
  "/app/profile": "My Profile",
  "/app/discover": "Discover Founders",
  "/app/startups": "Startup Directory",
  "/app/email-studio": "Email Studio",
  "/app/outreach": "Outreach Tracker",
  "/app/settings": "Settings",
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const pageTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith("/app/founders/")
      ? "Founder Profile"
      : "ReachFound");

  return (
    <div className="flex min-h-screen bg-[#F9FAFB]">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <Sidebar user={user} onLogout={handleLogout} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 border-r border-slate-200 bg-white shadow-xl">
            <Sidebar
              user={user}
              onLogout={handleLogout}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">ReachFound</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="font-semibold text-slate-900">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Safe Test Mode
            </span>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="hidden sm:inline-flex"
            >
              <Link to="/app/discover">
                <Compass className="h-3.5 w-3.5 text-indigo-600" /> Discover
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/app/email-studio">
                <Mail className="h-3.5 w-3.5" /> New Draft
              </Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
