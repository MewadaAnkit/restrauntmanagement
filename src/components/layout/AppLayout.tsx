import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Plus,
  ReceiptText,
  RotateCcw,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/button';
import { DemoGuideDrawer } from '@/components/common/DemoGuideDrawer';
import { toast } from 'sonner';

// Simple Grid icon for Tables
function FloorIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M9 6V3M15 6V3M9 21v-3M15 21v-3M4 12H2M22 12h-2" />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tables', label: 'Tables', icon: FloorIcon },
  { to: '/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/pos', label: 'New Order / POS', icon: ShoppingBag },
  { to: '/orders', label: 'Orders & Bills', icon: ReceiptText },
  { to: '/menu', label: 'Menu Management', icon: UtensilsCrossed },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/tables': 'Table Management',
  '/reservations': 'Reservations',
  '/pos': 'Point of Sale',
  '/orders': 'Orders & Bills',
  '/menu': 'Menu Management',
  '/settings': 'Settings',
};

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isPOS = location.pathname.startsWith('/pos');
  const isBilling = location.pathname.startsWith('/billing');

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const settings = useDineDeskStore((s) => s.settings);
  const notifications = useDineDeskStore((s) => s.notifications);
  const markNotificationRead = useDineDeskStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useDineDeskStore((s) => s.markAllNotificationsRead);
  const resetDemoData = useDineDeskStore((s) => s.resetDemoData);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Automatically collapse sidebar on POS screen on smaller laptops for max space
  useEffect(() => {
    if (isPOS) {
      setCollapsed(true);
    }
  }, [isPOS]);

  const pageTitle = isBilling
    ? 'Billing & Payment'
    : PAGE_TITLES[location.pathname] || 'DineDesk';

  const dateText = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeText = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-[#E5E7EB]',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <div
          onClick={() => {
            navigate('/');
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 cursor-pointer min-w-0"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EA580C] text-white shadow-sm font-display font-bold text-base">
            D
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-display text-base font-extrabold tracking-tight text-[#172033] leading-none">
                Dine<span className="text-[#EA580C]">Desk</span>
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-[#64748B] leading-none">
                Restaurant POS
              </div>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed && !isMobile ? label : undefined}
            onClick={() => {
              if (isMobile) setMobileMenuOpen(false);
            }}
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                collapsed && !isMobile && 'justify-center px-0',
                isActive
                  ? 'bg-orange-50 text-[#EA580C] font-semibold'
                  : 'text-[#475569] hover:bg-[#F8F9FB] hover:text-[#172033]'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'h-5 w-5 shrink-0',
                    isActive ? 'text-[#EA580C]' : 'text-[#64748B]'
                  )}
                />
                {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Restaurant Profile & Staff */}
      <div className="border-t border-[#E5E7EB] p-3 space-y-2">
        {(!collapsed || isMobile) ? (
          <div className="rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] p-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 font-display text-xs font-bold text-[#EA580C]">
                {settings.logoText.slice(0, 3)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#172033]">{settings.name}</p>
                <p className="truncate text-[11px] text-[#64748B]">
                  {settings.staffName} · {settings.staffRole}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            title={`${settings.name} — ${settings.staffName}`}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 font-display text-xs font-bold text-[#EA580C]"
          >
            {settings.logoText.slice(0, 2)}
          </div>
        )}

        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              'flex h-10 w-full items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F8F9FB] hover:text-[#172033] cursor-pointer',
              collapsed && 'justify-center px-0'
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F8F9FB]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-[#E5E7EB] transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile / Tablet Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#172033]/40"
          />
          <aside className="relative z-10 h-full w-[270px] border-r border-[#E5E7EB] bg-white shadow-2xl">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#475569] hover:bg-[#F8F9FB] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-[#172033] leading-tight">
                {pageTitle}
              </h1>
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748B]">
                <span className="truncate font-medium">{settings.name}</span>
                <span className="text-[#CBD5E1]">•</span>
                <span className="tabular-nums">
                  {dateText}, {timeText}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setGuideOpen(true)}
              title="Open Quick Demo Guide"
              className="h-10 px-2.5 sm:px-3 rounded-xl font-medium"
            >
              <HelpCircle className="h-4 w-4 text-[#EA580C]" />
              <span className="hidden md:inline">Guide</span>
            </Button>

            {!isPOS && (
              <Button
                size="sm"
                onClick={() => navigate('/pos')}
                className="h-10 px-3.5 rounded-xl font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New Order</span>
              </Button>
            )}

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FB] cursor-pointer"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EA580C] px-1 text-[10px] font-bold text-white leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-80 z-40 rounded-2xl border border-[#E5E7EB] bg-white shadow-xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
                    <span className="font-display text-sm font-bold text-[#172033]">
                      Notifications ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markAllNotificationsRead();
                          toast.success('All notifications marked as read');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-sm text-[#64748B]">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={cn(
                            'w-full px-4 py-3 text-left transition-colors hover:bg-[#F8F9FB] cursor-pointer',
                            !n.read && 'bg-orange-50/40'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#172033]">{n.title}</p>
                            {!n.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#EA580C]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#64748B] leading-snug">{n.message}</p>
                          <p className="mt-1 text-[11px] text-[#94A3B8]">
                            {new Date(n.time).toLocaleTimeString('en-IN', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white pl-1.5 pr-2.5 text-left hover:bg-[#F8F9FB] cursor-pointer"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#172033] text-xs font-bold text-white">
                  {settings.staffName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="hidden md:block leading-tight">
                  <p className="text-xs font-semibold text-[#172033]">{settings.staffName}</p>
                  <p className="text-[11px] text-[#64748B]">{settings.staffRole}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-12 z-40 w-56 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                  <div className="border-b border-[#F1F5F9] px-3 py-2.5">
                    <p className="text-xs font-semibold text-[#172033]">{settings.staffName}</p>
                    <p className="text-[11px] text-[#64748B]">{settings.name} · Demo Mode</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8F9FB] hover:text-[#172033] cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    Restaurant Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      resetDemoData();
                      toast.success('Demo data has been reset to defaults');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset Demo Data
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main
          className={cn(
            'flex-1 overflow-y-auto overflow-x-hidden',
            isPOS ? 'p-0' : 'p-4 pb-24 sm:p-6 lg:pb-6'
          )}
        >
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar (hidden on desktop and on POS so View Cart stays clear) */}
        {!isPOS && (
          <nav
            aria-label="Mobile navigation"
            className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-[#E5E7EB] bg-white/95 backdrop-blur-sm px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            {[
              { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
              { to: '/tables', label: 'Tables', icon: FloorIcon, end: false },
              { to: '/pos', label: 'POS', icon: ShoppingBag, end: false },
              { to: '/orders', label: 'Orders', icon: ReceiptText, end: false },
            ].map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                    isActive ? 'text-[#EA580C] font-semibold' : 'text-[#64748B]'
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium text-[#64748B] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          </nav>
        )}
      </div>
      <DemoGuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
