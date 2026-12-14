'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  LayoutDashboard,
  Users,
  CalendarClock,
  Settings,
  Search,
  Sun,
  Moon,
  Plus,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { clearToken, getToken } from '@/lib/api';
import { CustomerDrawer } from './CustomerDrawer';

const NAV_ITEMS = [
  { href: '/crm', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/customers', label: 'Khách hàng & Xe', icon: Users },
  { href: '/renewals', label: 'Lịch gia hạn', icon: CalendarClock },
  { href: '/settings', label: 'Cài đặt & MCP', icon: Settings },
];

export function AppShell({
  title,
  onRefresh,
  children,
}: {
  title: string;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
    }
    const savedTheme = localStorage.getItem('baohiemoto_theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setDark(true);
    }
  }, [router]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('baohiemoto_theme', next ? 'dark' : 'light');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/customers?query=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLogout = () => {
    clearToken();
    router.replace('/login');
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 border-r flex flex-col transition-transform duration-150 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="h-16 px-5 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <span
              className="w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="leading-tight">
              <div className="text-sm">BH Ô Tô CRM</div>
              <div
                className="text-[11px] font-normal"
                style={{ color: 'var(--text-muted)' }}
              >
                @_baohiemototoanquoc
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden p-1"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2 mb-1 rounded-[var(--radius-sm)] text-xs font-medium border hover:opacity-80"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Home className="w-3.5 h-3.5" />
            Trang chủ Platform
          </Link>
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-sm)] text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? 'rgba(37, 99, 235, 0.1)'
                    : 'transparent',
                  color: active
                    ? 'var(--accent-primary)'
                    : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div
          className="p-3 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-[var(--radius-sm)] text-sm hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-16 px-4 lg:px-6 border-b flex items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-[var(--radius-sm)] border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base lg:text-lg font-semibold truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleSearch} className="hidden md:flex relative">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên, SĐT, biển số..."
                className="pl-9 pr-3 py-1.5 w-60 text-sm rounded-[var(--radius-sm)] border outline-none"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </form>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Đổi giao diện Sáng/Tối"
              className="p-2 rounded-[var(--radius-sm)] border hover:opacity-80"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-[var(--radius-sm)]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Thêm khách hàng</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <CustomerDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreated={onRefresh}
      />
    </div>
  );
}
