import React, { useMemo } from 'react';
import { BarChart3, LineChart, PieChart, X } from 'lucide-react';
import { ChartConfig, ComputedCell, Worksheet } from '../types';
import { coordToId, normalizeRange, parseRangeString } from '../engine/formula';

interface QuickChartProps {
  chart: ChartConfig;
  sheet: Worksheet;
  computedSheet: Record<string, ComputedCell>;
  onUpdate: (next: ChartConfig) => void;
  onClose: () => void;
}

const SERIES_COLORS = [
  'hsl(154, 65%, 30%)',
  'hsl(212, 72%, 46%)',
  'hsl(36, 86%, 48%)',
  'hsl(262, 56%, 52%)',
  'hsl(342, 68%, 48%)',
];

export const QuickChart: React.FC<QuickChartProps> = ({
  chart,
  sheet,
  computedSheet,
  onUpdate,
  onClose,
}) => {
  const parsedData = useMemo(() => {
    const parsedRange = parseRangeString(chart.range);
    if (!parsedRange) return null;
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(parsedRange);
    const rowCount = maxRow - minRow + 1;
    const colCount = maxCol - minCol + 1;
    if (rowCount < 1 || colCount < 2) return null;

    let firstRowHasText = false;
    for (let c = minCol + 1; c <= maxCol; c++) {
      const comp = computedSheet[coordToId(minRow, c)];
      if (comp && !comp.isNumeric && String(comp.value).trim() !== '') {
        firstRowHasText = true;
      }
    }

    const startDataRow = firstRowHasText && rowCount > 1 ? minRow + 1 : minRow;
    const seriesNames: string[] = [];
    for (let c = minCol + 1; c <= maxCol; c++) {
      if (firstRowHasText && rowCount > 1) {
        const headerId = coordToId(minRow, c);
        seriesNames.push(computedSheet[headerId]?.display || sheet.cells[headerId]?.raw || `Col ${c + 1}`);
      } else {
        seriesNames.push(`Series ${c - minCol}`);
      }
    }

    const categories: { label: string; values: number[] }[] = [];
    for (let r = startDataRow; r <= maxRow; r++) {
      const labelId = coordToId(r, minCol);
      const label = computedSheet[labelId]?.display || sheet.cells[labelId]?.raw || `Row ${r + 1}`;
      const values: number[] = [];
      for (let c = minCol + 1; c <= maxCol; c++) {
        const comp = computedSheet[coordToId(r, c)];
        values.push(comp && comp.isNumeric && typeof comp.value === 'number' ? comp.value : 0);
      }
      categories.push({ label, values });
    }

    return { seriesNames, categories };
  }, [chart.range, sheet, computedSheet]);

  const maxVal = useMemo(() => {
    if (!parsedData || parsedData.categories.length === 0) return 100;
    let m = 0;
    for (const cat of parsedData.categories) {
      for (const v of cat.values) {
        if (Math.abs(v) > m) m = Math.abs(v);
      }
    }
    return m === 0 ? 100 : m * 1.12;
  }, [parsedData]);

  return (
    <aside className="chart-floating-card" aria-label="Sheet Data Chart">
      <div className="chart-card-header">
        <div className="chart-card-title-row">
          <input
            id="chart-title-input"
            className="chart-card-title"
            value={chart.title}
            onChange={(e) => onUpdate({ ...chart, title: e.target.value })}
            aria-label="Chart title"
          />
        </div>
        <div className="chart-card-controls">
          <input
            id="chart-range-input"
            value={chart.range}
            onChange={(e) => onUpdate({ ...chart, range: e.target.value.toUpperCase() })}
            style={{
              width: 68,
              height: 26,
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              padding: '0 5px',
              border: '1px solid var(--border-subtle)',
              borderRadius: 5,
            }}
            title="Data Range (e.g. A3:E6)"
            aria-label="Chart data range"
          />
          <button
            id="chart-type-bar-btn"
            type="button"
            className={`icon-btn ${chart.type === 'bar' ? 'active' : ''}`}
            onClick={() => onUpdate({ ...chart, type: 'bar' })}
            title="Bar Chart"
          >
            <BarChart3 size={14} />
          </button>
          <button
            id="chart-type-line-btn"
            type="button"
            className={`icon-btn ${chart.type === 'line' ? 'active' : ''}`}
            onClick={() => onUpdate({ ...chart, type: 'line' })}
            title="Line Chart"
          >
            <LineChart size={14} />
          </button>
          <button
            id="chart-type-pie-btn"
            type="button"
            className={`icon-btn ${chart.type === 'pie' ? 'active' : ''}`}
            onClick={() => onUpdate({ ...chart, type: 'pie' })}
            title="Pie Chart"
          >
            <PieChart size={14} />
          </button>
          <button
            id="chart-close-btn"
            type="button"
            className="icon-btn"
            onClick={onClose}
            title="Close Chart"
            aria-label="Close Chart"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="chart-card-body">
        {!parsedData || parsedData.categories.length === 0 ? (
          <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
            Select a multi-column range (such as <code>A3:E6</code>) with labels in the first column and numbers to the right.
          </div>
        ) : chart.type === 'pie' ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 14 }}>
            <svg viewBox="0 0 160 160" width="140" height="140">
              {(() => {
                const totals = parsedData.categories.map((c) =>
                  Math.max(0, c.values.reduce((acc, v) => acc + v, 0))
                );
                const grandTotal = totals.reduce((a, b) => a + b, 0) || 1;
                let accAngle = -Math.PI / 2;
                return totals.map((val, idx) => {
                  const sliceAngle = (val / grandTotal) * Math.PI * 2;
                  const x1 = 80 + 64 * Math.cos(accAngle);
                  const y1 = 80 + 64 * Math.sin(accAngle);
                  const x2 = 80 + 64 * Math.cos(accAngle + sliceAngle);
                  const y2 = 80 + 64 * Math.sin(accAngle + sliceAngle);
                  const largeArc = sliceAngle > Math.PI ? 1 : 0;
                  accAngle += sliceAngle;
                  if (totals.filter((t) => t > 0).length === 1 && val > 0) {
                    return (
                      <circle
                        key={idx}
                        cx="80"
                        cy="80"
                        r="64"
                        fill={SERIES_COLORS[idx % SERIES_COLORS.length]}
                      />
                    );
                  }
                  return (
                    <path
                      key={idx}
                      d={`M 80 80 L ${x1} ${y1} A 64 64 0 ${largeArc} 1 ${x2} ${y2} Z`}
                      fill={SERIES_COLORS[idx % SERIES_COLORS.length]}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  );
                });
              })()}
              <circle cx="80" cy="80" r="30" fill="#ffffff" />
            </svg>
            <div style={{ flex: '1 1 150px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {parsedData.categories.slice(0, 6).map((cat, idx) => {
                const sum = cat.values.reduce((a, b) => a + b, 0);
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11.5 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 2,
                          background: SERIES_COLORS[idx % SERIES_COLORS.length],
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{cat.label}</span>
                    </span>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 11, flexShrink: 0 }}>
                      {sum.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <svg viewBox="0 0 400 185" width="100%" height="165">
              {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                const y = 148 - t * 124;
                const val = maxVal * t;
                return (
                  <g key={idx}>
                    <line x1="48" y1={y} x2="390" y2={y} stroke="#e2e8f0" strokeDasharray={idx === 0 ? undefined : '3 3'} />
                    <text x="43" y={y + 3} textAnchor="end" fontSize="9.5" fill="#64748b">
                      {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {chart.type === 'bar' &&
                parsedData.categories.map((cat, cIdx) => {
                  const groupW = 336 / parsedData.categories.length;
                  const sCount = Math.min(cat.values.length, 5);
                  const barW = Math.min(22, (groupW - 14) / Math.max(1, sCount));
                  const groupStart = 54 + cIdx * groupW + (groupW - barW * sCount) / 2;
                  return (
                    <g key={cIdx}>
                      {cat.values.slice(0, 5).map((v, sIdx) => {
                        const h = Math.max(1, (Math.max(0, v) / maxVal) * 124);
                        return (
                          <rect
                            key={sIdx}
                            x={groupStart + sIdx * barW}
                            y={148 - h}
                            width={Math.max(4, barW - 2)}
                            height={h}
                            rx="2"
                            fill={SERIES_COLORS[sIdx % SERIES_COLORS.length]}
                          />
                        );
                      })}
                      <text
                        x={54 + cIdx * groupW + groupW / 2}
                        y="165"
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="#334155"
                      >
                        {cat.label.length > 12 ? `${cat.label.slice(0, 11)}…` : cat.label}
                      </text>
                    </g>
                  );
                })}

              {chart.type === 'line' &&
                parsedData.seriesNames.slice(0, 5).map((_sName, sIdx) => {
                  const count = parsedData.categories.length;
                  const step = count > 1 ? 320 / (count - 1) : 0;
                  const pts = parsedData.categories.map((cat, cIdx) => {
                    const x = count > 1 ? 60 + cIdx * step : 220;
                    const v = cat.values[sIdx] ?? 0;
                    const y = 148 - (Math.max(0, v) / maxVal) * 124;
                    return { x, y, label: cat.label };
                  });
                  const poly = pts.map((p) => `${p.x},${p.y}`).join(' ');
                  const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
                  return (
                    <g key={sIdx}>
                      <polyline fill="none" stroke={color} strokeWidth="2.2" points={poly} />
                      {pts.map((p, idx) => (
                        <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill="#ffffff" stroke={color} strokeWidth="2" />
                      ))}
                    </g>
                  );
                })}

              {chart.type === 'line' &&
                parsedData.categories.map((cat, cIdx) => {
                  const count = parsedData.categories.length;
                  const step = count > 1 ? 320 / (count - 1) : 0;
                  const x = count > 1 ? 60 + cIdx * step : 220;
                  return (
                    <text key={cIdx} x={x} y="165" textAnchor="middle" fontSize="9.5" fill="#334155">
                      {cat.label.length > 11 ? `${cat.label.slice(0, 10)}…` : cat.label}
                    </text>
                  );
                })}
            </svg>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 4 }}>
              {parsedData.seriesNames.slice(0, 5).map((name, idx) => (
                <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-secondary)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: SERIES_COLORS[idx % SERIES_COLORS.length] }} />
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
