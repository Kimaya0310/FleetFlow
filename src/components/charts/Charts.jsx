import React, { useState } from 'react';

export function MiniSparkline({ data = [], color = '#2563EB', height = 34 }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 100;

  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-24 h-9 overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function LineChart({ data = [], color = '#2563EB', unit = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const width = 560;
  const height = 220;
  const padX = 36;
  const padY = 20;
  const max = Math.max(...data.map((d) => d.value), 1) * 1.12;

  const coords = data.map((d, i) => ({
    x: padX + (i / Math.max(data.length - 1, 1)) * (width - padX * 2),
    y: height - padY - (d.value / max) * (height - padY * 2),
    ...d,
  }));

  const pathD = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = height - padY - t * (height - padY * 2);
          return (
            <g key={t}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-[#64748B] text-[10px] font-mono"
              >
                {Math.round(max * t)}
              </text>
            </g>
          );
        })}

        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, i) => (
          <g key={pt.label}>
            <text
              x={pt.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-[#64748B] text-[10px]"
            >
              {pt.label}
            </text>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 6 : 3.5}
              fill={hoverIdx === i ? color : '#FFFFFF'}
              stroke={color}
              strokeWidth="2.2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}

        {hoverIdx !== null && coords[hoverIdx] && (
          <g transform={`translate(${coords[hoverIdx].x}, ${coords[hoverIdx].y - 14})`}>
            <rect x="-34" y="-22" width="68" height="20" rx="6" fill="#0F172A" />
            <text y="-9" textAnchor="middle" className="fill-white text-[10px] font-mono font-medium">
              {coords[hoverIdx].value}
              {unit}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function AreaChart({ data = [], color = '#7C3AED', prefix = '$' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const width = 560;
  const height = 220;
  const padX = 44;
  const padY = 20;
  const max = Math.max(...data.map((d) => d.value), 1) * 1.15;

  const coords = data.map((d, i) => ({
    x: padX + (i / Math.max(data.length - 1, 1)) * (width - padX * 2),
    y: height - padY - (d.value / max) * (height - padY * 2),
    ...d,
  }));

  const lineD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${lineD} L ${coords[coords.length - 1]?.x || padX} ${height - padY} L ${padX} ${height - padY} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = height - padY - t * (height - padY * 2);
          return (
            <g key={t}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-[#64748B] text-[10px] font-mono"
              >
                {prefix}
                {Math.round((max * t) / 1000)}k
              </text>
            </g>
          );
        })}

        <path d={areaD} fill="url(#areaGrad)" />
        <path d={lineD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {coords.map((pt, i) => (
          <g key={pt.label}>
            <text x={pt.x} y={height - 2} textAnchor="middle" className="fill-[#64748B] text-[10px]">
              {pt.label}
            </text>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 6 : 3.5}
              fill={hoverIdx === i ? color : '#FFFFFF'}
              stroke={color}
              strokeWidth="2.2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}

        {hoverIdx !== null && coords[hoverIdx] && (
          <g transform={`translate(${coords[hoverIdx].x}, ${coords[hoverIdx].y - 14})`}>
            <rect x="-38" y="-22" width="76" height="20" rx="6" fill="#0F172A" />
            <text y="-9" textAnchor="middle" className="fill-white text-[10px] font-mono font-medium">
              {prefix}
              {coords[hoverIdx].value.toLocaleString()}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function BarChart({ data = [], color = '#2563EB' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="space-y-3 pt-1">
      {data.map((item, i) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <div
            key={item.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-slate-200">
                {item.label}
              </span>
              <span className="font-mono-num font-semibold text-[#0F172A] dark:text-slate-100">
                {item.value} orders
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  backgroundColor: hoverIdx === i ? '#1D4ED8' : color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ segments = [] }) {
  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          {segments.map((seg) => {
            const len = (seg.value / total) * circumference;
            const dashArray = `${len} ${circumference - len}`;
            const dashOffset = -offset;
            offset += len;
            return (
              <circle
                key={seg.label}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-heading font-bold font-mono-num text-[#0F172A] dark:text-white">
            {total}
          </span>
          <span className="text-[11px] text-[#64748B]">Total Orders</span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-2 gap-2.5">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="flex items-center justify-between p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-xs text-[#64748B] dark:text-slate-300 truncate">
                {seg.label}
              </span>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#0F172A] dark:text-white ml-2">
              {seg.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
