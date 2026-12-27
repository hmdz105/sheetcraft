import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart3,
  Bold,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  Grid3X3,
  Italic,
  ListOrdered,
  LogIn,
  MoreHorizontal,
  PaintBucket,
  Paintbrush,
  Plus,
  Redo2,
  Save,
  Scissors,
  Search,
  Sigma,
  Sparkles,
  Strikethrough,
  Table2,
  Type,
  Underline,
  Undo2,
  Upload,
  WrapText,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  getStandaloneBrowserUrl,
  handleFirestoreError,
  isEmbeddedPreviewFrame,
  normalizeLocalhostHostname,
  OperationType,
  signInWithGoogle,
} from './firebase';
import {
  BorderPreset,
  CellCoord,
  CellData,
  CellStyle,
  ConditionalRule,
  HorizontalAlign,
  NumberFormatType,
  SavedWorkbookRecord,
  SelectionRange,
  Worksheet,
} from './types';
import {
  colIndexToLabel,
  computeSelectionStats,
  computeWorkbookSheets,
  coordToId,
  extractFormulaHighlights,
  formatSelectionLabel,
  FORMULA_CATALOG,
  normalizeRange,
  parseRangeString,
  shiftFormulaReferences,
} from './engine/formula';
import { createBlankSheet, getStarterTemplates, WorkbookTemplate } from './data/templates';
import { QuickChart } from './components/QuickChart';
import { FunctionModal } from './components/FunctionModal';
import { ConditionalModal } from './components/ConditionalModal';
import { WorkbooksDrawer } from './components/WorkbooksDrawer';

const TEXT_COLOR_SWATCHES = [
  '#0f172a',
  '#334155',
  '#065f46',
  '#1d4ed8',
  '#7c2d12',
  '#b91c1c',
  '#6d28d9',
  '#be185d',
  '#0f766e',
  '#b45309',
  '#4d7c0f',
  '#ffffff',
];

const FILL_COLOR_SWATCHES = [
  '#ffffff',
  '#f8fafc',
  '#f1f5f9',
  '#ecfdf5',
  '#d1fae5',
  '#dbeafe',
  '#fef3c7',
  '#fde68a',
  '#fee2e2',
  '#fce7f3',
  '#e0e7ff',
  '#0f5132',
];

const FONT_FAMILIES = [
  { label: 'Inter', value: 'Inter, sans-serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
];

const FONT_SIZES = [10, 11, 12, 13, 14, 16, 18, 20, 24];

interface ClipboardBuffer {
  rows: number;
  cols: number;
  originRow: number;
  originCol: number;
  cells: { dRow: number; dCol: number; data: CellData }[];
}

function cloneSheets(sheets: Worksheet[]): Worksheet[] {
  return JSON.parse(JSON.stringify(sheets)) as Worksheet[];
}

function parseDelimitedText(text: string): string[][] {
  const delimiter = text.includes('\t') ? '\t' : ',';
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();

  return lines.map((line) => {
    if (delimiter === '\t') return line.split('\t');
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  });
}

function getBorderCss(border?: BorderPreset): React.CSSProperties {
  switch (border) {
    case 'all':
      return {
        borderTop: '1px solid #475569',
        borderRight: '1px solid #475569',
        borderBottom: '1px solid #475569',
        borderLeft: '1px solid #475569',
      };
    case 'outer':
      return {
        boxShadow: 'inset 0 0 0 1.5px #1e293b',
      };
    case 'bottomThick':
      return {
        borderBottom: '2px solid #0f172a',
      };
    default:
      return {};
  }
}

export const App: React.FC = () => {
  const initialTemplate = useMemo(() => getStarterTemplates()[0], []);

  // Auth & Firestore State
  const [user, setUser] = useState<User | null>(null);
  const [savedWorkbooks, setSavedWorkbooks] = useState<SavedWorkbookRecord[]>([]);
  const [activeWorkbookId, setActiveWorkbookId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [authPopupError, setAuthPopupError] = useState(false);

  // Workbook State
  const [workbookTitle, setWorkbookTitle] = useState<string>(initialTemplate.title);
  const [sheets, setSheets] = useState<Worksheet[]>(() => {
    const cloned = cloneSheets(initialTemplate.sheets);
    if (typeof window !== 'undefined' && window.innerWidth <= 720 && cloned[0]) {
      cloned[0].chart = null;
    }
    return cloned;
  });
  const [activeSheetId, setActiveSheetId] = useState<string>(initialTemplate.sheets[0].id);

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<Worksheet[][]>([]);
  const [redoStack, setRedoStack] = useState<Worksheet[][]>([]);

  // Grid Selection & Editing State
  const [activeCell, setActiveCell] = useState<CellCoord>({ row: 3, col: 1 });
  const [selection, setSelection] = useState<SelectionRange>({
    start: { row: 3, col: 1 },
    end: { row: 3, col: 1 },
  });
  const [isDraggingSelect, setIsDraggingSelect] = useState(false);
  const [isDraggingFill, setIsDraggingFill] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editingSource, setEditingSource] = useState<'cell' | 'bar'>('cell');
  const [draftValue, setDraftValue] = useState('');
  const [nameBoxText, setNameBoxText] = useState('B4');

  // Clipboard & Format Painter
  const [clipboard, setClipboard] = useState<ClipboardBuffer | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<CellStyle | null>(null);

  // Modals, Popovers & Utility UI
  const [openColorMenu, setOpenColorMenu] = useState<{
    kind: 'text' | 'fill';
    x: number;
    y: number;
  } | null>(null);
  const [openAutoSumMenu, setOpenAutoSumMenu] = useState<{ x: number; y: number } | null>(null);
  const [showFxModal, setShowFxModal] = useState(false);
  const [showConditionalModal, setShowConditionalModal] = useState(false);
  const [showWorkbooksDrawer, setShowWorkbooksDrawer] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renamingTabText, setRenamingTabText] = useState('');
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; row: number; col: number } | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  const cellInputRef = useRef<HTMLInputElement | null>(null);
  const formulaInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);
  const autoSumMenuRef = useRef<HTMLDivElement | null>(null);

  const clampFloatingElement = useCallback(
    (el: HTMLElement | null, anchorX: number, anchorY: number, flipAbove = true) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const margin = 10;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = anchorX;
      if (left + rect.width > vw - margin) {
        const flippedLeft = anchorX - rect.width;
        left = flippedLeft >= margin ? flippedLeft : Math.max(margin, vw - rect.width - margin);
      }
      if (left < margin) left = margin;

      let top = anchorY;
      if (top + rect.height > vh - margin) {
        if (flipAbove && anchorY - rect.height >= margin) {
          top = anchorY - rect.height;
        } else {
          top = Math.max(margin, vh - rect.height - margin);
        }
      }
      if (top < margin) top = margin;

      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
    },
    []
  );

  useLayoutEffect(() => {
    if (contextMenu) {
      clampFloatingElement(contextMenuRef.current, contextMenu.x, contextMenu.y, true);
    }
  }, [contextMenu, clampFloatingElement]);

  useLayoutEffect(() => {
    if (openColorMenu) {
      clampFloatingElement(colorMenuRef.current, openColorMenu.x, openColorMenu.y, false);
    }
  }, [openColorMenu, clampFloatingElement]);

  useLayoutEffect(() => {
    if (openAutoSumMenu) {
      clampFloatingElement(autoSumMenuRef.current, openAutoSumMenu.x, openAutoSumMenu.y, false);
    }
  }, [openAutoSumMenu, clampFloatingElement]);

  const embeddedFrame = useMemo(() => isEmbeddedPreviewFrame(), []);

  // Normalize 127.0.0.1 -> localhost on initial load for Firebase Auth compatibility
  useEffect(() => {
    normalizeLocalhostHostname();
  }, []);

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Scoped Firebase Auth & Firestore listener (strictly gated on authenticated user)
  useEffect(() => {
    let unsubWorkbooks: Unsubscribe | null = null;
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubWorkbooks?.();
      unsubWorkbooks = null;
      setUser(currentUser);
      if (!currentUser) {
        setSavedWorkbooks([]);
        return;
      }
      const q = query(
        collection(db, 'workbooks'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubWorkbooks = onSnapshot(
        q,
        (snap) => {
          const items: SavedWorkbookRecord[] = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : 0;
            return {
              id: d.id,
              ownerId: String(data.ownerId || ''),
              title: String(data.title || 'Untitled Workbook'),
              activeSheetId: String(data.activeSheetId || 'sheet_1'),
              sheetsJson: String(data.sheetsJson || '[]'),
              sheetCount: Number(data.sheetCount || 1),
              cellCount: Number(data.cellCount || 0),
              updatedAtMs: ts,
            };
          });
          items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
          setSavedWorkbooks(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'workbooks')
      );
    });

    return () => {
      unsubWorkbooks?.();
      unsubAuth();
    };
  }, []);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0],
    [sheets, activeSheetId]
  );

  // Sync formula bar & name box when selection changes and not editing
  useEffect(() => {
    setNameBoxText(formatSelectionLabel(selection));
  }, [selection]);

  useEffect(() => {
    if (!isEditing) {
      const id = coordToId(activeCell.row, activeCell.col);
      setDraftValue(activeSheet.cells[id]?.raw ?? '');
    }
  }, [activeCell, activeSheet, isEditing]);

  // Evaluate all formulas across all sheets
  const computedWorkbook = useMemo(() => computeWorkbookSheets(sheets), [sheets]);
  const computedSheet = computedWorkbook[activeSheet.id] || {};

  // Live selection aggregates
  const selectionStats = useMemo(
    () => computeSelectionStats(activeSheet, computedSheet, selection),
    [activeSheet, computedSheet, selection]
  );

  // Formula reference highlight map when editing a formula
  const formulaRefColors = useMemo(() => {
    if (!isEditing || !draftValue.startsWith('=')) return new Map<string, string>();
    return extractFormulaHighlights(draftValue);
  }, [isEditing, draftValue]);

  // Formula autocomplete suggestions
  const autocompleteMatches = useMemo(() => {
    if (!isEditing || !draftValue.startsWith('=')) return [];
    const match = /([A-Za-z]{1,12})$/.exec(draftValue);
    if (!match) return [];
    const prefix = match[1].toUpperCase();
    return FORMULA_CATALOG.filter((fn) => fn.name.startsWith(prefix)).slice(0, 6);
  }, [isEditing, draftValue]);

  // Conditional Formatting computed cell map
  const conditionalCellStyles = useMemo(() => {
    const map = new Map<string, { color?: string; bg?: string }>();
    const rules = activeSheet.conditionalRules || [];
    for (const rule of rules) {
      const parsed = parseRangeString(rule.range);
      if (!parsed) continue;
      const { minRow, maxRow, minCol, maxCol } = normalizeRange(parsed);

      if (rule.type === 'heatmap') {
        let minVal = Infinity;
        let maxVal = -Infinity;
        for (let r = minRow; r <= maxRow; r++) {
          for (let c = minCol; c <= maxCol; c++) {
            const comp = computedSheet[coordToId(r, c)];
            if (comp?.isNumeric && typeof comp.value === 'number') {
              if (comp.value < minVal) minVal = comp.value;
              if (comp.value > maxVal) maxVal = comp.value;
            }
          }
        }
        if (minVal < Infinity && maxVal > minVal) {
          for (let r = minRow; r <= maxRow; r++) {
            for (let c = minCol; c <= maxCol; c++) {
              const id = coordToId(r, c);
              const comp = computedSheet[id];
              if (comp?.isNumeric && typeof comp.value === 'number') {
                const ratio = (comp.value - minVal) / (maxVal - minVal);
                const hue = Math.round(38 + ratio * 114); // Warm Amber (38) -> Fresh Emerald (152)
                map.set(id, {
                  bg: `hsl(${hue}, 78%, 88%)`,
                  color: '#0f172a',
                });
              }
            }
          }
        }
        continue;
      }

      const targetNum = Number(rule.value ?? '');
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const id = coordToId(r, c);
          const comp = computedSheet[id];
          if (!comp) continue;
          let matched = false;
          if (rule.type === 'gt' && comp.isNumeric && typeof comp.value === 'number' && !Number.isNaN(targetNum)) {
            matched = comp.value > targetNum;
          } else if (rule.type === 'lt' && comp.isNumeric && typeof comp.value === 'number' && !Number.isNaN(targetNum)) {
            matched = comp.value < targetNum;
          } else if (rule.type === 'contains' && rule.value) {
            matched = comp.display.toLowerCase().includes(rule.value.toLowerCase());
          }
          if (matched) {
            map.set(id, { color: rule.textColor, bg: rule.bgColor });
          }
        }
      }
    }
    return map;
  }, [activeSheet.conditionalRules, computedSheet]);

  const mutateWorkbook = useCallback(
    (updater: (prev: Worksheet[]) => Worksheet[]) => {
      setSheets((prev) => {
        const snapshot = cloneSheets(prev);
        setUndoStack((u) => [...u.slice(-39), snapshot]);
        setRedoStack([]);
        setIsDirty(true);
        return updater(cloneSheets(prev));
      });
    },
    []
  );

  const mutateActiveSheet = useCallback(
    (updater: (sheet: Worksheet) => void) => {
      mutateWorkbook((nextSheets) => {
        const target = nextSheets.find((s) => s.id === activeSheet.id);
        if (target) updater(target);
        return nextSheets;
      });
    },
    [activeSheet.id, mutateWorkbook]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const last = prevUndo[prevUndo.length - 1];
      setSheets((current) => {
        setRedoStack((r) => [...r, cloneSheets(current)]);
        return last;
      });
      setIsDirty(true);
      return prevUndo.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setSheets((current) => {
        setUndoStack((u) => [...u, cloneSheets(current)]);
        return next;
      });
      setIsDirty(true);
      return prevRedo.slice(0, -1);
    });
  }, []);

  const commitEdit = useCallback(
    (moveDelta?: { dRow: number; dCol: number }) => {
      if (isEditing) {
        const cellId = coordToId(activeCell.row, activeCell.col);
        const existingRaw = activeSheet.cells[cellId]?.raw ?? '';
        if (draftValue !== existingRaw) {
          mutateActiveSheet((sheet) => {
            if (!draftValue && !sheet.cells[cellId]?.style) {
              delete sheet.cells[cellId];
            } else {
              sheet.cells[cellId] = {
                ...sheet.cells[cellId],
                raw: draftValue,
              };
            }
          });
        }
        setIsEditing(false);
      }
      if (moveDelta) {
        const nextRow = Math.max(0, Math.min(activeSheet.rowCount - 1, activeCell.row + moveDelta.dRow));
        const nextCol = Math.max(0, Math.min(activeSheet.colCount - 1, activeCell.col + moveDelta.dCol));
        const nextCoord = { row: nextRow, col: nextCol };
        setActiveCell(nextCoord);
        setSelection({ start: nextCoord, end: nextCoord });
      }
    },
    [isEditing, activeCell, activeSheet, draftValue, mutateActiveSheet]
  );

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    const id = coordToId(activeCell.row, activeCell.col);
    setDraftValue(activeSheet.cells[id]?.raw ?? '');
  }, [activeCell, activeSheet]);

  const startCellEdit = useCallback(
    (initialText?: string, source: 'cell' | 'bar' = 'cell') => {
      const id = coordToId(activeCell.row, activeCell.col);
      const val = initialText !== undefined ? initialText : activeSheet.cells[id]?.raw ?? '';
      setDraftValue(val);
      setEditingSource(source);
      setIsEditing(true);
      window.requestAnimationFrame(() => {
        if (source === 'cell') {
          cellInputRef.current?.focus();
        } else {
          formulaInputRef.current?.focus();
        }
      });
    },
    [activeCell, activeSheet]
  );

  // Formatting helpers applied to entire selection
  const activeCellStyle: CellStyle = useMemo(() => {
    const id = coordToId(activeCell.row, activeCell.col);
    return activeSheet.cells[id]?.style || {};
  }, [activeCell, activeSheet]);

  const applyStyleToSelection = useCallback(
    (patcher: (prev: CellStyle) => CellStyle) => {
      const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
      mutateActiveSheet((sheet) => {
        for (let r = minRow; r <= maxRow; r++) {
          for (let c = minCol; c <= maxCol; c++) {
            const id = coordToId(r, c);
            const cur = sheet.cells[id] || { raw: '' };
            const nextStyle = patcher(cur.style || {});
            sheet.cells[id] = { ...cur, style: nextStyle };
          }
        }
      });
    },
    [selection, mutateActiveSheet]
  );

  const clearSelectionFormatting = useCallback(() => {
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
    mutateActiveSheet((sheet) => {
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const id = coordToId(r, c);
          if (!sheet.cells[id]) continue;
          if (!sheet.cells[id].raw) {
            delete sheet.cells[id];
          } else {
            delete sheet.cells[id].style;
          }
        }
      }
    });
  }, [selection, mutateActiveSheet]);

  const clearSelectionContents = useCallback(() => {
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
    mutateActiveSheet((sheet) => {
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const id = coordToId(r, c);
          if (!sheet.cells[id]) continue;
          if (sheet.cells[id].style && Object.keys(sheet.cells[id].style!).length > 0) {
            sheet.cells[id] = { ...sheet.cells[id], raw: '' };
          } else {
            delete sheet.cells[id];
          }
        }
      }
    });
  }, [selection, mutateActiveSheet]);

  // Copy / Cut / Paste
  const handleCopy = useCallback(
    (isCut = false) => {
      const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
      const copiedCells: ClipboardBuffer['cells'] = [];
      const tsvRows: string[] = [];

      for (let r = minRow; r <= maxRow; r++) {
        const rowVals: string[] = [];
        for (let c = minCol; c <= maxCol; c++) {
          const id = coordToId(r, c);
          const cell = activeSheet.cells[id];
          if (cell) {
            copiedCells.push({
              dRow: r - minRow,
              dCol: c - minCol,
              data: JSON.parse(JSON.stringify(cell)) as CellData,
            });
          }
          rowVals.push(computedSheet[id]?.display ?? '');
        }
        tsvRows.push(rowVals.join('\t'));
      }

      setClipboard({
        rows: maxRow - minRow + 1,
        cols: maxCol - minCol + 1,
        originRow: minRow,
        originCol: minCol,
        cells: copiedCells,
      });

      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(tsvRows.join('\n')).catch(() => {});
      }

      if (isCut) {
        clearSelectionContents();
      }
      showToast(isCut ? 'Cut selection to clipboard' : 'Copied selection');
    },
    [selection, activeSheet, computedSheet, clearSelectionContents, showToast]
  );

  const handlePasteInternal = useCallback(() => {
    if (!clipboard) return;
    const baseRow = activeCell.row;
    const baseCol = activeCell.col;
    const dRowShift = baseRow - clipboard.originRow;
    const dColShift = baseCol - clipboard.originCol;

    mutateActiveSheet((sheet) => {
      for (let r = 0; r < clipboard.rows; r++) {
        for (let c = 0; c < clipboard.cols; c++) {
          const destR = baseRow + r;
          const destC = baseCol + c;
          if (destR >= sheet.rowCount || destC >= sheet.colCount) continue;
          delete sheet.cells[coordToId(destR, destC)];
        }
      }
      for (const item of clipboard.cells) {
        const destR = baseRow + item.dRow;
        const destC = baseCol + item.dCol;
        if (destR >= sheet.rowCount || destC >= sheet.colCount) continue;
        const shiftedRaw = shiftFormulaReferences(item.data.raw, dRowShift, dColShift);
        sheet.cells[coordToId(destR, destC)] = {
          raw: shiftedRaw,
          style: item.data.style ? { ...item.data.style } : undefined,
        };
      }
    });
    setSelection({
      start: { row: baseRow, col: baseCol },
      end: {
        row: Math.min(activeSheet.rowCount - 1, baseRow + clipboard.rows - 1),
        col: Math.min(activeSheet.colCount - 1, baseCol + clipboard.cols - 1),
      },
    });
  }, [clipboard, activeCell, activeSheet.rowCount, activeSheet.colCount, mutateActiveSheet]);

  // AutoSum Σ quick formula insertion
  const handleAutoSum = useCallback(
    (fnName: 'SUM' | 'AVERAGE' | 'COUNT' | 'MAX' | 'MIN') => {
      setOpenAutoSumMenu(null);
      const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
      const isSingle = minRow === maxRow && minCol === maxCol;

      if (!isSingle) {
        // Place aggregate formula directly below (or to the right if single row)
        if (minRow === maxRow && maxCol + 1 < activeSheet.colCount) {
          const destId = coordToId(minRow, maxCol + 1);
          const rangeStr = `${coordToId(minRow, minCol)}:${coordToId(maxRow, maxCol)}`;
          mutateActiveSheet((sheet) => {
            sheet.cells[destId] = {
              ...sheet.cells[destId],
              raw: `=${fnName}(${rangeStr})`,
              style: { ...(sheet.cells[destId]?.style || {}), bold: true },
            };
          });
          const destCoord = { row: minRow, col: maxCol + 1 };
          setActiveCell(destCoord);
          setSelection({ start: destCoord, end: destCoord });
          return;
        }
        if (maxRow + 1 < activeSheet.rowCount) {
          mutateActiveSheet((sheet) => {
            for (let c = minCol; c <= maxCol; c++) {
              const destId = coordToId(maxRow + 1, c);
              const rangeStr = `${coordToId(minRow, c)}:${coordToId(maxRow, c)}`;
              sheet.cells[destId] = {
                ...sheet.cells[destId],
                raw: `=${fnName}(${rangeStr})`,
                style: { ...(sheet.cells[destId]?.style || {}), bold: true },
              };
            }
          });
          const destCoord = { row: maxRow + 1, col: minCol };
          setActiveCell(destCoord);
          setSelection({ start: destCoord, end: { row: maxRow + 1, col: maxCol } });
          return;
        }
      }

      // Single cell selected: detect contiguous numbers above or to the left
      let topRow = activeCell.row - 1;
      while (topRow >= 0) {
        const comp = computedSheet[coordToId(topRow, activeCell.col)];
        if (!comp || !comp.isNumeric) break;
        topRow--;
      }
      topRow++;

      if (topRow < activeCell.row) {
        const rangeStr = `${coordToId(topRow, activeCell.col)}:${coordToId(activeCell.row - 1, activeCell.col)}`;
        const id = coordToId(activeCell.row, activeCell.col);
        mutateActiveSheet((sheet) => {
          sheet.cells[id] = {
            ...sheet.cells[id],
            raw: `=${fnName}(${rangeStr})`,
            style: { ...(sheet.cells[id]?.style || {}), bold: true },
          };
        });
      } else {
        startCellEdit(`=${fnName}()`, 'bar');
      }
    },
    [selection, activeCell, activeSheet, computedSheet, mutateActiveSheet, startCellEdit]
  );

  // Sort selected rows by active column
  const handleSortSelection = useCallback(
    (direction: 'asc' | 'desc') => {
      const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
      const sortStartRow = minRow === maxRow ? 1 : minRow;
      const sortEndRow = minRow === maxRow ? activeSheet.rowCount - 1 : maxRow;
      const sortMinCol = minRow === maxRow ? 0 : minCol;
      const sortMaxCol = minRow === maxRow ? activeSheet.colCount - 1 : maxCol;
      const keyCol = activeCell.col;

      const rowIndices: number[] = [];
      for (let r = sortStartRow; r <= sortEndRow; r++) {
        let hasAny = false;
        for (let c = sortMinCol; c <= sortMaxCol; c++) {
          if (activeSheet.cells[coordToId(r, c)]?.raw) {
            hasAny = true;
            break;
          }
        }
        if (hasAny) rowIndices.push(r);
      }
      if (rowIndices.length <= 1) return;

      const extracted = rowIndices.map((r) => {
        const keyId = coordToId(r, keyCol);
        const comp = computedSheet[keyId];
        const rowCells: Record<number, CellData | undefined> = {};
        for (let c = sortMinCol; c <= sortMaxCol; c++) {
          const cell = activeSheet.cells[coordToId(r, c)];
          rowCells[c] = cell ? (JSON.parse(JSON.stringify(cell)) as CellData) : undefined;
        }
        return {
          sortVal: comp?.value ?? '',
          isNum: comp?.isNumeric ?? false,
          rowCells,
        };
      });

      extracted.sort((a, b) => {
        let cmp = 0;
        if (a.isNum && b.isNum) {
          cmp = Number(a.sortVal) - Number(b.sortVal);
        } else {
          cmp = String(a.sortVal).localeCompare(String(b.sortVal), undefined, { numeric: true });
        }
        return direction === 'asc' ? cmp : -cmp;
      });

      const minTargetRow = Math.min(...rowIndices);
      mutateActiveSheet((sheet) => {
        for (const r of rowIndices) {
          for (let c = sortMinCol; c <= sortMaxCol; c++) {
            delete sheet.cells[coordToId(r, c)];
          }
        }
        extracted.forEach((item, idx) => {
          const targetR = minTargetRow + idx;
          for (let c = sortMinCol; c <= sortMaxCol; c++) {
            const cell = item.rowCells[c];
            if (cell) {
              sheet.cells[coordToId(targetR, c)] = cell;
            }
          }
        });
      });
      showToast(`Sorted ${direction === 'asc' ? 'A → Z' : 'Z → A'} by Column ${colIndexToLabel(keyCol)}`);
    },
    [selection, activeSheet, activeCell.col, computedSheet, mutateActiveSheet, showToast]
  );

  // Row & Column Insertion / Deletion
  const insertRowAt = useCallback(
    (targetRow: number) => {
      mutateActiveSheet((sheet) => {
        const nextCells: Record<string, CellData> = {};
        for (const [id, data] of Object.entries(sheet.cells)) {
          const m = /^([A-Z]+)(\d+)$/.exec(id);
          if (!m) continue;
          const col = m[1];
          const r = parseInt(m[2], 10) - 1;
          const newR = r >= targetRow ? r + 1 : r;
          const shiftedRaw = r >= targetRow ? shiftFormulaReferences(data.raw, 1, 0) : data.raw;
          nextCells[`${col}${newR + 1}`] = { ...data, raw: shiftedRaw };
        }
        sheet.cells = nextCells;
        sheet.rowCount = Math.min(500, sheet.rowCount + 1);
      });
    },
    [mutateActiveSheet]
  );

  const deleteRowAt = useCallback(
    (targetRow: number) => {
      mutateActiveSheet((sheet) => {
        const nextCells: Record<string, CellData> = {};
        for (const [id, data] of Object.entries(sheet.cells)) {
          const m = /^([A-Z]+)(\d+)$/.exec(id);
          if (!m) continue;
          const col = m[1];
          const r = parseInt(m[2], 10) - 1;
          if (r === targetRow) continue;
          const newR = r > targetRow ? r - 1 : r;
          nextCells[`${col}${newR + 1}`] = data;
        }
        sheet.cells = nextCells;
      });
    },
    [mutateActiveSheet]
  );

  const insertColAt = useCallback(
    (targetCol: number) => {
      mutateActiveSheet((sheet) => {
        const nextCells: Record<string, CellData> = {};
        for (const [id, data] of Object.entries(sheet.cells)) {
          const parsed = parseRangeString(id);
          if (!parsed) continue;
          const c = parsed.start.col;
          const r = parsed.start.row;
          const newC = c >= targetCol ? c + 1 : c;
          if (newC >= sheet.colCount) continue;
          nextCells[coordToId(r, newC)] = data;
        }
        sheet.cells = nextCells;
      });
    },
    [mutateActiveSheet]
  );

  const deleteColAt = useCallback(
    (targetCol: number) => {
      mutateActiveSheet((sheet) => {
        const nextCells: Record<string, CellData> = {};
        for (const [id, data] of Object.entries(sheet.cells)) {
          const parsed = parseRangeString(id);
          if (!parsed) continue;
          const c = parsed.start.col;
          const r = parsed.start.row;
          if (c === targetCol) continue;
          const newC = c > targetCol ? c - 1 : c;
          nextCells[coordToId(r, newC)] = data;
        }
        sheet.cells = nextCells;
      });
    },
    [mutateActiveSheet]
  );

  // CSV Export & Import
  const handleExportCsv = useCallback(() => {
    let maxR = 0;
    let maxC = 0;
    for (const id of Object.keys(activeSheet.cells)) {
      const p = parseRangeString(id);
      if (p) {
        if (p.start.row > maxR) maxR = p.start.row;
        if (p.start.col > maxC) maxC = p.start.col;
      }
    }
    const rows: string[] = [];
    for (let r = 0; r <= maxR; r++) {
      const cols: string[] = [];
      for (let c = 0; c <= maxC; c++) {
        const val = computedSheet[coordToId(r, c)]?.display ?? '';
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          cols.push(`"${val.replace(/"/g, '""')}"`);
        } else {
          cols.push(val);
        }
      }
      rows.push(cols.join(','));
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.name.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase() || 'sheet'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${activeSheet.name}.csv`);
  }, [activeSheet, computedSheet, showToast]);

  const importDelimitedTextAsSheet = useCallback(
    (text: string, rawFileName: string) => {
      const matrix = parseDelimitedText(text);
      const newId = `sheet_${Date.now()}`;
      const cleanName = rawFileName.replace(/\.[^.]+$/, '').slice(0, 24) || 'Imported';
      const newSheet = createBlankSheet(newId, cleanName);
      newSheet.rowCount = Math.max(60, Math.min(500, matrix.length + 15));
      matrix.slice(0, 500).forEach((row, rIdx) => {
        row.slice(0, 26).forEach((val, cIdx) => {
          if (val.trim() !== '') {
            newSheet.cells[coordToId(rIdx, cIdx)] = {
              raw: val,
              style: rIdx === 0 ? { bold: true, bg: '#f1f5f9' } : undefined,
            };
          }
        });
      });
      mutateWorkbook((prev) => [...prev, newSheet]);
      setActiveSheetId(newId);
      showToast(`Imported "${cleanName}" (${matrix.length} rows)`);
    },
    [mutateWorkbook, showToast]
  );

  const handleImportCsvFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importDelimitedTextAsSheet(String(reader.result || ''), file.name);
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [importDelimitedTextAsSheet]
  );

  const handleNewWorkbook = useCallback(() => {
    if (isEditing) {
      commitEdit();
    }
    const freshSheet = createBlankSheet('sheet_1', 'Sheet1');
    setWorkbookTitle('Untitled Workbook');
    setSheets([freshSheet]);
    setActiveSheetId(freshSheet.id);
    setActiveWorkbookId(null);
    setActiveCell({ row: 0, col: 0 });
    setSelection({ start: { row: 0, col: 0 }, end: { row: 0, col: 0 } });
    setUndoStack([]);
    setRedoStack([]);
    setIsDirty(false);
    setShowWorkbooksDrawer(false);
    showToast('Created new blank workbook');
  }, [isEditing, commitEdit, showToast]);

  const handleDownloadWorkbookJson = useCallback(() => {
    if (isEditing) {
      commitEdit();
    }
    const payload = {
      title: workbookTitle.trim() || 'Untitled Workbook',
      activeSheetId: activeSheet.id,
      sheets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(workbookTitle.trim() || 'workbook').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.sheetcraft.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded workbook .json file');
  }, [isEditing, commitEdit, workbookTitle, activeSheet.id, sheets, showToast]);

  const handleLoadLocalFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const parsed = JSON.parse(text) as
              | { title?: string; activeSheetId?: string; sheets?: Worksheet[] }
              | Worksheet[];
            const loadedSheets = Array.isArray(parsed) ? parsed : parsed.sheets;
            if (!Array.isArray(loadedSheets) || loadedSheets.length === 0) {
              showToast('JSON file does not contain valid sheets.', true);
              return;
            }
            const nextTitle =
              (!Array.isArray(parsed) && parsed.title) ||
              file.name.replace(/\.sheetcraft\.json$|\.json$/i, '') ||
              'Loaded Workbook';
            const nextActive =
              !Array.isArray(parsed) &&
              parsed.activeSheetId &&
              loadedSheets.some((s) => s.id === parsed.activeSheetId)
                ? parsed.activeSheetId
                : loadedSheets[0].id;
            setWorkbookTitle(nextTitle.slice(0, 120));
            setSheets(cloneSheets(loadedSheets));
            setActiveSheetId(nextActive);
            setActiveWorkbookId(null);
            setActiveCell({ row: 0, col: 0 });
            setSelection({ start: { row: 0, col: 0 }, end: { row: 0, col: 0 } });
            setUndoStack([]);
            setRedoStack([]);
            setIsDirty(true);
            setShowWorkbooksDrawer(false);
            showToast(`Loaded "${nextTitle}"`);
          } catch {
            showToast('Could not parse JSON workbook file.', true);
          }
          return;
        }
        importDelimitedTextAsSheet(text, file.name);
        setShowWorkbooksDrawer(false);
      };
      reader.readAsText(file);
    },
    [importDelimitedTextAsSheet, showToast]
  );

  // Smart Fill Series / Increment across dragged column or row selection
  const handleFillSelection = useCallback(() => {
    if (isEditing) {
      commitEdit();
    }
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
    if (minRow === maxRow && minCol === maxCol) {
      showToast('Drag from the first cell to the last cell, then choose Fill.', true);
      return;
    }

    const readNumericCell = (sheet: Worksheet, id: string): number | null => {
      const raw = sheet.cells[id]?.raw?.trim() ?? '';
      if (raw !== '' && !raw.startsWith('=')) {
        const cleaned = raw.replace(/[$,\s]/g, '');
        if (/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) {
          return Number(cleaned);
        }
      }
      const comp = computedSheet[id];
      if (comp && comp.isNumeric && typeof comp.value === 'number' && !Number.isNaN(comp.value)) {
        return comp.value;
      }
      return null;
    };

    let filledAny = false;

    mutateActiveSheet((sheet) => {
      if (maxRow > minRow) {
        // Fill downward per column in the selected range
        for (let c = minCol; c <= maxCol; c++) {
          const firstId = coordToId(minRow, c);
          const firstCell = sheet.cells[firstId];
          const firstRaw = firstCell?.raw ?? '';
          const trimmedFirst = firstRaw.trim();
          if (trimmedFirst === '') continue;

          const baseStyle = firstCell?.style ? { ...firstCell.style } : undefined;
          const startNum = readNumericCell(sheet, firstId);

          if (trimmedFirst.startsWith('=')) {
            for (let r = minRow + 1; r <= maxRow; r++) {
              sheet.cells[coordToId(r, c)] = {
                raw: shiftFormulaReferences(firstRaw, r - minRow, 0),
                style: baseStyle ? { ...baseStyle } : undefined,
              };
            }
            filledAny = true;
          } else if (startNum !== null) {
            let step = 1;
            if (maxRow - minRow >= 2) {
              const secondId = coordToId(minRow + 1, c);
              const secondRaw = sheet.cells[secondId]?.raw?.trim() ?? '';
              const secondNum = secondRaw !== '' ? readNumericCell(sheet, secondId) : null;
              let restEmpty = true;
              for (let r = minRow + 2; r <= maxRow; r++) {
                if ((sheet.cells[coordToId(r, c)]?.raw?.trim() ?? '') !== '') {
                  restEmpty = false;
                  break;
                }
              }
              if (secondNum !== null && restEmpty) {
                step = secondNum - startNum;
              }
            }
            for (let r = minRow + 1; r <= maxRow; r++) {
              const nextVal = Number((startNum + step * (r - minRow)).toFixed(10));
              sheet.cells[coordToId(r, c)] = {
                raw: String(nextVal),
                style: baseStyle ? { ...baseStyle } : undefined,
              };
            }
            filledAny = true;
          } else {
            const trailingMatch = /^(.*?)(\d+)$/.exec(trimmedFirst);
            if (trailingMatch) {
              const prefix = trailingMatch[1];
              const digits = trailingMatch[2];
              const baseInt = parseInt(digits, 10);
              const padLen = digits.startsWith('0') ? digits.length : 0;
              for (let r = minRow + 1; r <= maxRow; r++) {
                const nextInt = baseInt + (r - minRow);
                const formattedInt = padLen > 0 ? String(nextInt).padStart(padLen, '0') : String(nextInt);
                sheet.cells[coordToId(r, c)] = {
                  raw: `${prefix}${formattedInt}`,
                  style: baseStyle ? { ...baseStyle } : undefined,
                };
              }
              filledAny = true;
            } else {
              for (let r = minRow + 1; r <= maxRow; r++) {
                sheet.cells[coordToId(r, c)] = {
                  raw: firstRaw,
                  style: baseStyle ? { ...baseStyle } : undefined,
                };
              }
              filledAny = true;
            }
          }
        }
      } else if (maxCol > minCol) {
        // Single-row horizontal fill across selected columns
        const firstId = coordToId(minRow, minCol);
        const firstCell = sheet.cells[firstId];
        const firstRaw = firstCell?.raw ?? '';
        const trimmedFirst = firstRaw.trim();
        if (trimmedFirst !== '') {
          const baseStyle = firstCell?.style ? { ...firstCell.style } : undefined;
          const startNum = readNumericCell(sheet, firstId);

          if (trimmedFirst.startsWith('=')) {
            for (let c = minCol + 1; c <= maxCol; c++) {
              sheet.cells[coordToId(minRow, c)] = {
                raw: shiftFormulaReferences(firstRaw, 0, c - minCol),
                style: baseStyle ? { ...baseStyle } : undefined,
              };
            }
            filledAny = true;
          } else if (startNum !== null) {
            let step = 1;
            if (maxCol - minCol >= 2) {
              const secondId = coordToId(minRow, minCol + 1);
              const secondRaw = sheet.cells[secondId]?.raw?.trim() ?? '';
              const secondNum = secondRaw !== '' ? readNumericCell(sheet, secondId) : null;
              let restEmpty = true;
              for (let c = minCol + 2; c <= maxCol; c++) {
                if ((sheet.cells[coordToId(minRow, c)]?.raw?.trim() ?? '') !== '') {
                  restEmpty = false;
                  break;
                }
              }
              if (secondNum !== null && restEmpty) {
                step = secondNum - startNum;
              }
            }
            for (let c = minCol + 1; c <= maxCol; c++) {
              const nextVal = Number((startNum + step * (c - minCol)).toFixed(10));
              sheet.cells[coordToId(minRow, c)] = {
                raw: String(nextVal),
                style: baseStyle ? { ...baseStyle } : undefined,
              };
            }
            filledAny = true;
          } else {
            const trailingMatch = /^(.*?)(\d+)$/.exec(trimmedFirst);
            if (trailingMatch) {
              const prefix = trailingMatch[1];
              const digits = trailingMatch[2];
              const baseInt = parseInt(digits, 10);
              const padLen = digits.startsWith('0') ? digits.length : 0;
              for (let c = minCol + 1; c <= maxCol; c++) {
                const nextInt = baseInt + (c - minCol);
                const formattedInt = padLen > 0 ? String(nextInt).padStart(padLen, '0') : String(nextInt);
                sheet.cells[coordToId(minRow, c)] = {
                  raw: `${prefix}${formattedInt}`,
                  style: baseStyle ? { ...baseStyle } : undefined,
                };
              }
              filledAny = true;
            } else {
              for (let c = minCol + 1; c <= maxCol; c++) {
                sheet.cells[coordToId(minRow, c)] = {
                  raw: firstRaw,
                  style: baseStyle ? { ...baseStyle } : undefined,
                };
              }
              filledAny = true;
            }
          }
        }
      }
    });

    if (filledAny) {
      showToast(`Filled series across ${formatSelectionLabel(selection)}`);
    } else {
      showToast('Enter a starting number or value in the first selected cell first.', true);
    }
  }, [isEditing, commitEdit, selection, computedSheet, mutateActiveSheet, showToast]);

  // Firebase Auth & Firestore Save Workbook Handler (Deferred Sign-In on Save)
  const handleSignInClick = useCallback(async () => {
    try {
      setAuthPopupError(false);
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthPopupError(true);
      }
      showToast('Sign-in popup could not complete. Try opening in a full browser tab.', true);
    }
  }, [showToast]);

  const handleSaveWorkbook = useCallback(async () => {
    if (isEditing) {
      commitEdit();
    }

    let currentUser = auth.currentUser;
    if (!currentUser) {
      try {
        setAuthPopupError(false);
        currentUser = await signInWithGoogle();
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (
          code === 'auth/popup-blocked' ||
          code === 'auth/popup-closed-by-user' ||
          code === 'auth/cancelled-popup-request' ||
          code === 'auth/unauthorized-domain'
        ) {
          setAuthPopupError(true);
        }
        showToast('Sign in with Google to save your workbook.', true);
        return;
      }
    }
    if (!currentUser) return;

    // Validate fields against firebase-blueprint.json & firestore.rules constraints
    const cleanTitle = (workbookTitle.trim() || 'Untitled Workbook').slice(0, 120);
    const safeActiveSheetId = /^[a-zA-Z0-9_-]{1,64}$/.test(activeSheet.id)
      ? activeSheet.id
      : 'sheet_1';
    const boundedSheets = sheets.slice(0, 20);
    const serialized = JSON.stringify(boundedSheets);
    if (serialized.length > 500000) {
      showToast('Workbook exceeds maximum 500 KB storage size.', true);
      return;
    }
    let totalCells = 0;
    for (const s of boundedSheets) {
      totalCells += Object.keys(s.cells).length;
    }
    if (totalCells > 50000) {
      showToast('Workbook exceeds 50,000 cell limit.', true);
      return;
    }

    setIsSaving(true);
    const targetId = activeWorkbookId || doc(collection(db, 'workbooks')).id;
    const docPath = `workbooks/${targetId}`;

    try {
      if (activeWorkbookId) {
        await updateDoc(doc(db, 'workbooks', activeWorkbookId), {
          title: cleanTitle,
          activeSheetId: safeActiveSheetId,
          sheetsJson: serialized,
          sheetCount: boundedSheets.length,
          cellCount: totalCells,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workbooks', targetId), {
          ownerId: currentUser.uid,
          title: cleanTitle,
          activeSheetId: safeActiveSheetId,
          sheetsJson: serialized,
          sheetCount: boundedSheets.length,
          cellCount: totalCells,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActiveWorkbookId(targetId);
      }
      setIsDirty(false);
      showToast(`Saved "${cleanTitle}"`);
    } catch (err) {
      showToast('Failed to save workbook.', true);
      handleFirestoreError(
        err,
        activeWorkbookId ? OperationType.UPDATE : OperationType.CREATE,
        docPath
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    isEditing,
    commitEdit,
    workbookTitle,
    activeSheet.id,
    sheets,
    activeWorkbookId,
    showToast,
  ]);

  const handleOpenSavedWorkbook = useCallback(
    (wb: SavedWorkbookRecord) => {
      try {
        const parsedSheets = JSON.parse(wb.sheetsJson) as Worksheet[];
        if (!Array.isArray(parsedSheets) || parsedSheets.length === 0) {
          showToast('Saved workbook has no valid sheets.', true);
          return;
        }
        setWorkbookTitle(wb.title);
        setSheets(parsedSheets);
        const foundActive = parsedSheets.some((s) => s.id === wb.activeSheetId)
          ? wb.activeSheetId
          : parsedSheets[0].id;
        setActiveSheetId(foundActive);
        setActiveWorkbookId(wb.id);
        setUndoStack([]);
        setRedoStack([]);
        setIsDirty(false);
        setShowWorkbooksDrawer(false);
        showToast(`Opened "${wb.title}"`);
      } catch {
        showToast('Could not parse workbook data.', true);
      }
    },
    [showToast]
  );

  const handleDeleteSavedWorkbook = useCallback(
    async (wbId: string) => {
      try {
        await deleteDoc(doc(db, 'workbooks', wbId));
        if (activeWorkbookId === wbId) {
          setActiveWorkbookId(null);
        }
        showToast('Deleted workbook');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `workbooks/${wbId}`);
      }
    },
    [activeWorkbookId, showToast]
  );

  const handleLoadTemplate = useCallback(
    (tpl: WorkbookTemplate) => {
      const cloned = cloneSheets(tpl.sheets);
      setWorkbookTitle(tpl.title);
      setSheets(cloned);
      setActiveSheetId(cloned[0].id);
      setActiveWorkbookId(null);
      setActiveCell({ row: 0, col: 0 });
      setSelection({ start: { row: 0, col: 0 }, end: { row: 0, col: 0 } });
      setUndoStack([]);
      setRedoStack([]);
      setIsDirty(false);
      setShowWorkbooksDrawer(false);
      showToast(`Loaded "${tpl.title}"`);
    },
    [showToast]
  );

  // Mouse End Listener for drag-select & fill-handle drag
  const fillSourceRef = useRef<SelectionRange | null>(null);

  useEffect(() => {
    const onMouseUp = () => {
      if (isDraggingFill && fillSourceRef.current) {
        const src = normalizeRange(fillSourceRef.current);
        const dst = normalizeRange(selection);

        mutateActiveSheet((sheet) => {
          // Vertical fill downward
          if (dst.maxRow > src.maxRow) {
            const srcHeight = src.maxRow - src.minRow + 1;
            for (let c = src.minCol; c <= src.maxCol; c++) {
              // Check linear numeric step if 2+ numeric cells selected
              let linearStep: number | null = null;
              if (srcHeight >= 2) {
                const v0 = Number(sheet.cells[coordToId(src.minRow, c)]?.raw);
                const v1 = Number(sheet.cells[coordToId(src.minRow + 1, c)]?.raw);
                if (!Number.isNaN(v0) && !Number.isNaN(v1)) {
                  linearStep = v1 - v0;
                }
              }
              for (let r = src.maxRow + 1; r <= dst.maxRow; r++) {
                const offset = (r - src.minRow) % srcHeight;
                const templateRow = src.minRow + offset;
                const srcCell = sheet.cells[coordToId(templateRow, c)];
                if (!srcCell) continue;
                let nextRaw = srcCell.raw;
                if (nextRaw.startsWith('=')) {
                  nextRaw = shiftFormulaReferences(nextRaw, r - templateRow, 0);
                } else if (linearStep !== null) {
                  const baseVal = Number(sheet.cells[coordToId(src.minRow, c)]?.raw);
                  nextRaw = String(baseVal + linearStep * (r - src.minRow));
                }
                sheet.cells[coordToId(r, c)] = {
                  raw: nextRaw,
                  style: srcCell.style ? { ...srcCell.style } : undefined,
                };
              }
            }
          }
          // Horizontal fill rightward
          if (dst.maxCol > src.maxCol) {
            const srcWidth = src.maxCol - src.minCol + 1;
            for (let r = src.minRow; r <= src.maxRow; r++) {
              for (let c = src.maxCol + 1; c <= dst.maxCol; c++) {
                const offset = (c - src.minCol) % srcWidth;
                const templateCol = src.minCol + offset;
                const srcCell = sheet.cells[coordToId(r, templateCol)];
                if (!srcCell) continue;
                const nextRaw = srcCell.raw.startsWith('=')
                  ? shiftFormulaReferences(srcCell.raw, 0, c - templateCol)
                  : srcCell.raw;
                sheet.cells[coordToId(r, c)] = {
                  raw: nextRaw,
                  style: srcCell.style ? { ...srcCell.style } : undefined,
                };
              }
            }
          }
        });
      }

      if ((isDraggingSelect || isDraggingFill) && copiedStyle) {
        // Apply Format Painter once on mouse release
        const styleSnapshot = { ...copiedStyle };
        applyStyleToSelection((prev) => ({ ...prev, ...styleSnapshot }));
        setCopiedStyle(null);
      }

      setIsDraggingSelect(false);
      setIsDraggingFill(false);
      fillSourceRef.current = null;
    };

    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  }, [isDraggingFill, isDraggingSelect, selection, copiedStyle, applyStyleToSelection, mutateActiveSheet]);

  // Close popovers on outside click
  useEffect(() => {
    const closeMenus = () => {
      setOpenColorMenu(null);
      setOpenAutoSumMenu(null);
      setContextMenu(null);
    };
    window.addEventListener('click', closeMenus);
    return () => window.removeEventListener('click', closeMenus);
  }, []);

  // Native Paste Listener (handles external Excel/Google Sheets TSV paste!)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const text = e.clipboardData?.getData('text/plain');
      if (text && (text.includes('\t') || text.includes('\n'))) {
        e.preventDefault();
        const matrix = parseDelimitedText(text);
        mutateActiveSheet((sheet) => {
          matrix.forEach((row, rOffset) => {
            row.forEach((val, cOffset) => {
              const destR = activeCell.row + rOffset;
              const destC = activeCell.col + cOffset;
              if (destR < sheet.rowCount && destC < sheet.colCount) {
                const id = coordToId(destR, destC);
                sheet.cells[id] = {
                  ...sheet.cells[id],
                  raw: val,
                };
              }
            });
          });
        });
        return;
      }
      if (clipboard) {
        e.preventDefault();
        handlePasteInternal();
      } else if (text) {
        e.preventDefault();
        const id = coordToId(activeCell.row, activeCell.col);
        mutateActiveSheet((sheet) => {
          sheet.cells[id] = { ...sheet.cells[id], raw: text };
        });
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activeCell, clipboard, handlePasteInternal, mutateActiveSheet]);

  // Global Keyboard Navigation & Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveWorkbook();
        return;
      }
      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowFindBar((v) => !v);
        return;
      }

      if (inInput) return;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        applyStyleToSelection((s) => ({ ...s, bold: !activeCellStyle.bold }));
        return;
      }
      if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        applyStyleToSelection((s) => ({ ...s, italic: !activeCellStyle.italic }));
        return;
      }
      if (mod && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        applyStyleToSelection((s) => ({ ...s, underline: !activeCellStyle.underline }));
        return;
      }
      if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy(false);
        return;
      }
      if (mod && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleCopy(true);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        clearSelectionContents();
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        startCellEdit(undefined, 'cell');
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        startCellEdit(undefined, 'cell');
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const nextCol = Math.max(
          0,
          Math.min(activeSheet.colCount - 1, activeCell.col + (e.shiftKey ? -1 : 1))
        );
        const next = { row: activeCell.row, col: nextCol };
        setActiveCell(next);
        setSelection({ start: next, end: next });
        return;
      }

      const arrowDeltas: Record<string, { dr: number; dc: number }> = {
        ArrowUp: { dr: -1, dc: 0 },
        ArrowDown: { dr: 1, dc: 0 },
        ArrowLeft: { dr: 0, dc: -1 },
        ArrowRight: { dr: 0, dc: 1 },
      };
      if (arrowDeltas[e.key]) {
        e.preventDefault();
        const { dr, dc } = arrowDeltas[e.key];
        if (e.shiftKey) {
          setSelection((prev) => ({
            start: prev.start,
            end: {
              row: Math.max(0, Math.min(activeSheet.rowCount - 1, prev.end.row + dr)),
              col: Math.max(0, Math.min(activeSheet.colCount - 1, prev.end.col + dc)),
            },
          }));
        } else {
          const next = {
            row: Math.max(0, Math.min(activeSheet.rowCount - 1, activeCell.row + dr)),
            col: Math.max(0, Math.min(activeSheet.colCount - 1, activeCell.col + dc)),
          };
          setActiveCell(next);
          setSelection({ start: next, end: next });
        }
        return;
      }

      // Direct typing starts inline editing immediately
      if (!mod && !e.altKey && e.key.length === 1) {
        e.preventDefault();
        startCellEdit(e.key, 'cell');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeCell,
    activeCellStyle,
    activeSheet.rowCount,
    activeSheet.colCount,
    applyStyleToSelection,
    clearSelectionContents,
    handleCopy,
    handleRedo,
    handleSaveWorkbook,
    handleUndo,
    startCellEdit,
  ]);

  // Column & Row Resize Handlers
  const startColumnResize = (e: React.MouseEvent, colIdx: number) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startW = activeSheet.colWidths[colIdx] ?? 110;

    const onMove = (ev: MouseEvent) => {
      const nextW = Math.max(52, Math.min(420, startW + (ev.clientX - startX)));
      setSheets((prev) =>
        prev.map((s) =>
          s.id === activeSheet.id
            ? { ...s, colWidths: { ...s.colWidths, [colIdx]: nextW } }
            : s
        )
      );
    };
    const onUp = () => {
      setIsDirty(true);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startRowResize = (e: React.MouseEvent, rowIdx: number) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const startH = activeSheet.rowHeights[rowIdx] ?? 27;

    const onMove = (ev: MouseEvent) => {
      const nextH = Math.max(22, Math.min(180, startH + (ev.clientY - startY)));
      setSheets((prev) =>
        prev.map((s) =>
          s.id === activeSheet.id
            ? { ...s, rowHeights: { ...s.rowHeights, [rowIdx]: nextH } }
            : s
        )
      );
    };
    const onUp = () => {
      setIsDirty(true);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Point-and-click cell reference insertion when editing a formula
  const formulaPointAnchorRef = useRef<{ prefix: string; suffix: string; startCoord: CellCoord } | null>(null);

  const canInsertFormulaRef = isEditing && draftValue.startsWith('=') && /[=(,+\-*/^&<>:\s]$/.test(draftValue);

  const handleCellMouseDown = (e: React.MouseEvent, row: number, col: number) => {
    if (e.button !== 0) return;

    // Formula point-and-click reference insertion!
    if (isEditing && draftValue.startsWith('=')) {
      const targetInput = editingSource === 'bar' ? formulaInputRef.current : cellInputRef.current;
      const caret = targetInput?.selectionStart ?? draftValue.length;
      const before = draftValue.slice(0, caret);
      const after = draftValue.slice(caret);
      if (/[=(,+\-*/^&<>:\s]$/.test(before) || formulaPointAnchorRef.current) {
        e.preventDefault();
        const refStr = coordToId(row, col);
        formulaPointAnchorRef.current = {
          prefix: before,
          suffix: after,
          startCoord: { row, col },
        };
        setDraftValue(`${before}${refStr}${after}`);
        window.requestAnimationFrame(() => targetInput?.focus());
        return;
      }
    }

    if (isEditing) {
      commitEdit();
    }

    if (e.shiftKey) {
      setSelection((prev) => ({ start: prev.start, end: { row, col } }));
    } else {
      const coord = { row, col };
      setActiveCell(coord);
      setSelection({ start: coord, end: coord });
      setIsDraggingSelect(true);
    }
  };

  const handleCellMouseEnter = (row: number, col: number) => {
    if (formulaPointAnchorRef.current && isEditing && draftValue.startsWith('=')) {
      const anchor = formulaPointAnchorRef.current;
      const startId = coordToId(anchor.startCoord.row, anchor.startCoord.col);
      const endId = coordToId(row, col);
      const rangeToken = startId === endId ? startId : `${startId}:${endId}`;
      setDraftValue(`${anchor.prefix}${rangeToken}${anchor.suffix}`);
      return;
    }

    if (isDraggingFill && fillSourceRef.current) {
      const src = normalizeRange(fillSourceRef.current);
      // Constrain fill drag to either vertical or horizontal extension
      const dRow = Math.max(0, row - src.maxRow);
      const dCol = Math.max(0, col - src.maxCol);
      if (dRow >= dCol) {
        setSelection({
          start: { row: src.minRow, col: src.minCol },
          end: { row: Math.max(src.maxRow, row), col: src.maxCol },
        });
      } else {
        setSelection({
          start: { row: src.minRow, col: src.minCol },
          end: { row: src.maxRow, col: Math.max(src.maxCol, col) },
        });
      }
      return;
    }

    if (isDraggingSelect) {
      setSelection((prev) => ({ start: prev.start, end: { row, col } }));
    }
  };

  useEffect(() => {
    const clearPointAnchor = () => {
      formulaPointAnchorRef.current = null;
    };
    window.addEventListener('mouseup', clearPointAnchor);
    return () => window.removeEventListener('mouseup', clearPointAnchor);
  }, []);

  // Name box jump handler
  const handleNameBoxKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const parsed = parseRangeString(nameBoxText);
      if (parsed) {
        const clampedStart = {
          row: Math.min(activeSheet.rowCount - 1, parsed.start.row),
          col: Math.min(activeSheet.colCount - 1, parsed.start.col),
        };
        const clampedEnd = {
          row: Math.min(activeSheet.rowCount - 1, parsed.end.row),
          col: Math.min(activeSheet.colCount - 1, parsed.end.col),
        };
        setActiveCell(clampedStart);
        setSelection({ start: clampedStart, end: clampedEnd });
        gridContainerRef.current?.focus();
      } else {
        setNameBoxText(formatSelectionLabel(selection));
      }
    }
  };

  // Find & Replace handler
  const handleReplaceAll = () => {
    if (!findQuery) return;
    let count = 0;
    const needle = findQuery.toLowerCase();
    mutateActiveSheet((sheet) => {
      for (const id of Object.keys(sheet.cells)) {
        const raw = sheet.cells[id].raw;
        if (raw.toLowerCase().includes(needle)) {
          const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          sheet.cells[id] = { ...sheet.cells[id], raw: raw.replace(regex, replaceText) };
          count++;
        }
      }
    });
    showToast(`Replaced ${count} matching ${count === 1 ? 'cell' : 'cells'}`);
  };

  // Sheet Tab Management
  const handleAddSheet = () => {
    const nextNum = sheets.length + 1;
    const newId = `sheet_${Date.now()}`;
    const newSheet = createBlankSheet(newId, `Sheet${nextNum}`);
    mutateWorkbook((prev) => [...prev, newSheet]);
    setActiveSheetId(newId);
    setActiveCell({ row: 0, col: 0 });
    setSelection({ start: { row: 0, col: 0 }, end: { row: 0, col: 0 } });
  };

  const handleDeleteSheet = (id: string) => {
    if (sheets.length <= 1) {
      showToast('A workbook must contain at least one sheet.', true);
      return;
    }
    mutateWorkbook((prev) => prev.filter((s) => s.id !== id));
    if (activeSheetId === id) {
      const fallback = sheets.find((s) => s.id !== id);
      if (fallback) setActiveSheetId(fallback.id);
    }
  };

  const commitTabRename = () => {
    if (!renamingTabId) return;
    const trimmed = renamingTabText.trim().slice(0, 32);
    if (trimmed) {
      mutateWorkbook((prev) =>
        prev.map((s) => (s.id === renamingTabId ? { ...s, name: trimmed } : s))
      );
    }
    setRenamingTabId(null);
  };

  // Toggle or Insert Chart on current selection
  const handleInsertChart = () => {
    if (activeSheet.chart) {
      mutateActiveSheet((sheet) => {
        sheet.chart = null;
      });
      return;
    }
    const rangeLabel = formatSelectionLabel(selection);
    const defaultRange = rangeLabel.includes(':') ? rangeLabel : 'A3:E6';
    mutateActiveSheet((sheet) => {
      sheet.chart = {
        id: `chart_${Date.now()}`,
        title: `${sheet.name} Chart`,
        type: 'bar',
        range: defaultRange,
      };
    });
  };

  const normSel = normalizeRange(selection);
  const standaloneUrl = getStandaloneBrowserUrl();
  const showOpenInBrowserHint = embeddedFrame || authPopupError;

  return (
    <div className="app-shell">
      {/* Top Application Header */}
      <header className="top-header">
        <div className="brand-cluster">
          <div className="brand-mark" aria-hidden="true">
            <Table2 size={18} />
          </div>
          <div className="brand-title-wrap">
            <h1 className="sr-brand-h1">SheetCraft</h1>
            <span className="title-divider">/</span>
            <input
              id="workbook-title-input"
              className="workbook-title-input"
              value={workbookTitle}
              maxLength={120}
              onChange={(e) => {
                setWorkbookTitle(e.target.value);
                setIsDirty(true);
              }}
              aria-label="Workbook Title"
            />
            <span className={`saved-pill ${isDirty ? 'dirty' : ''}`}>
              {isSaving ? 'Saving…' : isDirty ? 'Unsaved' : activeWorkbookId ? 'Saved' : 'Draft'}
            </span>
          </div>
        </div>

        <div className="header-actions">
          <input
            ref={fileInputRef}
            id="csv-file-upload-input"
            type="file"
            accept=".csv,.tsv,.txt"
            style={{ display: 'none' }}
            onChange={handleImportCsvFile}
          />

          <button
            id="new-workbook-btn"
            type="button"
            className="btn"
            onClick={handleNewWorkbook}
            title="Create a new blank document"
          >
            <FilePlus2 size={14} />
            <span>New</span>
          </button>

          <button
            id="save-workbook-btn"
            type="button"
            className="btn btn-primary"
            disabled={isSaving}
            onClick={handleSaveWorkbook}
            title="Save current document"
          >
            <Save size={14} />
            <span>{isSaving ? 'Saving…' : 'Save'}</span>
          </button>

          <button
            id="load-workbook-btn"
            type="button"
            className="btn"
            onClick={() => setShowWorkbooksDrawer(true)}
            title="Load a saved document, local file, or starter template"
          >
            <FolderOpen size={14} />
            <span>Load</span>
          </button>

          <button
            id="import-csv-btn"
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
            title="Import CSV or TSV file into a new sheet"
            aria-label="Import CSV"
          >
            <Upload size={14} />
            <span className="btn-label-desktop">Import CSV</span>
          </button>

          <button
            id="export-csv-btn"
            type="button"
            className="btn"
            onClick={handleExportCsv}
            title="Download active sheet as CSV"
            aria-label="Export CSV"
          >
            <Download size={14} />
            <span className="btn-label-desktop">Export CSV</span>
          </button>

          {showOpenInBrowserHint && !user && (
            <a
              id="header-open-browser-signin-link"
              href={standaloneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="open-browser-link"
            >
              <ExternalLink size={13} />
              <span>Open in Browser</span>
            </a>
          )}

          {user ? (
            <div className="user-chip" title={user.email || 'Signed in'}>
              <span className="user-avatar-fallback">
                {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
              <span className="btn-label-mobile-short">
                {user.displayName?.split(' ')[0] || user.email?.split('@')[0]}
              </span>
            </div>
          ) : (
            <button id="header-signin-btn" type="button" className="btn btn-subtle" onClick={handleSignInClick}>
              <LogIn size={14} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Formatting & Data Ribbon Toolbar */}
      <nav className="ribbon-bar" aria-label="Spreadsheet Formatting Toolbar">
        {/* History & Clipboard */}
        <div className="ribbon-group">
          <button
            id="toolbar-undo-btn"
            type="button"
            className="icon-btn"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} />
          </button>
          <button
            id="toolbar-redo-btn"
            type="button"
            className="icon-btn"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={15} />
          </button>
          <button
            id="toolbar-copy-btn"
            type="button"
            className="icon-btn"
            onClick={() => handleCopy(false)}
            title="Copy (Ctrl+C)"
          >
            <Copy size={14} />
          </button>
          <button
            id="toolbar-cut-btn"
            type="button"
            className="icon-btn"
            onClick={() => handleCopy(true)}
            title="Cut (Ctrl+X)"
          >
            <Scissors size={14} />
          </button>
          <button
            id="toolbar-paste-btn"
            type="button"
            className="icon-btn"
            disabled={!clipboard}
            onClick={handlePasteInternal}
            title="Paste (Ctrl+V)"
          >
            <ClipboardPaste size={14} />
          </button>
          <button
            id="toolbar-format-painter-btn"
            type="button"
            className={`icon-btn ${copiedStyle ? 'active' : ''}`}
            onClick={() => {
              if (copiedStyle) {
                setCopiedStyle(null);
              } else {
                setCopiedStyle({ ...activeCellStyle });
                showToast('Format Painter active — click any cell or drag a range');
              }
            }}
            title="Format Painter"
          >
            <Paintbrush size={14} />
          </button>
        </div>

        {/* Font & Typography */}
        <div className="ribbon-group">
          <select
            id="toolbar-font-family"
            className="toolbar-select"
            style={{ width: 112 }}
            value={activeCellStyle.fontFamily || FONT_FAMILIES[0].value}
            onChange={(e) => applyStyleToSelection((s) => ({ ...s, fontFamily: e.target.value }))}
            aria-label="Font Family"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            id="toolbar-font-size"
            className="toolbar-select"
            style={{ width: 54 }}
            value={activeCellStyle.fontSize || 13}
            onChange={(e) => applyStyleToSelection((s) => ({ ...s, fontSize: Number(e.target.value) }))}
            aria-label="Font Size"
          >
            {FONT_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>

          <button
            id="toolbar-bold-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.bold ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, bold: !activeCellStyle.bold }))}
            title="Bold (Ctrl+B)"
          >
            <Bold size={15} />
          </button>
          <button
            id="toolbar-italic-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.italic ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, italic: !activeCellStyle.italic }))}
            title="Italic (Ctrl+I)"
          >
            <Italic size={15} />
          </button>
          <button
            id="toolbar-underline-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.underline ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, underline: !activeCellStyle.underline }))}
            title="Underline (Ctrl+U)"
          >
            <Underline size={15} />
          </button>
          <button
            id="toolbar-strike-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.strikethrough ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, strikethrough: !activeCellStyle.strikethrough }))}
            title="Strikethrough"
          >
            <Strikethrough size={15} />
          </button>

          {/* Text Color */}
          <button
            id="toolbar-text-color-btn"
            type="button"
            className="icon-btn"
            style={{ flexDirection: 'column', gap: 1, padding: '2px 6px' }}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              setOpenColorMenu({ kind: 'text', x: rect.left, y: rect.bottom + 4 });
            }}
            title="Text Color"
          >
            <Type size={13} />
            <span
              className="color-swatch-bar"
              style={{ background: activeCellStyle.color || '#0f172a' }}
            />
          </button>

          {/* Fill Color */}
          <button
            id="toolbar-fill-color-btn"
            type="button"
            className="icon-btn"
            style={{ flexDirection: 'column', gap: 1, padding: '2px 6px' }}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              setOpenColorMenu({ kind: 'fill', x: rect.left, y: rect.bottom + 4 });
            }}
            title="Fill Color"
          >
            <PaintBucket size={13} />
            <span
              className="color-swatch-bar"
              style={{
                background: activeCellStyle.bg || '#ffffff',
                border: '1px solid #cbd5e1',
              }}
            />
          </button>
        </div>

        {/* Alignment, Wrap & Borders */}
        <div className="ribbon-group">
          {(['left', 'center', 'right'] as HorizontalAlign[]).map((alignVal) => (
            <button
              key={alignVal}
              id={`toolbar-align-${alignVal}-btn`}
              type="button"
              className={`icon-btn ${activeCellStyle.align === alignVal ? 'active' : ''}`}
              onClick={() => applyStyleToSelection((s) => ({ ...s, align: alignVal }))}
              title={`Align ${alignVal}`}
            >
              {alignVal === 'left' && <AlignLeft size={15} />}
              {alignVal === 'center' && <AlignCenter size={15} />}
              {alignVal === 'right' && <AlignRight size={15} />}
            </button>
          ))}

          <button
            id="toolbar-wrap-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.wrap ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, wrap: !activeCellStyle.wrap }))}
            title="Wrap Text"
          >
            <WrapText size={15} />
          </button>

          <select
            id="toolbar-border-select"
            className="toolbar-select"
            style={{ width: 96 }}
            value={activeCellStyle.border || 'none'}
            onChange={(e) =>
              applyStyleToSelection((s) => ({ ...s, border: e.target.value as BorderPreset }))
            }
            aria-label="Cell Borders"
          >
            <option value="none">No Border</option>
            <option value="all">All Borders</option>
            <option value="outer">Box Border</option>
            <option value="bottomThick">Bottom Thick</option>
          </select>
        </div>

        {/* Number Formatting */}
        <div className="ribbon-group">
          <select
            id="toolbar-number-format"
            className="toolbar-select"
            style={{ width: 112 }}
            value={activeCellStyle.numFmt || 'auto'}
            onChange={(e) =>
              applyStyleToSelection((s) => ({ ...s, numFmt: e.target.value as NumberFormatType }))
            }
            aria-label="Number Format"
          >
            <option value="auto">Automatic</option>
            <option value="currency">Currency ($)</option>
            <option value="accounting">Accounting</option>
            <option value="percent">Percent (%)</option>
            <option value="integer">Integer (1,235)</option>
            <option value="decimal">Decimal (1,234.56)</option>
            <option value="scientific">Scientific</option>
            <option value="date">Date</option>
          </select>

          <button
            id="toolbar-fmt-currency-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.numFmt === 'currency' ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, numFmt: 'currency' }))}
            title="Format as Currency ($)"
          >
            $
          </button>
          <button
            id="toolbar-fmt-percent-btn"
            type="button"
            className={`icon-btn ${activeCellStyle.numFmt === 'percent' ? 'active' : ''}`}
            onClick={() => applyStyleToSelection((s) => ({ ...s, numFmt: 'percent' }))}
            title="Format as Percentage (%)"
          >
            %
          </button>
          <button
            id="toolbar-dec-less-btn"
            type="button"
            className="icon-btn"
            onClick={() =>
              applyStyleToSelection((s) => ({
                ...s,
                decimals: Math.max(0, (s.decimals ?? 2) - 1),
              }))
            }
            title="Decrease Decimal Places"
          >
            .0
          </button>
          <button
            id="toolbar-dec-more-btn"
            type="button"
            className="icon-btn"
            onClick={() =>
              applyStyleToSelection((s) => ({
                ...s,
                decimals: Math.min(6, (s.decimals ?? 1) + 1),
              }))
            }
            title="Increase Decimal Places"
          >
            .00
          </button>
          <button
            id="toolbar-clear-fmt-btn"
            type="button"
            className="icon-btn"
            onClick={clearSelectionFormatting}
            title="Clear Formatting"
          >
            <Eraser size={14} />
          </button>
        </div>

        {/* Data, AutoSum, Fill, Conditional Formatting & Charts */}
        <div className="ribbon-group">
          <button
            id="toolbar-autosum-btn"
            type="button"
            className="icon-btn"
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              setOpenAutoSumMenu({ x: rect.left, y: rect.bottom + 4 });
            }}
            title="AutoSum & Quick Aggregates"
          >
            <Sigma size={15} />
            <span>AutoSum</span>
          </button>

          <button
            id="toolbar-fill-btn"
            type="button"
            className="icon-btn"
            onClick={handleFillSelection}
            title="Fill & increment numbers across selected cells"
          >
            <ListOrdered size={15} />
            <span>Fill</span>
          </button>

          <button
            id="toolbar-sort-asc-btn"
            type="button"
            className="icon-btn"
            onClick={() => handleSortSelection('asc')}
            title="Sort A → Z by Active Column"
          >
            <ArrowDownAZ size={15} />
          </button>
          <button
            id="toolbar-sort-desc-btn"
            type="button"
            className="icon-btn"
            onClick={() => handleSortSelection('desc')}
            title="Sort Z → A by Active Column"
          >
            <ArrowUpZA size={15} />
          </button>

          <button
            id="toolbar-conditional-btn"
            type="button"
            className="icon-btn"
            onClick={() => setShowConditionalModal(true)}
            title="Conditional Formatting Rules"
          >
            <Sparkles size={14} />
            <span>Rules</span>
          </button>

          <button
            id="toolbar-insert-chart-btn"
            type="button"
            className={`icon-btn ${activeSheet.chart ? 'active' : ''}`}
            onClick={handleInsertChart}
            title="Insert Chart from Selection"
          >
            <BarChart3 size={14} />
            <span>Chart</span>
          </button>

          <button
            id="toolbar-find-btn"
            type="button"
            className={`icon-btn ${showFindBar ? 'active' : ''}`}
            onClick={() => setShowFindBar((v) => !v)}
            title="Find & Replace (Ctrl+F)"
          >
            <Search size={14} />
          </button>

          <button
            id="toolbar-gridlines-btn"
            type="button"
            className={`icon-btn ${activeSheet.showGridlines !== false ? 'active' : ''}`}
            onClick={() =>
              mutateActiveSheet((s) => {
                s.showGridlines = s.showGridlines === false;
              })
            }
            title="Toggle Gridlines"
          >
            <Grid3X3 size={14} />
          </button>

          <button
            id="toolbar-cell-actions-btn"
            type="button"
            className={`icon-btn ${contextMenu ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              setContextMenu((prev) =>
                prev
                  ? null
                  : {
                      x: rect.left,
                      y: rect.bottom + 4,
                      row: activeCell.row,
                      col: activeCell.col,
                    }
              );
            }}
            title="Row, Column & Cell Actions"
            aria-label="Cell Actions Menu"
          >
            <MoreHorizontal size={15} />
          </button>
        </div>
      </nav>

      {/* Optional Find & Replace Strip */}
      {showFindBar && (
        <div className="find-strip">
          <div className="find-strip-controls">
            <strong style={{ whiteSpace: 'nowrap' }}>Find &amp; Replace:</strong>
            <input
              id="find-query-input"
              className="find-input"
              placeholder="Find text or value..."
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
            />
            <input
              id="replace-text-input"
              className="find-input"
              placeholder="Replace with..."
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
            />
            <button id="replace-all-btn" type="button" className="btn btn-subtle" style={{ height: 28 }} onClick={handleReplaceAll}>
              Replace All
            </button>
          </div>
          <button
            id="close-find-btn"
            type="button"
            className="icon-btn"
            onClick={() => setShowFindBar(false)}
            title="Close Find & Replace"
            aria-label="Close Find and Replace"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Formula Bar Row */}
      <div className="formula-bar">
        <input
          id="name-box-input"
          className="name-box"
          value={nameBoxText}
          onChange={(e) => setNameBoxText(e.target.value.toUpperCase())}
          onKeyDown={handleNameBoxKeyDown}
          title="Active Cell or Range (Type e.g. B4 or A3:E7 and press Enter)"
          aria-label="Name Box"
        />

        <button
          id="open-fx-catalog-btn"
          type="button"
          className="fx-badge-btn"
          onClick={() => setShowFxModal(true)}
          title="Browse & Insert Functions (fx)"
        >
          fx
        </button>

        {isEditing && (
          <div style={{ display: 'flex', gap: 2 }}>
            <button
              id="formula-cancel-btn"
              type="button"
              className="icon-btn"
              onClick={cancelEdit}
              title="Cancel (Esc)"
              style={{ color: 'var(--danger)' }}
            >
              <X size={14} />
            </button>
            <button
              id="formula-commit-btn"
              type="button"
              className="icon-btn"
              onClick={() => commitEdit()}
              title="Confirm (Enter)"
              style={{ color: 'var(--accent)' }}
            >
              <Check size={14} />
            </button>
          </div>
        )}

        <div className="formula-input-container">
          <input
            ref={formulaInputRef}
            id="formula-bar-input"
            className="formula-input"
            value={draftValue}
            placeholder="Enter a value or formula (e.g. =SUM(B4:E4), =IF(F14>0, &quot;Healthy&quot;, &quot;Watch&quot;))"
            onFocus={() => {
              if (!isEditing) {
                startCellEdit(undefined, 'bar');
              } else {
                setEditingSource('bar');
              }
            }}
            onChange={(e) => {
              if (!isEditing) setIsEditing(true);
              setDraftValue(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitEdit({ dRow: 1, dCol: 0 });
              } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
              } else if (e.key === 'Tab' && autocompleteMatches.length > 0) {
                e.preventDefault();
                const fn = autocompleteMatches[0].name;
                setDraftValue((v) => v.replace(/([A-Za-z]{1,12})$/, `${fn}(`));
              }
            }}
            aria-label="Formula Bar"
          />

          {/* Live Formula Autocomplete */}
          {autocompleteMatches.length > 0 && (
            <div className="formula-autocomplete" role="listbox" aria-label="Formula Suggestions">
              {autocompleteMatches.map((fn, idx) => (
                <button
                  key={fn.name}
                  type="button"
                  className={`autocomplete-item ${idx === 0 ? 'active' : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setDraftValue((v) => v.replace(/([A-Za-z]{1,12})$/, `${fn.name}(`));
                  }}
                >
                  <span className="ac-fn-syntax">{fn.syntax}</span>
                  <span className="ac-fn-desc">{fn.description}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Spreadsheet Grid Stage */}
      <main className="workspace-stage">
        <div
          ref={gridContainerRef}
          className="grid-scroll-container"
          tabIndex={-1}
          style={{
            zoom: zoomPercent / 100,
            cursor: copiedStyle ? 'copy' : canInsertFormulaRef ? 'crosshair' : undefined,
          }}
        >
          <table className="sheet-table" role="grid" aria-label={activeSheet.name}>
            <thead>
              <tr>
                <th
                  className="corner-select-all"
                  onClick={() =>
                    setSelection({
                      start: { row: 0, col: 0 },
                      end: { row: activeSheet.rowCount - 1, col: activeSheet.colCount - 1 },
                    })
                  }
                  title="Select All Cells"
                />
                {Array.from({ length: activeSheet.colCount }, (_, colIdx) => {
                  const width = activeSheet.colWidths[colIdx] ?? 110;
                  const isHighlighted = colIdx >= normSel.minCol && colIdx <= normSel.maxCol;
                  return (
                    <th
                      key={colIdx}
                      className={`col-header ${isHighlighted ? 'highlighted' : ''}`}
                      style={{ width, minWidth: width, maxWidth: width }}
                      onClick={(e) => {
                        if (isEditing) commitEdit();
                        if (e.shiftKey) {
                          setSelection((prev) => ({
                            start: { row: 0, col: prev.start.col },
                            end: { row: activeSheet.rowCount - 1, col: colIdx },
                          }));
                        } else {
                          setActiveCell({ row: 0, col: colIdx });
                          setSelection({
                            start: { row: 0, col: colIdx },
                            end: { row: activeSheet.rowCount - 1, col: colIdx },
                          });
                        }
                      }}
                    >
                      {colIndexToLabel(colIdx)}
                      <span
                        className="col-resize-handle"
                        onMouseDown={(e) => startColumnResize(e, colIdx)}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {Array.from({ length: activeSheet.rowCount }, (_, rowIdx) => {
                const height = activeSheet.rowHeights[rowIdx] ?? 27;
                const isRowHighlighted = rowIdx >= normSel.minRow && rowIdx <= normSel.maxRow;
                return (
                  <tr key={rowIdx} style={{ height }}>
                    <th
                      className={`row-header ${isRowHighlighted ? 'highlighted' : ''}`}
                      style={{ height }}
                      onClick={(e) => {
                        if (isEditing) commitEdit();
                        if (e.shiftKey) {
                          setSelection((prev) => ({
                            start: { row: prev.start.row, col: 0 },
                            end: { row: rowIdx, col: activeSheet.colCount - 1 },
                          }));
                        } else {
                          setActiveCell({ row: rowIdx, col: 0 });
                          setSelection({
                            start: { row: rowIdx, col: 0 },
                            end: { row: rowIdx, col: activeSheet.colCount - 1 },
                          });
                        }
                      }}
                    >
                      {rowIdx + 1}
                      <span
                        className="row-resize-handle"
                        onMouseDown={(e) => startRowResize(e, rowIdx)}
                      />
                    </th>

                    {Array.from({ length: activeSheet.colCount }, (_, colIdx) => {
                      const cellId = coordToId(rowIdx, colIdx);
                      const cell = activeSheet.cells[cellId];
                      const comp = computedSheet[cellId];
                      const style = cell?.style;
                      const condStyle = conditionalCellStyles.get(cellId);

                      const isActive = activeCell.row === rowIdx && activeCell.col === colIdx;
                      const inSel =
                        rowIdx >= normSel.minRow &&
                        rowIdx <= normSel.maxRow &&
                        colIdx >= normSel.minCol &&
                        colIdx <= normSel.maxCol;
                      const isFillCorner =
                        !isEditing && rowIdx === normSel.maxRow && colIdx === normSel.maxCol;

                      const refOutlineColor = formulaRefColors.get(cellId);
                      const isSearchHit =
                        Boolean(findQuery) &&
                        Boolean(comp?.display.toLowerCase().includes(findQuery.toLowerCase()));

                      const textAlign: HorizontalAlign =
                        style?.align || (comp?.isNumeric ? 'right' : 'left');

                      const textDecorations: string[] = [];
                      if (style?.underline) textDecorations.push('underline');
                      if (style?.strikethrough) textDecorations.push('line-through');

                      const inlineCss: React.CSSProperties = {
                        width: activeSheet.colWidths[colIdx] ?? 110,
                        height,
                        fontWeight: style?.bold ? 700 : 400,
                        fontStyle: style?.italic ? 'italic' : 'normal',
                        textDecoration: textDecorations.join(' ') || undefined,
                        fontFamily: style?.fontFamily || undefined,
                        fontSize: style?.fontSize ? `${style.fontSize}px` : undefined,
                        color: condStyle?.color || style?.color || undefined,
                        backgroundColor: condStyle?.bg || style?.bg || undefined,
                        textAlign,
                        ...getBorderCss(style?.border),
                        ...(refOutlineColor
                          ? {
                              boxShadow: `inset 0 0 0 2px ${refOutlineColor}`,
                              backgroundColor: `${refOutlineColor}14`,
                            }
                          : {}),
                      };

                      return (
                        <td
                          key={colIdx}
                          className={[
                            'grid-cell',
                            activeSheet.showGridlines === false ? 'no-gridlines' : '',
                            style?.wrap ? 'wrap-text' : '',
                            inSel && !isActive ? 'in-selection' : '',
                            isActive ? 'active-cell' : '',
                            comp?.isError ? 'error-cell' : '',
                            isSearchHit ? 'search-hit' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          style={inlineCss}
                          onMouseDown={(e) => handleCellMouseDown(e, rowIdx, colIdx)}
                          onMouseEnter={() => handleCellMouseEnter(rowIdx, colIdx)}
                          onDoubleClick={() => startCellEdit(undefined, 'cell')}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (isEditing) {
                              commitEdit();
                            }
                            if (!inSel) {
                              const coord = { row: rowIdx, col: colIdx };
                              setActiveCell(coord);
                              setSelection({ start: coord, end: coord });
                            }
                            setContextMenu({ x: e.clientX, y: e.clientY, row: rowIdx, col: colIdx });
                          }}
                        >
                          {isActive && isEditing && editingSource === 'cell' ? (
                            <input
                              ref={cellInputRef}
                              id="active-cell-inline-input"
                              className="cell-inline-editor"
                              value={draftValue}
                              onChange={(e) => setDraftValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitEdit({ dRow: e.shiftKey ? -1 : 1, dCol: 0 });
                                } else if (e.key === 'Tab') {
                                  e.preventDefault();
                                  if (autocompleteMatches.length > 0) {
                                    const fn = autocompleteMatches[0].name;
                                    setDraftValue((v) => v.replace(/([A-Za-z]{1,12})$/, `${fn}(`));
                                  } else {
                                    commitEdit({ dRow: 0, dCol: e.shiftKey ? -1 : 1 });
                                  }
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  cancelEdit();
                                }
                              }}
                            />
                          ) : (
                            <span>{isActive && isEditing ? draftValue : comp?.display ?? ''}</span>
                          )}

                          {isFillCorner && (
                            <span
                              id="selection-fill-handle"
                              className="fill-handle-dot"
                              title="Drag to auto-fill series or relative formulas"
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                fillSourceRef.current = selection;
                                setIsDraggingFill(true);
                              }}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ padding: '12px 16px' }}>
            <button
              id="add-more-rows-btn"
              type="button"
              className="btn"
              onClick={() =>
                mutateActiveSheet((s) => {
                  s.rowCount = Math.min(500, s.rowCount + 50);
                })
              }
            >
              <Plus size={13} />
              Add 50 More Rows ({activeSheet.rowCount} current)
            </button>
          </div>
        </div>

        {/* Floating Live SVG Chart Panel */}
        {activeSheet.chart && (
          <QuickChart
            chart={activeSheet.chart}
            sheet={activeSheet}
            computedSheet={computedSheet}
            onUpdate={(nextChart) =>
              mutateActiveSheet((s) => {
                s.chart = nextChart;
              })
            }
            onClose={() =>
              mutateActiveSheet((s) => {
                s.chart = null;
              })
            }
          />
        )}
      </main>

      {/* Bottom Sheet Tabs & Live Aggregate Status Footer */}
      <footer className="bottom-footer">
        <div className="sheet-tabs-bar" role="tablist" aria-label="Worksheet Tabs">
          <button
            id="add-sheet-tab-btn"
            type="button"
            className="icon-btn"
            onClick={handleAddSheet}
            title="Add New Worksheet"
          >
            <Plus size={15} />
          </button>

          {sheets.map((s) => {
            const isActiveTab = s.id === activeSheet.id;
            return (
              <div
                key={s.id}
                role="tab"
                aria-selected={isActiveTab}
                className={`sheet-tab ${isActiveTab ? 'active' : ''}`}
                onClick={() => {
                  if (isEditing) commitEdit();
                  setActiveSheetId(s.id);
                }}
                onDoubleClick={() => {
                  setRenamingTabId(s.id);
                  setRenamingTabText(s.name);
                }}
              >
                {renamingTabId === s.id ? (
                  <input
                    className="tab-rename-input"
                    value={renamingTabText}
                    onChange={(e) => setRenamingTabText(e.target.value)}
                    onBlur={commitTabRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTabRename();
                      if (e.key === 'Escape') setRenamingTabId(null);
                    }}
                    autoFocus
                  />
                ) : (
                  <span>{s.name}</span>
                )}

                {sheets.length > 1 && (
                  <button
                    type="button"
                    className="tab-close-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSheet(s.id);
                    }}
                    title={`Delete ${s.name}`}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Excel Live Selection Summary & Zoom */}
        <div className="status-metrics">
          {selectionStats.count > 0 && (
            <>
              <span className="metric-item">
                Count:<strong>{selectionStats.count}</strong>
              </span>
              {selectionStats.numericCount > 0 && (
                <>
                  <span className="metric-item hide-mobile">
                    Avg:
                    <strong>
                      {selectionStats.average?.toLocaleString('en-US', {
                        maximumFractionDigits: 2,
                      })}
                    </strong>
                  </span>
                  <span className="metric-item hide-mobile">
                    Min:
                    <strong>
                      {selectionStats.min?.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                  <span className="metric-item hide-mobile">
                    Max:
                    <strong>
                      {selectionStats.max?.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                  <span className="metric-item">
                    Sum:
                    <strong>
                      {selectionStats.sum.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                </>
              )}
            </>
          )}

          <select
            id="zoom-level-select"
            className="toolbar-select"
            style={{ height: 24, fontSize: 11, padding: '0 4px' }}
            value={zoomPercent}
            onChange={(e) => setZoomPercent(Number(e.target.value))}
            aria-label="Grid Zoom"
          >
            <option value={85}>85%</option>
            <option value={100}>100%</option>
            <option value={115}>115%</option>
            <option value={125}>125%</option>
          </select>
        </div>
      </footer>

      {/* Color Swatch Popover */}
      {openColorMenu && (
        <div
          ref={colorMenuRef}
          className="popover-menu"
          style={{ left: openColorMenu.x, top: openColorMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)' }}>
              {openColorMenu.kind === 'text' ? 'Text Color' : 'Cell Fill Color'}
            </span>
            <button
              type="button"
              className="icon-btn"
              style={{ minWidth: 22, height: 22, padding: 0 }}
              onClick={() => setOpenColorMenu(null)}
              aria-label="Close color menu"
            >
              <X size={13} />
            </button>
          </div>
          <div className="swatch-grid">
            {(openColorMenu.kind === 'text' ? TEXT_COLOR_SWATCHES : FILL_COLOR_SWATCHES).map((hex) => (
              <button
                key={hex}
                type="button"
                className="swatch-cell"
                style={{ background: hex }}
                onClick={() => {
                  if (openColorMenu.kind === 'text') {
                    applyStyleToSelection((s) => ({ ...s, color: hex }));
                  } else {
                    applyStyleToSelection((s) => ({ ...s, bg: hex === '#ffffff' ? undefined : hex }));
                  }
                  setOpenColorMenu(null);
                }}
                title={hex}
              />
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-secondary)' }}>
            Custom hex:
            <input
              type="color"
              defaultValue={
                openColorMenu.kind === 'text'
                  ? activeCellStyle.color || '#0f172a'
                  : activeCellStyle.bg || '#ffffff'
              }
              onChange={(e) => {
                const val = e.target.value;
                if (openColorMenu.kind === 'text') {
                  applyStyleToSelection((s) => ({ ...s, color: val }));
                } else {
                  applyStyleToSelection((s) => ({ ...s, bg: val }));
                }
              }}
              style={{ width: 32, height: 22, padding: 0, border: 'none', cursor: 'pointer' }}
            />
          </label>
        </div>
      )}

      {/* AutoSum Quick Menu */}
      {openAutoSumMenu && (
        <div
          ref={autoSumMenuRef}
          className="context-menu"
          style={{ left: openAutoSumMenu.x, top: openAutoSumMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {(['SUM', 'AVERAGE', 'COUNT', 'MAX', 'MIN'] as const).map((fn) => (
            <button
              key={fn}
              type="button"
              className="context-item"
              onClick={() => handleAutoSum(fn)}
            >
              <span>{fn}</span>
              <code style={{ fontSize: 11, color: 'var(--text-muted)' }}>={fn}(…)</code>
            </button>
          ))}
        </div>
      )}

      {/* Right-Click Cell Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          id="cell-context-menu"
          className="context-menu"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
          onClick={(e) => e.stopPropagation()}
          role="menu"
          aria-label="Cell Context Menu"
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '3px 8px 5px',
              borderBottom: '1px solid var(--border-subtle)',
              marginBottom: 3,
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {normSel.minRow !== normSel.maxRow || normSel.minCol !== normSel.maxCol
                ? `Range ${formatSelectionLabel(selection)}`
                : `Cell ${coordToId(contextMenu.row, contextMenu.col)}`}
            </span>
            <button
              id="context-menu-close-btn"
              type="button"
              className="icon-btn"
              style={{ minWidth: 22, height: 22, padding: 0 }}
              onClick={() => setContextMenu(null)}
              aria-label="Close context menu"
            >
              <X size={13} />
            </button>
          </div>
          <button
            id="context-menu-fill-btn"
            type="button"
            className="context-item"
            onClick={() => {
              handleFillSelection();
              setContextMenu(null);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600, color: 'var(--accent-strong)' }}>
              <ListOrdered size={14} />
              Fill
            </span>
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>1, 2, 3…</span>
          </button>
          <div className="context-divider" />
          <button type="button" className="context-item" onClick={() => { handleCopy(true); setContextMenu(null); }}>
            <span>Cut</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+X</span>
          </button>
          <button type="button" className="context-item" onClick={() => { handleCopy(false); setContextMenu(null); }}>
            <span>Copy</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+C</span>
          </button>
          <button
            type="button"
            className="context-item"
            disabled={!clipboard}
            onClick={() => { handlePasteInternal(); setContextMenu(null); }}
          >
            <span>Paste</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+V</span>
          </button>
          <div className="context-divider" />
          <button type="button" className="context-item" onClick={() => { insertRowAt(contextMenu.row); setContextMenu(null); }}>
            Insert Row Above
          </button>
          <button type="button" className="context-item" onClick={() => { insertRowAt(contextMenu.row + 1); setContextMenu(null); }}>
            Insert Row Below
          </button>
          <button type="button" className="context-item" onClick={() => { deleteRowAt(contextMenu.row); setContextMenu(null); }}>
            Delete Row {contextMenu.row + 1}
          </button>
          <div className="context-divider" />
          <button type="button" className="context-item" onClick={() => { insertColAt(contextMenu.col); setContextMenu(null); }}>
            Insert Column Left
          </button>
          <button type="button" className="context-item" onClick={() => { deleteColAt(contextMenu.col); setContextMenu(null); }}>
            Delete Column {colIndexToLabel(contextMenu.col)}
          </button>
          <div className="context-divider" />
          <button type="button" className="context-item" onClick={() => { clearSelectionContents(); setContextMenu(null); }}>
            Clear Contents
          </button>
          <button type="button" className="context-item" onClick={() => { clearSelectionFormatting(); setContextMenu(null); }}>
            Clear Formatting
          </button>
        </div>
      )}

      {/* Insert Function (fx) Modal */}
      {showFxModal && (
        <FunctionModal
          onInsert={(fnName) => {
            setShowFxModal(false);
            startCellEdit(`=${fnName}()`, 'bar');
            window.requestAnimationFrame(() => {
              const input = formulaInputRef.current;
              if (input) {
                const pos = fnName.length + 2;
                input.focus();
                input.setSelectionRange(pos, pos);
              }
            });
          }}
          onClose={() => setShowFxModal(false)}
        />
      )}

      {/* Conditional Formatting Rules Modal */}
      {showConditionalModal && (
        <ConditionalModal
          currentRangeLabel={formatSelectionLabel(selection)}
          rules={activeSheet.conditionalRules || []}
          onAddRule={(rule: ConditionalRule) => {
            mutateActiveSheet((s) => {
              s.conditionalRules = [...(s.conditionalRules || []), rule];
            });
          }}
          onDeleteRule={(ruleId) => {
            mutateActiveSheet((s) => {
              s.conditionalRules = (s.conditionalRules || []).filter((r) => r.id !== ruleId);
            });
          }}
          onClose={() => setShowConditionalModal(false)}
        />
      )}

      {/* Saved Workbooks & Starter Templates Drawer */}
      {showWorkbooksDrawer && (
        <WorkbooksDrawer
          user={user}
          activeWorkbookId={activeWorkbookId}
          savedWorkbooks={savedWorkbooks}
          showStandaloneSignInHint={showOpenInBrowserHint}
          onNewBlank={handleNewWorkbook}
          onOpenSaved={handleOpenSavedWorkbook}
          onDeleteSaved={handleDeleteSavedWorkbook}
          onLoadTemplate={handleLoadTemplate}
          onLoadLocalJsonFile={handleLoadLocalFile}
          onDownloadLocalJson={handleDownloadWorkbookJson}
          onSignIn={handleSignInClick}
          onSignOut={() => signOut(auth)}
          onClose={() => setShowWorkbooksDrawer(false)}
        />
      )}

      {/* Status Toast */}
      {toast && (
        <div className={`toast-banner ${toast.isError ? 'error' : ''}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
};
