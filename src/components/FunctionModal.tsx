import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FORMULA_CATALOG, FormulaDoc } from '../engine/formula';

interface FunctionModalProps {
  onInsert: (fnName: string) => void;
  onClose: () => void;
}

const CATEGORIES = ['All', 'Math', 'Stats', 'Logical', 'Text', 'Financial', 'Date'] as const;

export const FunctionModal: React.FC<FunctionModalProps> = ({ onInsert, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    return FORMULA_CATALOG.filter((fn) => {
      if (category !== 'All' && fn.category !== category) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        fn.name.toLowerCase().includes(q) ||
        fn.description.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="fx-modal-title">
        <div className="modal-header">
          <h2 id="fx-modal-title">Insert Spreadsheet Function (fx)</h2>
          <button id="fx-modal-close-btn" type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: 'var(--text-muted)' }} />
              <input
                id="fx-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SUM, IF, AVERAGE, PMT..."
                style={{
                  width: '100%',
                  height: 32,
                  paddingLeft: 30,
                  paddingRight: 10,
                  borderRadius: 7,
                  border: '1px solid var(--border-subtle)',
                  fontSize: 13,
                }}
                autoFocus
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 14 }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                id={`fx-cat-${cat.toLowerCase()}`}
                type="button"
                className={`btn ${category === cat ? 'btn-subtle' : ''}`}
                style={{ height: 27, fontSize: 12, padding: '0 10px' }}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map((fn: FormulaDoc) => (
              <div
                key={fn.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border-subtle)',
                  background: 'hsl(210, 25%, 99%)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <code style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 12.5, color: 'var(--accent-strong)' }}>
                      {fn.syntax}
                    </code>
                    <span style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 999, background: 'hsl(210, 22%, 94%)', color: 'var(--text-secondary)' }}>
                      {fn.category}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {fn.description}
                  </div>
                  <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 3 }}>
                    Example: {fn.example}
                  </div>
                </div>
                <button
                  id={`insert-fn-${fn.name.toLowerCase()}`}
                  type="button"
                  className="btn btn-subtle"
                  onClick={() => onInsert(fn.name)}
                >
                  Insert
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
