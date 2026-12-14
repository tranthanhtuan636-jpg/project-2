'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Megaphone,
  Calculator,
  Users,
  ShieldCheck,
  User,
  LogOut,
  Sun,
  Moon,
  ArrowRight,
} from 'lucide-react';
import { clearToken, getToken } from '@/lib/api';

const MODULES = [
  {
    href: '/market-research',
    title: 'Nghiên cứu thị trường',
    description: 'Phân tích nhu cầu bảo hiểm ô tô, đối thủ và xu hướng từ khóa.',
    icon: TrendingUp,
    accent: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.10)',
  },
  {
    href: '/media',
    title: 'Truyền thông',
    description: 'Quản lý nội dung kênh TikTok, Facebook, Zalo và lịch đăng bài.',
    icon: Megaphone,
    accent: '#9333ea',
    bg: 'rgba(147, 51, 234, 0.10)',
  },
  {
    href: '/quotes',
    title: 'Báo giá',
    description: 'Tính nhanh phí TNDS, bảo hiểm thân vỏ và tạo báo giá gửi khách.',
    icon: Calculator,
    accent: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
  },
  {
    href: '/crm',
    title: 'Khách hàng',
    description: 'Hệ thống CRM quản lý khách hàng, xe, hợp đồng và nhắc tái tục.',
    icon: Users,
    accent: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.10)',
  },
];

export default function PortalHomePage() {
  const router = useRouter();
  const [dark, setDark] = useState(false);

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

  const handleLogout = () => {
    clearToken();
    router.replace('/login');
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      {/* Top Header */}
      <header
        className="h-16 px-6 lg:px-10 border-b flex items-center justify-between"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5 font-semibold">
          <span
            className="w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">
              BH Ô Tô Platform
            </div>
            <div
              className="text-[11px] font-normal"
              style={{ color: 'var(--text-muted)' }}
            >
              @_baohiemototoanquoc
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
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

          <div className="flex items-center gap-2.5 pl-1">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <User className="w-4 h-4" />
            </span>
            <span className="text-sm font-medium hidden sm:inline">
              Trần Thanh Tuấn
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className="p-2 rounded-[var(--radius-sm)] border hover:opacity-80"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Portal Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full flex flex-col items-center text-center gap-10">
          <div className="max-w-2xl flex flex-col gap-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              <span style={{ color: 'var(--accent-primary)' }}>
                BH Ô Tô Platform
              </span>{' '}
              | Điều hành &amp; Chăm sóc Khách hàng
            </h1>
            <p
              className="text-sm sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              Nền tảng tập trung cho nghiên cứu thị trường, truyền thông, báo giá
              và quản lý khách hàng bảo hiểm ô tô toàn quốc.
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group rounded-[var(--radius-lg)] border p-6 flex flex-col justify-between gap-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex flex-col gap-4">
                    <span
                      className="w-11 h-11 rounded-[var(--radius-md)] flex items-center justify-center"
                      style={{
                        backgroundColor: mod.bg,
                        color: mod.accent,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold mb-1.5">
                        {mod.title}
                      </h2>
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 text-xs font-medium opacity-80 group-hover:opacity-100"
                    style={{ color: mod.accent }}
                  >
                    Mở module <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
