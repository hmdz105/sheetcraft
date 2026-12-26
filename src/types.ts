export type NumberFormatType =
  | 'auto'
  | 'currency'
  | 'accounting'
  | 'percent'
  | 'integer'
  | 'decimal'
  | 'scientific'
  | 'date';

export type HorizontalAlign = 'left' | 'center' | 'right';

export type BorderPreset = 'none' | 'all' | 'outer' | 'bottomThick';

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
  bg?: string;
  fontFamily?: string;
  fontSize?: number;
  align?: HorizontalAlign;
  wrap?: boolean;
  numFmt?: NumberFormatType;
  decimals?: number;
  border?: BorderPreset;
}

export interface CellData {
  raw: string;
  style?: CellStyle;
}

export interface ConditionalRule {
  id: string;
  range: string;
  type: 'gt' | 'lt' | 'contains' | 'heatmap';
  value?: string;
  textColor: string;
  bgColor: string;
}

export interface ChartConfig {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'pie';
  range: string;
}

export interface Worksheet {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  cells: Record<string, CellData>;
  colWidths: Record<number, number>;
  rowHeights: Record<number, number>;
  conditionalRules?: ConditionalRule[];
  chart?: ChartConfig | null;
  showGridlines?: boolean;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface SelectionRange {
  start: CellCoord;
  end: CellCoord;
}

export interface ComputedCell {
  value: string | number | boolean;
  display: string;
  isError: boolean;
  isFormula: boolean;
  isNumeric: boolean;
}

export interface SavedWorkbookRecord {
  id: string;
  ownerId: string;
  title: string;
  activeSheetId: string;
  sheetsJson: string;
  sheetCount: number;
  cellCount: number;
  updatedAtMs: number;
}
