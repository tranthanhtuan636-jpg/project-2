'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { getToken } from '@/lib/api';

export function ModulePlaceholder({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      <header
        className="h-16 px-6 border-b flex items-center justify-between"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-80"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Về Trang chủ
        </Link>

        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck
            className="w-4 h-4"
            style={{ color: 'var(--accent-primary)' }}
          />
          <span>BH Ô Tô Platform</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div
          className="max-w-md w-full rounded-[var(--radius-lg)] border p-8 text-center flex flex-col items-center gap-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div
            className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center"
            style={{
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              color: 'var(--accent-primary)',
            }}
          >
            {icon}
          </div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
          <Link
            href="/"
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-[var(--radius-sm)]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại Trang chủ
          </Link>
        </div>
      </main>
    </div>
  );
}
