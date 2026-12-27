import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { ConditionalRule } from '../types';

interface ConditionalModalProps {
  currentRangeLabel: string;
  rules: ConditionalRule[];
  onAddRule: (rule: ConditionalRule) => void;
  onDeleteRule: (id: string) => void;
  onClose: () => void;
}

const PRESET_STYLES = [
  { label: 'Emerald Fill (Positive)', textColor: '#065f46', bgColor: '#d1fae5' },
  { label: 'Crimson Fill (Alert)', textColor: '#991b1b', bgColor: '#fee2e2' },
  { label: 'Amber Fill (Watch)', textColor: '#92400e', bgColor: '#fef3c7' },
  { label: 'Cobalt Fill (Highlight)', textColor: '#1e40af', bgColor: '#dbeafe' },
];

export const ConditionalModal: React.FC<ConditionalModalProps> = ({
  currentRangeLabel,
  rules,
  onAddRule,
  onDeleteRule,
  onClose,
}) => {
  const [range, setRange] = useState(currentRangeLabel);
  const [type, setType] = useState<ConditionalRule['type']>('gt');
  const [value, setValue] = useState('1000');
  const [presetIdx, setPresetIdx] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = PRESET_STYLES[presetIdx] || PRESET_STYLES[0];
    onAddRule({
      id: `cf_${Date.now()}`,
      range: range.trim().toUpperCase() || currentRangeLabel,
      type,
      value: type === 'heatmap' ? '' : value,
      textColor: preset.textColor,
      bgColor: preset.bgColor,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ width: 'min(500px, 100%)' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Conditional Formatting Rules</h2>
          <button id="cf-close-btn" type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            <div className="cf-form-grid">
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                Apply to Range
                <input
                  id="cf-range-input"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  style={{ height: 32, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                Format Cells If...
                <select
                  id="cf-type-select"
                  value={type}
                  onChange={(e) => setType(e.target.value as ConditionalRule['type'])}
                  style={{ height: 32, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border-subtle)' }}
                >
                  <option value="gt">Greater than (&gt;)</option>
                  <option value="lt">Less than (&lt;)</option>
                  <option value="contains">Text contains</option>
                  <option value="heatmap">Color Scale (Min → Max Heatmap)</option>
                </select>
              </label>
            </div>

            {type !== 'heatmap' && (
              <div className="cf-form-grid">
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                  Value or Text
                  <input
                    id="cf-value-input"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    style={{ height: 32, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border-subtle)' }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                  Highlight Style
                  <select
                    id="cf-style-select"
                    value={presetIdx}
                    onChange={(e) => setPresetIdx(Number(e.target.value))}
                    style={{ height: 32, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border-subtle)' }}
                  >
                    {PRESET_STYLES.map((p, i) => (
                      <option key={i} value={i}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <button id="cf-add-rule-btn" type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
              Add Formatting Rule
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Active Rules on This Sheet ({rules.length})
            </div>
            {rules.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                No conditional rules configured yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {rules.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 7,
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, minWidth: 0 }}>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: 4,
                          background: r.type === 'heatmap' ? 'linear-gradient(90deg, #fef3c7, #6ee7b7)' : r.bgColor,
                          color: r.textColor,
                          fontWeight: 600,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {r.range}
                      </span>
                      <span style={{ overflowWrap: 'anywhere' }}>
                        {r.type === 'gt' && `Value > ${r.value}`}
                        {r.type === 'lt' && `Value < ${r.value}`}
                        {r.type === 'contains' && `Contains "${r.value}"`}
                        {r.type === 'heatmap' && 'Min–Max Color Scale'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDeleteRule(r.id)}
                      title="Remove rule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
