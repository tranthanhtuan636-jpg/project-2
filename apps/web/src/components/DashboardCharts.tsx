'use client';

import React, { useState } from 'react';
import {
  CUSTOMER_SOURCE_LABEL,
  CustomerSource,
  formatVND,
} from '@/lib/api';

function formatShortVND(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}tỷ`;
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

export function RevenueCommissionLineChart({
  data,
  selectedMonth,
}: {
  data: Array<{ month: number; revenue: number; commission: number }>;
  selectedMonth: number | null;
}) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const width = 760;
  const height = 250;
  const padLeft = 56;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.revenue, d.commission]),
  );

  const getX = (idx: number) =>
    padLeft + (idx / Math.max(1, data.length - 1)) * chartW;
  const getY = (val: number) =>
    padTop + chartH - (val / maxVal) * chartH;

  const revenuePoints = data
    .map((d, i) => `${getX(i)},${getY(d.revenue)}`)
    .join(' ');
  const commissionPoints = data
    .map((d, i) => `${getX(i)},${getY(d.commission)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const activePoint =
    hoveredMonth !== null
      ? data.find((d) => d.month === hoveredMonth)
      : selectedMonth !== null
        ? data.find((d) => d.month === selectedMonth)
        : null;

  return (
    <div className="relative w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 inline-block bg-blue-600" />
            Doanh số
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 inline-block bg-green-600" />
            Hoa hồng
          </span>
        </div>

        {activePoint && (
          <div
            className="text-xs px-2.5 py-1 rounded-[var(--radius-sm)] border tabular-nums"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span className="font-semibold">Tháng {activePoint.month}:</span>{' '}
            <span className="text-blue-600 font-medium">
              Doanh số {formatVND(activePoint.revenue)}
            </span>{' '}
            ·{' '}
            <span className="text-green-600 font-medium">
              Hoa hồng {formatVND(activePoint.commission)}
            </span>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[560px] h-auto select-none"
        >
          {/* Horizontal grid lines & Y labels */}
          {yTicks.map((t) => {
            const val = Math.round(maxVal * t);
            const y = getY(val);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--text-muted)"
                >
                  {formatShortVND(val)}
                </text>
              </g>
            );
          })}

          {/* Highlight selected month band */}
          {selectedMonth !== null && (
            <rect
              x={getX(selectedMonth - 1) - 18}
              y={padTop}
              width={36}
              height={chartH}
              rx={6}
              fill="rgba(37, 99, 235, 0.08)"
            />
          )}

          {/* Lines */}
          {data.length > 0 && (
            <>
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={revenuePoints}
              />
              <polyline
                fill="none"
                stroke="#16a34a"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={commissionPoints}
              />
            </>
          )}

          {/* Points & X labels */}
          {data.map((d, i) => {
            const x = getX(i);
            const yRev = getY(d.revenue);
            const yCom = getY(d.commission);
            const isHighlighted =
              hoveredMonth === d.month || selectedMonth === d.month;

            return (
              <g
                key={d.month}
                onMouseEnter={() => setHoveredMonth(d.month)}
                onMouseLeave={() => setHoveredMonth(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x - 20}
                  y={padTop}
                  width={40}
                  height={chartH + 25}
                  fill="transparent"
                />
                <circle
                  cx={x}
                  cy={yRev}
                  r={isHighlighted ? 5.5 : 3.5}
                  fill="#2563eb"
                  stroke="var(--bg-elevated)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={x}
                  cy={yCom}
                  r={isHighlighted ? 5.5 : 3.5}
                  fill="#16a34a"
                  stroke="var(--bg-elevated)"
                  strokeWidth="1.5"
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isHighlighted ? '700' : '400'}
                  fill={
                    isHighlighted
                      ? 'var(--accent-primary)'
                      : 'var(--text-muted)'
                  }
                >
                  T{d.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function InsurerBarChart({
  data,
}: {
  data: Array<{ insurerName: string; revenue: number }>;
}) {
  if (!data.length) {
    return (
      <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
        Chưa có dữ liệu doanh số theo hãng bảo hiểm trong kỳ này.
      </p>
    );
  }

  const maxRev = Math.max(1, ...data.map((d) => d.revenue));

  return (
    <div className="flex flex-col gap-3">
      {data.map((item) => {
        const pct = Math.max(4, Math.round((item.revenue / maxRev) * 100));
        return (
          <div key={item.insurerName} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium truncate">{item.insurerName}</span>
              <span className="tabular-nums font-semibold">
                {formatVND(item.revenue)}
              </span>
            </div>
            <div
              className="h-2.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: 'var(--accent-primary)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SOURCE_COLORS: Record<CustomerSource, string> = {
  FACEBOOK: '#2563eb',
  TIKTOK: '#0f172a',
  ZALO: '#0284c7',
  REFERRAL: '#16a34a',
  COLLABORATOR: '#9333ea',
  RETURNING: '#d97706',
  OTHER: '#64748b',
};

export function CustomerSourceDonutChart({
  data,
}: {
  data: Array<{ source: CustomerSource; count: number; percentage: number }>;
}) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const size = 156;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            data
              .filter((d) => d.count > 0)
              .map((d) => {
                const segLength = (d.count / total) * circumference;
                const offset = cumulativeOffset;
                cumulativeOffset += segLength;
                return (
                  <circle
                    key={d.source}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={SOURCE_COLORS[d.source]}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${segLength} ${circumference - segLength}`}
                    strokeDashoffset={-offset}
                  />
                );
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold tabular-nums">{total}</span>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Khách hàng
          </span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
        {data.map((d) => (
          <div
            key={d.source}
            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-[var(--radius-sm)] border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: SOURCE_COLORS[d.source] }}
              />
              <span className="truncate">
                {CUSTOMER_SOURCE_LABEL[d.source]}
              </span>
            </span>
            <span className="tabular-nums font-medium ml-2">
              {d.count} ({d.percentage}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
