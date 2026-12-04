'use client';

import React from 'react';
import { Copy } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/Toast';
import { API_BASE } from '@/lib/api';

export default function SettingsPage() {
  const { showToast } = useToast();
  const mcpUrl = API_BASE.replace(/\/api\/?$/, '/mcp');

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        baohiemoto: {
          url: mcpUrl,
          headers: {
            'x-api-key': '<MCP_API_KEY_CỦA_BẠN>',
          },
        },
      },
    },
    null,
    2,
  );

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Đã copy ${label}`);
  };

  return (
    <AppShell title="Cài đặt & Kết nối MCP">
      <div className="max-w-3xl flex flex-col gap-5">
        <div
          className="rounded-[var(--radius-md)] border p-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h2 className="text-sm font-semibold mb-2">
            Remote MCP Server Endpoint
          </h2>
          <p
            className="text-xs mb-3"
            style={{ color: 'var(--text-secondary)' }}
          >
            Dùng URL này để kết nối Antigravity, Claude Desktop hoặc Cursor trực tiếp vào CRM Bảo Hiểm Ô Tô Toàn Quốc.
          </p>
          <div
            className="flex items-center justify-between px-3 py-2 rounded-[var(--radius-sm)] border text-sm font-mono"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span className="truncate">{mcpUrl}</span>
            <button
              type="button"
              onClick={() => copyText(mcpUrl, 'MCP URL')}
              className="p-1.5 hover:opacity-80"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className="rounded-[var(--radius-md)] border p-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">
              Cấu hình mẫu cho AI Client (JSON)
            </h2>
            <button
              type="button"
              onClick={() => copyText(mcpConfigJson, 'cấu hình JSON')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Copy className="w-3.5 h-3.5" />
              Copy JSON
            </button>
          </div>
          <pre
            className="p-4 rounded-[var(--radius-sm)] border text-xs overflow-x-auto font-mono"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {mcpConfigJson}
          </pre>
        </div>
      </div>
    </AppShell>
  );
}
