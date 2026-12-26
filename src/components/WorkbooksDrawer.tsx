import React from 'react';
import { User } from 'firebase/auth';
import { ExternalLink, FileSpreadsheet, FolderOpen, LogIn, LogOut, Plus, Trash2, X } from 'lucide-react';
import { SavedWorkbookRecord } from '../types';
import { getStarterTemplates, WorkbookTemplate } from '../data/templates';
import { getStandaloneBrowserUrl } from '../firebase';

interface WorkbooksDrawerProps {
  user: User | null;
  activeWorkbookId: string | null;
  savedWorkbooks: SavedWorkbookRecord[];
  showStandaloneSignInHint: boolean;
  onOpenSaved: (wb: SavedWorkbookRecord) => void;
  onDeleteSaved: (wbId: string) => void;
  onLoadTemplate: (tpl: WorkbookTemplate) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

export const WorkbooksDrawer: React.FC<WorkbooksDrawerProps> = ({
  user,
  activeWorkbookId,
  savedWorkbooks,
  showStandaloneSignInHint,
  onOpenSaved,
  onDeleteSaved,
  onLoadTemplate,
  onSignIn,
  onSignOut,
  onClose,
}) => {
  const templates = getStarterTemplates();
  const standaloneUrl = getStandaloneBrowserUrl();

  return (
    <div className="modal-backdrop" style={{ justifyContent: 'flex-end', padding: 0 }} onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Workbooks and Templates">
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderOpen size={17} color="var(--accent)" />
            Workbooks &amp; Templates
          </h2>
          <button id="drawer-close-btn" type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Account & Saved Workbooks */}
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                My Saved Workbooks
              </span>
              {user && (
                <button id="drawer-signout-btn" type="button" className="btn" style={{ height: 26, fontSize: 11.5 }} onClick={onSignOut}>
                  <LogOut size={12} />
                  Sign Out
                </button>
              )}
            </div>

            {!user ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 9,
                  border: '1px solid var(--border-subtle)',
                  background: 'hsl(210, 25%, 98%)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Sign in with Google to save workbooks to your account and reopen them anytime.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button id="drawer-signin-btn" type="button" className="btn btn-primary" onClick={onSignIn}>
                    <LogIn size={14} />
                    Sign in with Google
                  </button>
                  {showStandaloneSignInHint && (
                    <a
                      id="drawer-open-browser-signin-link"
                      href={standaloneUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="open-browser-link"
                    >
                      <ExternalLink size={13} />
                      Open in Browser to Sign In
                    </a>
                  )}
                </div>
              </div>
            ) : savedWorkbooks.length === 0 ? (
              <div style={{ padding: 14, borderRadius: 9, border: '1px dashed var(--border-strong)', fontSize: 12.5, color: 'var(--text-muted)' }}>
                No saved workbooks yet. Click <strong>Save Workbook</strong> in the top bar to save your current sheet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {savedWorkbooks.map((wb) => {
                  const isCurrent = wb.id === activeWorkbookId;
                  return (
                    <div
                      key={wb.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 9,
                        border: `1px solid ${isCurrent ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        background: isCurrent ? 'var(--accent-soft)' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSaved(wb)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          textAlign: 'left',
                          cursor: 'pointer',
                          padding: 0,
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {wb.title}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          {wb.sheetCount} {wb.sheetCount === 1 ? 'sheet' : 'sheets'} · {wb.cellCount} cells ·{' '}
                          {wb.updatedAtMs ? new Date(wb.updatedAtMs).toLocaleDateString() : 'Just now'}
                        </div>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onDeleteSaved(wb.id)}
                        title="Delete saved workbook"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Starter Templates */}
          <section>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: 10 }}>
              New from Starter Template
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {templates.map((tpl) => (
                <button
                  key={tpl.key}
                  id={`template-btn-${tpl.key}`}
                  type="button"
                  onClick={() => onLoadTemplate(tpl)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: 12,
                    borderRadius: 9,
                    border: '1px solid var(--border-subtle)',
                    background: '#ffffff',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 7,
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {tpl.key === 'blank-workbook' ? <Plus size={16} /> : <FileSpreadsheet size={16} />}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {tpl.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
                      {tpl.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
