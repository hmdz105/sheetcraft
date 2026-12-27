import { CellCoord, CellData, CellStyle, ComputedCell, SelectionRange, Worksheet } from '../types';

export interface FormulaDoc {
  name: string;
  category: 'Math' | 'Stats' | 'Logical' | 'Text' | 'Financial' | 'Date';
  syntax: string;
  description: string;
  example: string;
}

export const FORMULA_CATALOG: FormulaDoc[] = [
  { name: 'SUM', category: 'Math', syntax: 'SUM(value1, [value2, ...])', description: 'Adds all numbers in a range of cells.', example: '=SUM(B2:B8)' },
  { name: 'AVERAGE', category: 'Stats', syntax: 'AVERAGE(value1, [value2, ...])', description: 'Returns the arithmetic mean of numeric values.', example: '=AVERAGE(C2:C10)' },
  { name: 'MEDIAN', category: 'Stats', syntax: 'MEDIAN(range)', description: 'Returns the median (middle value) of numeric cells.', example: '=MEDIAN(B2:B12)' },
  { name: 'MIN', category: 'Stats', syntax: 'MIN(range)', description: 'Returns the smallest number in a set of values.', example: '=MIN(D2:D9)' },
  { name: 'MAX', category: 'Stats', syntax: 'MAX(range)', description: 'Returns the largest number in a set of values.', example: '=MAX(D2:D9)' },
  { name: 'COUNT', category: 'Stats', syntax: 'COUNT(range)', description: 'Counts how many cells contain numbers.', example: '=COUNT(B2:E10)' },
  { name: 'COUNTA', category: 'Stats', syntax: 'COUNTA(range)', description: 'Counts all non-empty cells in a range.', example: '=COUNTA(A2:A20)' },
  { name: 'SUMIF', category: 'Math', syntax: 'SUMIF(range, criteria, [sum_range])', description: 'Adds cells specified by a given condition or criteria.', example: '=SUMIF(B2:B9, ">1000")' },
  { name: 'COUNTIF', category: 'Stats', syntax: 'COUNTIF(range, criteria)', description: 'Counts the number of cells within a range that meet criteria.', example: '=COUNTIF(C2:C12, "Active")' },
  { name: 'AVERAGEIF', category: 'Stats', syntax: 'AVERAGEIF(range, criteria, [avg_range])', description: 'Finds average for cells matching a given criterion.', example: '=AVERAGEIF(B2:B9, ">=50")' },
  { name: 'IF', category: 'Logical', syntax: 'IF(condition, value_if_true, [value_if_false])', description: 'Returns one value if condition is TRUE and another if FALSE.', example: '=IF(E2>0, "Profit", "Deficit")' },
  { name: 'IFS', category: 'Logical', syntax: 'IFS(cond1, val1, [cond2, val2, ...])', description: 'Evaluates multiple conditions and returns the first true match.', example: '=IFS(B2>=90, "A", B2>=80, "B", TRUE, "C")' },
  { name: 'IFERROR', category: 'Logical', syntax: 'IFERROR(value, value_if_error)', description: 'Returns fallback value if expression evaluates to an error.', example: '=IFERROR(B2/C2, 0)' },
  { name: 'AND', category: 'Logical', syntax: 'AND(logical1, [logical2, ...])', description: 'Returns TRUE if all arguments evaluate to TRUE.', example: '=AND(B2>0, C2<100)' },
  { name: 'OR', category: 'Logical', syntax: 'OR(logical1, [logical2, ...])', description: 'Returns TRUE if any argument evaluates to TRUE.', example: '=OR(B2="Yes", C2>50)' },
  { name: 'NOT', category: 'Logical', syntax: 'NOT(logical)', description: 'Reverses the boolean value of its argument.', example: '=NOT(B2=0)' },
  { name: 'ROUND', category: 'Math', syntax: 'ROUND(number, [decimals])', description: 'Rounds a number to a specified number of digits.', example: '=ROUND(B2*1.0825, 2)' },
  { name: 'ROUNDUP', category: 'Math', syntax: 'ROUNDUP(number, [decimals])', description: 'Rounds a number away from zero.', example: '=ROUNDUP(4.12, 1)' },
  { name: 'ROUNDDOWN', category: 'Math', syntax: 'ROUNDDOWN(number, [decimals])', description: 'Rounds a number toward zero.', example: '=ROUNDDOWN(4.98, 1)' },
  { name: 'ABS', category: 'Math', syntax: 'ABS(number)', description: 'Returns the absolute value of a number.', example: '=ABS(B2-C2)' },
  { name: 'SQRT', category: 'Math', syntax: 'SQRT(number)', description: 'Returns a positive square root.', example: '=SQRT(144)' },
  { name: 'POWER', category: 'Math', syntax: 'POWER(base, exponent)', description: 'Returns the result of a number raised to a power.', example: '=POWER(1.07, 5)' },
  { name: 'PRODUCT', category: 'Math', syntax: 'PRODUCT(value1, [value2, ...])', description: 'Multiplies all the numbers given as arguments.', example: '=PRODUCT(B2:D2)' },
  { name: 'MOD', category: 'Math', syntax: 'MOD(number, divisor)', description: 'Returns the remainder after number is divided by divisor.', example: '=MOD(17, 5)' },
  { name: 'CONCAT', category: 'Text', syntax: 'CONCAT(text1, [text2, ...])', description: 'Combines text from multiple strings or cells.', example: '=CONCAT(A2, " - ", B2)' },
  { name: 'UPPER', category: 'Text', syntax: 'UPPER(text)', description: 'Converts text to uppercase.', example: '=UPPER(A2)' },
  { name: 'LOWER', category: 'Text', syntax: 'LOWER(text)', description: 'Converts text to lowercase.', example: '=LOWER(A2)' },
  { name: 'TRIM', category: 'Text', syntax: 'TRIM(text)', description: 'Removes leading, trailing, and repeated spaces.', example: '=TRIM(A2)' },
  { name: 'LEN', category: 'Text', syntax: 'LEN(text)', description: 'Returns the number of characters in a text string.', example: '=LEN(A2)' },
  { name: 'LEFT', category: 'Text', syntax: 'LEFT(text, [num_chars])', description: 'Returns the leftmost characters from a text value.', example: '=LEFT(A2, 3)' },
  { name: 'RIGHT', category: 'Text', syntax: 'RIGHT(text, [num_chars])', description: 'Returns the rightmost characters from a text value.', example: '=RIGHT(A2, 4)' },
  { name: 'PMT', category: 'Financial', syntax: 'PMT(rate, nper, pv)', description: 'Calculates the periodic payment for a loan.', example: '=PMT(0.06/12, 360, 350000)' },
  { name: 'NPV', category: 'Financial', syntax: 'NPV(rate, value1, [value2, ...])', description: 'Calculates the net present value of an investment.', example: '=NPV(0.08, B2:E2)' },
  { name: 'TODAY', category: 'Date', syntax: 'TODAY()', description: 'Returns the current date in YYYY-MM-DD format.', example: '=TODAY()' },
];

export function colIndexToLabel(index: number): string {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function labelToColIndex(label: string): number {
  const upper = label.toUpperCase();
  let result = 0;
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    result = result * 26 + (code - 64);
  }
  return result - 1;
}

export function coordToId(row: number, col: number): string {
  return `${colIndexToLabel(col)}${row + 1}`;
}

export interface ParsedRef {
  row: number;
  col: number;
  absRow: boolean;
  absCol: boolean;
}

export function parseCellId(ref: string): ParsedRef | null {
  const match = /^\s*(\$?)([A-Za-z]+)(\$?)(\d+)\s*$/.exec(ref);
  if (!match) return null;
  const col = labelToColIndex(match[2]);
  const row = parseInt(match[4], 10) - 1;
  if (col < 0 || row < 0 || col > 100 || row > 10000) return null;
  return {
    row,
    col,
    absCol: match[1] === '$',
    absRow: match[3] === '$',
  };
}

export function normalizeRange(sel: SelectionRange): {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
} {
  return {
    minRow: Math.min(sel.start.row, sel.end.row),
    maxRow: Math.max(sel.start.row, sel.end.row),
    minCol: Math.min(sel.start.col, sel.end.col),
    maxCol: Math.max(sel.start.col, sel.end.col),
  };
}

export function formatSelectionLabel(sel: SelectionRange): string {
  const { minRow, maxRow, minCol, maxCol } = normalizeRange(sel);
  const startId = coordToId(minRow, minCol);
  if (minRow === maxRow && minCol === maxCol) return startId;
  return `${startId}:${coordToId(maxRow, maxCol)}`;
}

export function parseRangeString(rangeStr: string): SelectionRange | null {
  const trimmed = rangeStr.trim();
  const parts = trimmed.split(':');
  if (parts.length === 1) {
    const p = parseCellId(parts[0]);
    if (!p) return null;
    return { start: { row: p.row, col: p.col }, end: { row: p.row, col: p.col } };
  }
  if (parts.length === 2) {
    const p1 = parseCellId(parts[0]);
    const p2 = parseCellId(parts[1]);
    if (!p1 || !p2) return null;
    return {
      start: { row: p1.row, col: p1.col },
      end: { row: p2.row, col: p2.col },
    };
  }
  return null;
}

export function shiftFormulaReferences(formula: string, dRow: number, dCol: number): string {
  if (!formula.startsWith('=')) return formula;
  // Replace cell tokens outside double quotes
  let inQuotes = false;
  let result = '';
  let i = 0;
  const refRegex = /^(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?![A-Za-z0-9_(])/;

  while (i < formula.length) {
    const ch = formula[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      result += ch;
      i++;
      continue;
    }
    if (!inQuotes) {
      const prev = i > 0 ? formula[i - 1] : '';
      if (!/[A-Za-z0-9_$]/.test(prev)) {
        const slice = formula.slice(i);
        const m = refRegex.exec(slice);
        if (m) {
          const absCol = m[1] === '$';
          const colIdx = labelToColIndex(m[2]);
          const absRow = m[3] === '$';
          const rowIdx = parseInt(m[4], 10) - 1;
          const nextCol = absCol ? colIdx : colIdx + dCol;
          const nextRow = absRow ? rowIdx : rowIdx + dRow;
          if (nextCol < 0 || nextRow < 0) {
            result += '#REF!';
          } else {
            result += `${absCol ? '$' : ''}${colIndexToLabel(nextCol)}${absRow ? '$' : ''}${nextRow + 1}`;
          }
          i += m[0].length;
          continue;
        }
      }
    }
    result += ch;
    i++;
  }
  return result;
}

export interface HighlightedRef {
  color: string;
  cells: Set<string>;
}

const REF_HIGHLIGHT_COLORS = [
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#65a30d',
];

export function extractFormulaHighlights(formula: string): Map<string, string> {
  const cellColorMap = new Map<string, string>();
  if (!formula.startsWith('=')) return cellColorMap;

  // Strip string literals first
  const stripped = formula.replace(/"[^"]*"/g, '""');
  const rangeOrCellRegex =
    /(?:(?:'[^']+'|[A-Za-z0-9_]+)!)?(\$?[A-Za-z]{1,2}\$?\d+)(?::(\$?[A-Za-z]{1,2}\$?\d+))?(?![A-Za-z0-9_(])/g;

  let colorIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = rangeOrCellRegex.exec(stripped)) !== null) {
    if (match[0].includes('!')) continue; // Only highlight current-sheet refs
    const p1 = parseCellId(match[1]);
    const p2 = match[2] ? parseCellId(match[2]) : p1;
    if (!p1 || !p2) continue;
    const color = REF_HIGHLIGHT_COLORS[colorIdx % REF_HIGHLIGHT_COLORS.length];
    colorIdx++;
    const rMin = Math.min(p1.row, p2.row);
    const rMax = Math.max(p1.row, p2.row);
    const cMin = Math.min(p1.col, p2.col);
    const cMax = Math.max(p1.col, p2.col);
    if ((rMax - rMin + 1) * (cMax - cMin + 1) > 400) continue;
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const id = coordToId(r, c);
        if (!cellColorMap.has(id)) {
          cellColorMap.set(id, color);
        }
      }
    }
  }
  return cellColorMap;
}

// --- Recursive Descent Formula Parser & Evaluator ---

type EvalScalar = string | number | boolean;
type EvalValue = EvalScalar | EvalScalar[];

class FormulaError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

interface Token {
  type: 'num' | 'str' | 'bool' | 'id' | 'op' | 'lparen' | 'rparen' | 'comma' | 'colon' | 'sheetRef';
  value: string;
}

function tokenizeFormula(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"') {
      let str = '';
      i++;
      while (i < expr.length) {
        if (expr[i] === '"' && expr[i + 1] === '"') {
          str += '"';
          i += 2;
          continue;
        }
        if (expr[i] === '"') {
          i++;
          break;
        }
        str += expr[i++];
      }
      tokens.push({ type: 'str', value: str });
      continue;
    }
    // Quoted sheet prefix: 'Department Budget'!
    if (ch === "'") {
      let sheetName = '';
      i++;
      while (i < expr.length && expr[i] !== "'") {
        sheetName += expr[i++];
      }
      if (expr[i] === "'") i++;
      if (expr[i] === '!') {
        i++;
        tokens.push({ type: 'sheetRef', value: sheetName });
        continue;
      }
      throw new FormulaError('#ERROR!');
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(expr[i + 1] || ''))) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      if (expr[i] === '%' ) {
        i++;
        const parsed = parseFloat(numStr);
        if (Number.isNaN(parsed)) throw new FormulaError('#VALUE!');
        tokens.push({ type: 'num', value: String(parsed / 100) });
      } else {
        tokens.push({ type: 'num', value: numStr });
      }
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }
    if (ch === ',' || ch === ';') {
      tokens.push({ type: 'comma', value: ',' });
      i++;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon', value: ':' });
      i++;
      continue;
    }
    const twoChar = expr.slice(i, i + 2);
    if (twoChar === '<=' || twoChar === '>=' || twoChar === '<>' || twoChar === '!=') {
      tokens.push({ type: 'op', value: twoChar === '!=' ? '<>' : twoChar });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[A-Za-z0-9_$.]/.test(expr[i])) {
        ident += expr[i++];
      }
      if (expr[i] === '!') {
        i++;
        tokens.push({ type: 'sheetRef', value: ident });
        continue;
      }
      const upper = ident.toUpperCase();
      if (upper === 'TRUE' || upper === 'FALSE') {
        tokens.push({ type: 'bool', value: upper });
      } else {
        tokens.push({ type: 'id', value: ident });
      }
      continue;
    }
    throw new FormulaError('#ERROR!');
  }
  return tokens;
}

type FormulaErrorCode = '#CIRC!' | '#DIV/0!' | '#VALUE!' | '#REF!' | '#NAME?' | '#ERROR!';

function isErrorCode(v: unknown): v is FormulaErrorCode {
  return (
    typeof v === 'string' &&
    (v === '#CIRC!' ||
      v === '#DIV/0!' ||
      v === '#VALUE!' ||
      v === '#REF!' ||
      v === '#NAME?' ||
      v === '#ERROR!')
  );
}

function toNumberStrict(val: EvalScalar): number {
  if (isErrorCode(val)) throw new FormulaError(val);
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val === '') return 0;
  const cleaned = val.replace(/[$,\s]/g, '');
  const n = Number(cleaned);
  if (Number.isNaN(n)) throw new FormulaError('#VALUE!');
  return n;
}

function toScalar(val: EvalValue): EvalScalar {
  if (Array.isArray(val)) {
    return val.length > 0 ? val[0] : 0;
  }
  return val;
}

function flattenArgs(args: EvalValue[]): EvalScalar[] {
  const out: EvalScalar[] = [];
  for (const a of args) {
    if (Array.isArray(a)) {
      for (const item of a) {
        if (isErrorCode(item)) throw new FormulaError(item);
        out.push(item);
      }
    } else {
      if (isErrorCode(a)) throw new FormulaError(a);
      out.push(a);
    }
  }
  return out;
}

function extractNumbers(args: EvalValue[], countDirectStrings = false): number[] {
  const nums: number[] = [];
  for (const a of args) {
    if (Array.isArray(a)) {
      for (const item of a) {
        if (isErrorCode(item)) throw new FormulaError(item);
        if (typeof item === 'number' && !Number.isNaN(item)) {
          nums.push(item);
        }
      }
    } else {
      if (isErrorCode(a)) throw new FormulaError(a);
      if (typeof a === 'number') {
        nums.push(a);
      } else if (typeof a === 'boolean') {
        nums.push(a ? 1 : 0);
      } else if (countDirectStrings && a !== '') {
        nums.push(toNumberStrict(a));
      }
    }
  }
  return nums;
}

function matchesCriteria(cellVal: EvalScalar, criteriaRaw: EvalScalar): boolean {
  const crit = String(criteriaRaw).trim();
  const opMatch = /^(<=|>=|<>|=|<|>)(.*)$/.exec(crit);
  const op = opMatch ? opMatch[1] : '=';
  const targetStr = opMatch ? opMatch[2].trim() : crit;
  const targetNum = Number(targetStr);
  const cellNum = typeof cellVal === 'number' ? cellVal : cellVal === '' ? NaN : Number(cellVal);

  if (!Number.isNaN(targetNum) && targetStr !== '' && !Number.isNaN(cellNum)) {
    switch (op) {
      case '=':
        return cellNum === targetNum;
      case '<>':
        return cellNum !== targetNum;
      case '>':
        return cellNum > targetNum;
      case '>=':
        return cellNum >= targetNum;
      case '<':
        return cellNum < targetNum;
      case '<=':
        return cellNum <= targetNum;
    }
  }

  const a = String(cellVal).toLowerCase();
  const b = targetStr.toLowerCase();
  switch (op) {
    case '=':
      return a === b;
    case '<>':
      return a !== b;
    case '>':
      return a > b;
    case '>=':
      return a >= b;
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    default:
      return false;
  }
}

function parseRawLiteral(raw: string): EvalScalar {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (trimmed.toUpperCase() === 'TRUE') return true;
  if (trimmed.toUpperCase() === 'FALSE') return false;
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)%$/.test(trimmed)) {
    return parseFloat(trimmed.slice(0, -1)) / 100;
  }
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return raw;
}

export function formatCellValue(val: EvalScalar, style?: CellStyle): string {
  if (isErrorCode(val)) return val;
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (val === '') return '';

  const num =
    typeof val === 'number'
      ? val
      : /^-?\d+(\.\d+)?$/.test(val.trim())
      ? Number(val.trim())
      : NaN;

  const fmt = style?.numFmt ?? 'auto';
  const customDecimals = style?.decimals;

  if (Number.isNaN(num)) {
    return String(val);
  }

  if (fmt === 'date') {
    const d = new Date(num);
    if (!Number.isNaN(d.getTime()) && num > 100000000) {
      return d.toISOString().slice(0, 10);
    }
    return String(val);
  }

  switch (fmt) {
    case 'currency': {
      const dec = customDecimals ?? 2;
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
      }).format(num);
    }
    case 'accounting': {
      const dec = customDecimals ?? 2;
      const absFormatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
      }).format(Math.abs(num));
      return num < 0 ? `$ (${absFormatted})` : `$ ${absFormatted}`;
    }
    case 'percent': {
      const dec = customDecimals ?? 1;
      return `${(num * 100).toFixed(dec)}%`;
    }
    case 'integer': {
      return new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 0,
      }).format(Math.round(num));
    }
    case 'decimal': {
      const dec = customDecimals ?? 2;
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
      }).format(num);
    }
    case 'scientific': {
      const dec = customDecimals ?? 2;
      return num.toExponential(dec).toUpperCase();
    }
    case 'auto':
    default: {
      if (customDecimals !== undefined) {
        return new Intl.NumberFormat('en-US', {
          minimumFractionDigits: customDecimals,
          maximumFractionDigits: customDecimals,
        }).format(num);
      }
      if (Number.isInteger(num)) {
        return String(num);
      }
      return Number(num.toFixed(6)).toString();
    }
  }
}

export function computeWorkbookSheets(
  sheets: Worksheet[]
): Record<string, Record<string, ComputedCell>> {
  const sheetById = new Map<string, Worksheet>();
  const sheetByName = new Map<string, Worksheet>();
  for (const s of sheets) {
    sheetById.set(s.id, s);
    sheetByName.set(s.name.toLowerCase(), s);
  }

  const cache: Record<string, Record<string, ComputedCell>> = {};
  for (const s of sheets) {
    cache[s.id] = {};
  }

  const visiting = new Set<string>();

  function evalCell(sheet: Worksheet, cellId: string): EvalScalar {
    const key = `${sheet.id}:${cellId}`;
    if (cache[sheet.id][cellId]) {
      return cache[sheet.id][cellId].value;
    }
    if (visiting.has(key)) {
      throw new FormulaError('#CIRC!');
    }

    const cell = sheet.cells[cellId];
    const raw = cell?.raw ?? '';
    if (!raw.startsWith('=')) {
      const val = parseRawLiteral(raw);
      const isErr = isErrorCode(val);
      const computed: ComputedCell = {
        value: val,
        display: formatCellValue(val, cell?.style),
        isError: isErr,
        isFormula: false,
        isNumeric: typeof val === 'number' && !Number.isNaN(val),
      };
      cache[sheet.id][cellId] = computed;
      return val;
    }

    visiting.add(key);
    try {
      const expr = raw.slice(1).trim();
      if (!expr) {
        const emptyRes: ComputedCell = {
          value: '',
          display: '',
          isError: false,
          isFormula: true,
          isNumeric: false,
        };
        cache[sheet.id][cellId] = emptyRes;
        return '';
      }
      const tokens = tokenizeFormula(expr);
      let pos = 0;

      const peek = (): Token | undefined => tokens[pos];
      const consume = (): Token => tokens[pos++];

      const resolveSheet = (sheetName?: string): Worksheet => {
        if (!sheetName) return sheet;
        const found = sheetByName.get(sheetName.toLowerCase());
        if (!found) throw new FormulaError('#REF!');
        return found;
      };

      const evalRange = (targetSheet: Worksheet, startRef: string, endRef: string): EvalScalar[] => {
        const p1 = parseCellId(startRef);
        const p2 = parseCellId(endRef);
        if (!p1 || !p2) throw new FormulaError('#REF!');
        const rMin = Math.min(p1.row, p2.row);
        const rMax = Math.max(p1.row, p2.row);
        const cMin = Math.min(p1.col, p2.col);
        const cMax = Math.max(p1.col, p2.col);
        if ((rMax - rMin + 1) * (cMax - cMin + 1) > 10000) {
          throw new FormulaError('#VALUE!');
        }
        const values: EvalScalar[] = [];
        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            const id = coordToId(r, c);
            values.push(evalCell(targetSheet, id));
          }
        }
        return values;
      };

      function parseComparison(): EvalValue {
        let left = parseConcat();
        while (peek()?.type === 'op' && ['=', '<>', '<', '<=', '>', '>='].includes(peek()!.value)) {
          const op = consume().value;
          const right = parseConcat();
          const l = toScalar(left);
          const r = toScalar(right);
          if (isErrorCode(l)) throw new FormulaError(l);
          if (isErrorCode(r)) throw new FormulaError(r);

          const lNum = typeof l === 'number' ? l : l === '' ? 0 : Number(l);
          const rNum = typeof r === 'number' ? r : r === '' ? 0 : Number(r);
          let cmp = false;
          if (!Number.isNaN(lNum) && !Number.isNaN(rNum) && typeof l !== 'boolean' && typeof r !== 'boolean') {
            if (op === '=') cmp = Math.abs(lNum - rNum) < 1e-11;
            else if (op === '<>') cmp = Math.abs(lNum - rNum) >= 1e-11;
            else if (op === '<') cmp = lNum < rNum;
            else if (op === '<=') cmp = lNum <= rNum;
            else if (op === '>') cmp = lNum > rNum;
            else if (op === '>=') cmp = lNum >= rNum;
          } else {
            const ls = String(l).toLowerCase();
            const rs = String(r).toLowerCase();
            if (op === '=') cmp = ls === rs;
            else if (op === '<>') cmp = ls !== rs;
            else if (op === '<') cmp = ls < rs;
            else if (op === '<=') cmp = ls <= rs;
            else if (op === '>') cmp = ls > rs;
            else if (op === '>=') cmp = ls >= rs;
          }
          left = cmp;
        }
        return left;
      }

      function parseConcat(): EvalValue {
        let left = parseAddSub();
        while (peek()?.type === 'op' && peek()!.value === '&') {
          consume();
          const right = parseAddSub();
          const l = toScalar(left);
          const r = toScalar(right);
          if (isErrorCode(l)) throw new FormulaError(l);
          if (isErrorCode(r)) throw new FormulaError(r);
          left = `${l}${r}`;
        }
        return left;
      }

      function parseAddSub(): EvalValue {
        let left = parseMulDiv();
        while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
          const op = consume().value;
          const right = parseMulDiv();
          const ln = toNumberStrict(toScalar(left));
          const rn = toNumberStrict(toScalar(right));
          left = op === '+' ? ln + rn : ln - rn;
        }
        return left;
      }

      function parseMulDiv(): EvalValue {
        let left = parsePower();
        while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
          const op = consume().value;
          const right = parsePower();
          const ln = toNumberStrict(toScalar(left));
          const rn = toNumberStrict(toScalar(right));
          if (op === '/') {
            if (rn === 0) throw new FormulaError('#DIV/0!');
            left = ln / rn;
          } else {
            left = ln * rn;
          }
        }
        return left;
      }

      function parsePower(): EvalValue {
        let left = parseUnary();
        if (peek()?.type === 'op' && peek()!.value === '^') {
          consume();
          const right = parsePower();
          left = Math.pow(toNumberStrict(toScalar(left)), toNumberStrict(toScalar(right)));
        }
        return left;
      }

      function parseUnary(): EvalValue {
        if (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
          const op = consume().value;
          const val = toNumberStrict(toScalar(parseUnary()));
          return op === '-' ? -val : val;
        }
        return parsePrimary();
      }

      function callFunction(fnNameRaw: string): EvalValue {
        const fn = fnNameRaw.toUpperCase();
        // Lazy arg evaluation for IF, IFS, IFERROR
        if (fn === 'IF') {
          const cond = parseComparison();
          if (peek()?.type !== 'comma') throw new FormulaError('#ERROR!');
          consume();
          const condBool = Boolean(
            typeof toScalar(cond) === 'boolean'
              ? toScalar(cond)
              : toNumberStrict(toScalar(cond)) !== 0
          );
          if (condBool) {
            const trueVal = parseComparison();
            if (peek()?.type === 'comma') {
              consume();
              // Skip false branch tokens cleanly by parsing inside try/catch
              let depth = 0;
              while (pos < tokens.length) {
                if (tokens[pos].type === 'lparen') depth++;
                else if (tokens[pos].type === 'rparen') {
                  if (depth === 0) break;
                  depth--;
                }
                pos++;
              }
            }
            if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
            consume();
            return toScalar(trueVal);
          } else {
            // Skip true branch tokens
            let depth = 0;
            while (pos < tokens.length) {
              if (tokens[pos].type === 'lparen') depth++;
              else if (tokens[pos].type === 'rparen') {
                if (depth === 0) break;
                depth--;
              } else if (tokens[pos].type === 'comma' && depth === 0) {
                break;
              }
              pos++;
            }
            if (peek()?.type === 'comma') {
              consume();
              const falseVal = parseComparison();
              if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
              consume();
              return toScalar(falseVal);
            }
            if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
            consume();
            return false;
          }
        }

        if (fn === 'IFERROR') {
          let firstOk: EvalScalar | null = null;
          let hadErr = false;
          try {
            const v = toScalar(parseComparison());
            if (isErrorCode(v)) {
              hadErr = true;
            } else {
              firstOk = v;
            }
          } catch (e) {
            if (e instanceof FormulaError && e.code !== '#CIRC!') {
              hadErr = true;
              // Advance to comma at depth 0
              let depth = 0;
              while (pos < tokens.length) {
                if (tokens[pos].type === 'lparen') depth++;
                else if (tokens[pos].type === 'rparen') {
                  if (depth === 0) break;
                  depth--;
                } else if (tokens[pos].type === 'comma' && depth === 0) {
                  break;
                }
                pos++;
              }
            } else {
              throw e;
            }
          }
          if (peek()?.type !== 'comma') throw new FormulaError('#ERROR!');
          consume();
          const fallbackVal = toScalar(parseComparison());
          if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
          consume();
          return hadErr ? fallbackVal : (firstOk ?? '');
        }

        const args: EvalValue[] = [];
        if (peek()?.type !== 'rparen') {
          while (true) {
            args.push(parseComparison());
            if (peek()?.type === 'comma') {
              consume();
              continue;
            }
            break;
          }
        }
        if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
        consume();

        switch (fn) {
          case 'SUM': {
            const nums = extractNumbers(args, true);
            return nums.reduce((acc, v) => acc + v, 0);
          }
          case 'AVERAGE':
          case 'AVG': {
            const nums = extractNumbers(args, true);
            if (nums.length === 0) throw new FormulaError('#DIV/0!');
            return nums.reduce((acc, v) => acc + v, 0) / nums.length;
          }
          case 'MEDIAN': {
            const nums = extractNumbers(args, true).sort((a, b) => a - b);
            if (nums.length === 0) throw new FormulaError('#VALUE!');
            const mid = Math.floor(nums.length / 2);
            return nums.length % 2 === 1 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
          }
          case 'MIN': {
            const nums = extractNumbers(args, true);
            return nums.length === 0 ? 0 : Math.min(...nums);
          }
          case 'MAX': {
            const nums = extractNumbers(args, true);
            return nums.length === 0 ? 0 : Math.max(...nums);
          }
          case 'COUNT': {
            return extractNumbers(args, false).length;
          }
          case 'COUNTA': {
            return flattenArgs(args).filter((v) => v !== '').length;
          }
          case 'PRODUCT': {
            const nums = extractNumbers(args, true);
            return nums.length === 0 ? 0 : nums.reduce((acc, v) => acc * v, 1);
          }
          case 'SUMIF': {
            if (args.length < 2) throw new FormulaError('#VALUE!');
            const checkArr = Array.isArray(args[0]) ? args[0] : [args[0]];
            const crit = toScalar(args[1]);
            const sumArr = args[2] ? (Array.isArray(args[2]) ? args[2] : [args[2]]) : checkArr;
            let total = 0;
            for (let idx = 0; idx < checkArr.length; idx++) {
              if (matchesCriteria(checkArr[idx], crit)) {
                const sv = sumArr[idx];
                if (typeof sv === 'number' && !Number.isNaN(sv)) total += sv;
              }
            }
            return total;
          }
          case 'COUNTIF': {
            if (args.length < 2) throw new FormulaError('#VALUE!');
            const checkArr = Array.isArray(args[0]) ? args[0] : [args[0]];
            const crit = toScalar(args[1]);
            return checkArr.filter((v) => matchesCriteria(v, crit)).length;
          }
          case 'AVERAGEIF': {
            if (args.length < 2) throw new FormulaError('#VALUE!');
            const checkArr = Array.isArray(args[0]) ? args[0] : [args[0]];
            const crit = toScalar(args[1]);
            const avgArr = args[2] ? (Array.isArray(args[2]) ? args[2] : [args[2]]) : checkArr;
            let total = 0;
            let count = 0;
            for (let idx = 0; idx < checkArr.length; idx++) {
              if (matchesCriteria(checkArr[idx], crit)) {
                const sv = avgArr[idx];
                if (typeof sv === 'number' && !Number.isNaN(sv)) {
                  total += sv;
                  count++;
                }
              }
            }
            if (count === 0) throw new FormulaError('#DIV/0!');
            return total / count;
          }
          case 'IFS': {
            if (args.length < 2 || args.length % 2 !== 0) throw new FormulaError('#VALUE!');
            for (let idx = 0; idx < args.length; idx += 2) {
              const c = toScalar(args[idx]);
              const ok = typeof c === 'boolean' ? c : toNumberStrict(c) !== 0;
              if (ok) return toScalar(args[idx + 1]);
            }
            throw new FormulaError('#VALUE!');
          }
          case 'AND': {
            const flat = flattenArgs(args);
            if (flat.length === 0) throw new FormulaError('#VALUE!');
            return flat.every((v) => (typeof v === 'boolean' ? v : toNumberStrict(v) !== 0));
          }
          case 'OR': {
            const flat = flattenArgs(args);
            if (flat.length === 0) throw new FormulaError('#VALUE!');
            return flat.some((v) => (typeof v === 'boolean' ? v : toNumberStrict(v) !== 0));
          }
          case 'NOT': {
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            const v = toScalar(args[0]);
            return !(typeof v === 'boolean' ? v : toNumberStrict(v) !== 0);
          }
          case 'ROUND': {
            if (args.length < 1) throw new FormulaError('#VALUE!');
            const n = toNumberStrict(toScalar(args[0]));
            const d = args[1] !== undefined ? Math.trunc(toNumberStrict(toScalar(args[1]))) : 0;
            const factor = Math.pow(10, d);
            return Math.round((n + Number.EPSILON) * factor) / factor;
          }
          case 'ROUNDUP': {
            if (args.length < 1) throw new FormulaError('#VALUE!');
            const n = toNumberStrict(toScalar(args[0]));
            const d = args[1] !== undefined ? Math.trunc(toNumberStrict(toScalar(args[1]))) : 0;
            const factor = Math.pow(10, d);
            return (n >= 0 ? Math.ceil(n * factor) : Math.floor(n * factor)) / factor;
          }
          case 'ROUNDDOWN': {
            if (args.length < 1) throw new FormulaError('#VALUE!');
            const n = toNumberStrict(toScalar(args[0]));
            const d = args[1] !== undefined ? Math.trunc(toNumberStrict(toScalar(args[1]))) : 0;
            const factor = Math.pow(10, d);
            return Math.trunc(n * factor) / factor;
          }
          case 'ABS':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return Math.abs(toNumberStrict(toScalar(args[0])));
          case 'SQRT': {
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            const n = toNumberStrict(toScalar(args[0]));
            if (n < 0) throw new FormulaError('#VALUE!');
            return Math.sqrt(n);
          }
          case 'POWER':
            if (args.length !== 2) throw new FormulaError('#VALUE!');
            return Math.pow(
              toNumberStrict(toScalar(args[0])),
              toNumberStrict(toScalar(args[1]))
            );
          case 'MOD': {
            if (args.length !== 2) throw new FormulaError('#VALUE!');
            const n = toNumberStrict(toScalar(args[0]));
            const div = toNumberStrict(toScalar(args[1]));
            if (div === 0) throw new FormulaError('#DIV/0!');
            return n - div * Math.floor(n / div);
          }
          case 'INT':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return Math.floor(toNumberStrict(toScalar(args[0])));
          case 'PI':
            return Math.PI;
          case 'RAND':
            return Math.random();
          case 'CONCAT':
          case 'CONCATENATE':
            return flattenArgs(args).map((v) => String(v)).join('');
          case 'UPPER':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return String(toScalar(args[0])).toUpperCase();
          case 'LOWER':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return String(toScalar(args[0])).toLowerCase();
          case 'TRIM':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return String(toScalar(args[0])).trim().replace(/\s+/g, ' ');
          case 'LEN':
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            return String(toScalar(args[0])).length;
          case 'LEFT': {
            if (args.length < 1) throw new FormulaError('#VALUE!');
            const s = String(toScalar(args[0]));
            const len = args[1] !== undefined ? Math.max(0, Math.trunc(toNumberStrict(toScalar(args[1])))) : 1;
            return s.slice(0, len);
          }
          case 'RIGHT': {
            if (args.length < 1) throw new FormulaError('#VALUE!');
            const s = String(toScalar(args[0]));
            const len = args[1] !== undefined ? Math.max(0, Math.trunc(toNumberStrict(toScalar(args[1])))) : 1;
            return len === 0 ? '' : s.slice(-len);
          }
          case 'MID': {
            if (args.length < 3) throw new FormulaError('#VALUE!');
            const s = String(toScalar(args[0]));
            const start = Math.max(1, Math.trunc(toNumberStrict(toScalar(args[1]))));
            const len = Math.max(0, Math.trunc(toNumberStrict(toScalar(args[2]))));
            return s.slice(start - 1, start - 1 + len);
          }
          case 'PMT': {
            if (args.length < 3) throw new FormulaError('#VALUE!');
            const rate = toNumberStrict(toScalar(args[0]));
            const nper = toNumberStrict(toScalar(args[1]));
            const pv = toNumberStrict(toScalar(args[2]));
            if (nper === 0) throw new FormulaError('#DIV/0!');
            if (rate === 0) return -(pv / nper);
            return -(pv * rate * Math.pow(1 + rate, nper)) / (Math.pow(1 + rate, nper) - 1);
          }
          case 'NPV': {
            if (args.length < 2) throw new FormulaError('#VALUE!');
            const rate = toNumberStrict(toScalar(args[0]));
            const flows = extractNumbers(args.slice(1), true);
            return flows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), 0);
          }
          case 'TODAY':
            return new Date().toISOString().slice(0, 10);
          case 'YEAR': {
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            const d = new Date(String(toScalar(args[0])));
            if (Number.isNaN(d.getTime())) throw new FormulaError('#VALUE!');
            return d.getUTCFullYear();
          }
          case 'MONTH': {
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            const d = new Date(String(toScalar(args[0])));
            if (Number.isNaN(d.getTime())) throw new FormulaError('#VALUE!');
            return d.getUTCMonth() + 1;
          }
          case 'DAY': {
            if (args.length !== 1) throw new FormulaError('#VALUE!');
            const d = new Date(String(toScalar(args[0])));
            if (Number.isNaN(d.getTime())) throw new FormulaError('#VALUE!');
            return d.getUTCDate();
          }
          default:
            throw new FormulaError('#NAME?');
        }
      }

      function parsePrimary(): EvalValue {
        const tok = peek();
        if (!tok) throw new FormulaError('#ERROR!');

        if (tok.type === 'lparen') {
          consume();
          const v = parseComparison();
          if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
          consume();
          return v;
        }
        if (tok.type === 'num') {
          consume();
          const n = Number(tok.value);
          if (Number.isNaN(n)) throw new FormulaError('#VALUE!');
          return n;
        }
        if (tok.type === 'str') {
          consume();
          return tok.value;
        }
        if (tok.type === 'bool') {
          consume();
          return tok.value === 'TRUE';
        }
        if (tok.type === 'sheetRef') {
          const sheetTok = consume();
          const targetSheet = resolveSheet(sheetTok.value);
          const firstCellTok = peek();
          if (!firstCellTok || firstCellTok.type !== 'id') throw new FormulaError('#REF!');
          consume();
          if (peek()?.type === 'colon') {
            consume();
            const secondTok = peek();
            if (!secondTok || secondTok.type !== 'id') throw new FormulaError('#REF!');
            consume();
            return evalRange(targetSheet, firstCellTok.value, secondTok.value);
          }
          const parsed = parseCellId(firstCellTok.value);
          if (!parsed) throw new FormulaError('#REF!');
          return evalCell(targetSheet, coordToId(parsed.row, parsed.col));
        }
        if (tok.type === 'id') {
          consume();
          if (peek()?.type === 'lparen') {
            consume();
            return callFunction(tok.value);
          }
          if (peek()?.type === 'colon') {
            consume();
            const nextId = peek();
            if (!nextId || nextId.type !== 'id') throw new FormulaError('#REF!');
            consume();
            return evalRange(sheet, tok.value, nextId.value);
          }
          const parsed = parseCellId(tok.value);
          if (!parsed) throw new FormulaError('#NAME?');
          return evalCell(sheet, coordToId(parsed.row, parsed.col));
        }
        throw new FormulaError('#ERROR!');
      }

      const rawVal = toScalar(parseComparison());
      if (pos < tokens.length) {
        throw new FormulaError('#ERROR!');
      }
      const isErr = isErrorCode(rawVal);
      const computed: ComputedCell = {
        value: rawVal,
        display: formatCellValue(rawVal, cell?.style),
        isError: isErr,
        isFormula: true,
        isNumeric: typeof rawVal === 'number' && !Number.isNaN(rawVal),
      };
      cache[sheet.id][cellId] = computed;
      return rawVal;
    } catch (err) {
      const code = err instanceof FormulaError ? err.code : '#ERROR!';
      const computed: ComputedCell = {
        value: code,
        display: code,
        isError: true,
        isFormula: true,
        isNumeric: false,
      };
      cache[sheet.id][cellId] = computed;
      return code;
    } finally {
      visiting.delete(key);
    }
  }

  for (const sheet of sheets) {
    for (const cellId of Object.keys(sheet.cells)) {
      if (!cache[sheet.id][cellId]) {
        try {
          evalCell(sheet, cellId);
        } catch (err) {
          const code = err instanceof FormulaError ? err.code : '#ERROR!';
          cache[sheet.id][cellId] = {
            value: code,
            display: code,
            isError: true,
            isFormula: sheet.cells[cellId]?.raw?.startsWith('=') ?? false,
            isNumeric: false,
          };
        }
      }
    }
  }

  return cache;
}

export function computeSelectionStats(
  sheet: Worksheet,
  computedSheet: Record<string, ComputedCell>,
  selection: SelectionRange
): {
  count: number;
  numericCount: number;
  sum: number;
  average: number | null;
  min: number | null;
  max: number | null;
} {
  const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
  let count = 0;
  let numericCount = 0;
  let sum = 0;
  let min: number | null = null;
  let max: number | null = null;

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const id = coordToId(r, c);
      const cell = sheet.cells[id];
      if (!cell || cell.raw.trim() === '') continue;
      count++;
      const comp = computedSheet[id];
      if (comp && comp.isNumeric && typeof comp.value === 'number') {
        numericCount++;
        sum += comp.value;
        if (min === null || comp.value < min) min = comp.value;
        if (max === null || comp.value > max) max = comp.value;
      }
    }
  }

  return {
    count,
    numericCount,
    sum,
    average: numericCount > 0 ? sum / numericCount : null,
    min,
    max,
  };
}

// --- Smart Pattern-Detecting Fill Engine ---

const CALENDAR_CYCLES: string[][] = [
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
  ],
  ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
  ['q1', 'q2', 'q3', 'q4'],
];

function applyCasePattern(word: string, sample: string): string {
  if (sample === sample.toUpperCase()) return word.toUpperCase();
  if (sample === sample.toLowerCase()) return word.toLowerCase();
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function cloneCellStyle(style?: CellStyle): CellStyle | undefined {
  return style ? { ...style } : undefined;
}

function parseNumericSeedValue(
  cell: CellData,
  comp?: ComputedCell
): number | null {
  const raw = cell.raw.trim();
  if (raw === '' || raw.startsWith('=')) return null;
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isNaN(n) ? null : n;
  }
  if (comp && comp.isNumeric && typeof comp.value === 'number' && !Number.isNaN(comp.value)) {
    return comp.value;
  }
  return null;
}

export function generateSmartFillValues(
  seeds: CellData[],
  computedSeeds: (ComputedCell | undefined)[],
  totalLength: number,
  direction: 'vertical' | 'horizontal'
): CellData[] {
  const k = seeds.length;
  if (k === 0 || totalLength <= k) {
    return seeds.map((s) => ({ raw: s.raw, style: cloneCellStyle(s.style) }));
  }

  const out: CellData[] = seeds.map((s) => ({
    raw: s.raw,
    style: cloneCellStyle(s.style),
  }));

  // 1. All seeds are formulas -> repeat formula template cycle with relative reference shifting
  if (seeds.every((s) => s.raw.trim().startsWith('='))) {
    for (let idx = k; idx < totalLength; idx++) {
      const t = idx % k;
      const delta = idx - t;
      const dRow = direction === 'vertical' ? delta : 0;
      const dCol = direction === 'horizontal' ? delta : 0;
      out.push({
        raw: shiftFormulaReferences(seeds[t].raw, dRow, dCol),
        style: cloneCellStyle(seeds[t].style),
      });
    }
    return out;
  }

  // 2. All seeds are numbers
  const parsedNums = seeds.map((s, i) => parseNumericSeedValue(s, computedSeeds[i]));
  if (parsedNums.every((n): n is number => n !== null)) {
    const nums = parsedNums;

    if (k === 1) {
      // Single numeric cell -> increment by +1
      for (let idx = 1; idx < totalLength; idx++) {
        const nextVal = Number((nums[0] + idx).toFixed(10));
        out.push({
          raw: String(nextVal),
          style: cloneCellStyle(seeds[0].style),
        });
      }
      return out;
    }

    // k >= 2: Check constant arithmetic step
    const firstStep = nums[1] - nums[0];
    const isArithmetic = nums.every(
      (n, i) => i === 0 || Math.abs(n - nums[i - 1] - firstStep) < 1e-9
    );
    if (isArithmetic) {
      for (let idx = k; idx < totalLength; idx++) {
        const nextVal = Number((nums[0] + firstStep * idx).toFixed(10));
        out.push({
          raw: String(nextVal),
          style: cloneCellStyle(seeds[idx % k].style),
        });
      }
      return out;
    }

    // Check exact repeating numeric sub-cycle when k >= 4 (e.g. 1, 2, 1, 2)
    for (let p = 1; p <= Math.floor(k / 2); p++) {
      if (k % p === 0 && nums.every((n, i) => Math.abs(n - nums[i % p]) < 1e-9)) {
        for (let idx = k; idx < totalLength; idx++) {
          out.push({
            raw: seeds[idx % p].raw,
            style: cloneCellStyle(seeds[idx % p].style),
          });
        }
        return out;
      }
    }

    // Check geometric progression when k >= 3 (e.g. 2, 4, 8 -> 16, 32)
    if (k >= 3 && nums.every((n) => n !== 0)) {
      const ratio = nums[1] / nums[0];
      const isGeometric =
        ratio > 0 &&
        Math.abs(ratio - 1) > 1e-9 &&
        nums.every((n, i) => i === 0 || Math.abs(n / nums[i - 1] - ratio) < 1e-9);
      if (isGeometric) {
        for (let idx = k; idx < totalLength; idx++) {
          const nextVal = Number((nums[0] * Math.pow(ratio, idx)).toFixed(10));
          out.push({
            raw: String(nextVal),
            style: cloneCellStyle(seeds[idx % k].style),
          });
        }
        return out;
      }
    }

    // Check periodic difference steps when k >= 5 (e.g. 1, 2, 4, 5, 7 -> diffs +1, +2, +1, +2)
    if (k >= 5) {
      const diffs: number[] = [];
      for (let i = 1; i < k; i++) {
        diffs.push(nums[i] - nums[i - 1]);
      }
      for (let dp = 2; dp <= Math.floor(diffs.length / 2); dp++) {
        if (diffs.every((d, i) => Math.abs(d - diffs[i % dp]) < 1e-9)) {
          let running = nums[k - 1];
          for (let idx = k; idx < totalLength; idx++) {
            running = Number((running + diffs[(idx - 1) % dp]).toFixed(10));
            out.push({
              raw: String(running),
              style: cloneCellStyle(seeds[idx % k].style),
            });
          }
          return out;
        }
      }
    }

    // Otherwise repeat the exact selected numeric pattern cyclically (e.g. 10, 50, 20 -> 10, 50, 20)
    for (let idx = k; idx < totalLength; idx++) {
      out.push({
        raw: seeds[idx % k].raw,
        style: cloneCellStyle(seeds[idx % k].style),
      });
    }
    return out;
  }

  // 3. Calendar / Quarter cyclic sequences (Mon, Tue... / Jan, Feb... / Q1, Q2...)
  const lowerSeeds = seeds.map((s) => s.raw.trim().toLowerCase());
  for (const cycle of CALENDAR_CYCLES) {
    const indices = lowerSeeds.map((ls) => cycle.indexOf(ls));
    if (indices.every((pos) => pos >= 0)) {
      const len = cycle.length;
      if (k === 1) {
        for (let idx = 1; idx < totalLength; idx++) {
          const word = cycle[(indices[0] + idx) % len];
          out.push({
            raw: applyCasePattern(word, seeds[0].raw.trim()),
            style: cloneCellStyle(seeds[0].style),
          });
        }
        return out;
      }
      const stepMod = (indices[1] - indices[0] + len) % len;
      const isConsistentCycle =
        stepMod !== 0 &&
        indices.every((pos, i) => i === 0 || (pos - indices[i - 1] + len) % len === stepMod);
      if (isConsistentCycle) {
        for (let idx = k; idx < totalLength; idx++) {
          const word = cycle[(indices[0] + stepMod * idx) % len];
          const sampleSeed = seeds[idx % k];
          out.push({
            raw: applyCasePattern(word, sampleSeed.raw.trim()),
            style: cloneCellStyle(sampleSeed.style),
          });
        }
        return out;
      }
    }
  }

  // 4. Text with embedded/trailing number progression (e.g. "Item 1, Item 2" or "Row 05, Row 10")
  const textNumParts = seeds.map((s) => /^(.*?)(\d+)([^0-9]*)$/.exec(s.raw.trim()));
  if (textNumParts.every((m): m is RegExpExecArray => m !== null)) {
    const basePrefix = textNumParts[0][1];
    const baseSuffix = textNumParts[0][3];
    const sameAffixes = textNumParts.every(
      (m) =>
        m[1].toLowerCase() === basePrefix.toLowerCase() &&
        m[3].toLowerCase() === baseSuffix.toLowerCase()
    );
    if (sameAffixes) {
      const ints = textNumParts.map((m) => parseInt(m[2], 10));
      const padLen = textNumParts[0][2].startsWith('0') ? textNumParts[0][2].length : 0;
      if (k === 1) {
        for (let idx = 1; idx < totalLength; idx++) {
          const nextInt = ints[0] + idx;
          const formatted = padLen > 0 ? String(nextInt).padStart(padLen, '0') : String(nextInt);
          out.push({
            raw: `${basePrefix}${formatted}${baseSuffix}`,
            style: cloneCellStyle(seeds[0].style),
          });
        }
        return out;
      }
      const step = ints[1] - ints[0];
      const isIntArithmetic =
        step !== 0 && ints.every((v, i) => i === 0 || v - ints[i - 1] === step);
      if (isIntArithmetic) {
        for (let idx = k; idx < totalLength; idx++) {
          const nextInt = ints[0] + step * idx;
          const sample = textNumParts[idx % k];
          const formatted = padLen > 0 ? String(nextInt).padStart(padLen, '0') : String(nextInt);
          out.push({
            raw: `${sample[1]}${formatted}${sample[3]}`,
            style: cloneCellStyle(seeds[idx % k].style),
          });
        }
        return out;
      }
    }
  }

  // 5. General pattern repetition: repeat the selected start cells (and their styles & formulas) cyclically
  for (let idx = k; idx < totalLength; idx++) {
    const t = idx % k;
    const template = seeds[t];
    const delta = idx - t;
    const dRow = direction === 'vertical' ? delta : 0;
    const dCol = direction === 'horizontal' ? delta : 0;
    const nextRaw = template.raw.trim().startsWith('=')
      ? shiftFormulaReferences(template.raw, dRow, dCol)
      : template.raw;
    out.push({
      raw: nextRaw,
      style: cloneCellStyle(template.style),
    });
  }

  return out;
}

interface LineFillPlan {
  startOffset: number;
  seedCount: number;
  totalSpan: number;
  generated: CellData[];
  emptyTargetOffsets: number[];
}

function planLineSmartFill(
  getCellAt: (offset: number) => { cell?: CellData; comp?: ComputedCell },
  lineLength: number,
  direction: 'vertical' | 'horizontal'
): LineFillPlan | null {
  let startOffset = 0;
  while (startOffset < lineLength) {
    const raw = getCellAt(startOffset).cell?.raw?.trim() ?? '';
    if (raw !== '') break;
    startOffset++;
  }
  if (startOffset >= lineLength) return null; // Entire line is empty

  let seedEnd = startOffset;
  const seeds: CellData[] = [];
  const compSeeds: (ComputedCell | undefined)[] = [];
  while (seedEnd < lineLength) {
    const entry = getCellAt(seedEnd);
    const raw = entry.cell?.raw?.trim() ?? '';
    if (raw === '') break;
    seeds.push(entry.cell!);
    compSeeds.push(entry.comp);
    seedEnd++;
  }

  const seedCount = seeds.length;
  const totalSpan = lineLength - startOffset;
  const emptyTargetOffsets: number[] = [];
  for (let offset = seedEnd; offset < lineLength; offset++) {
    const raw = getCellAt(offset).cell?.raw?.trim() ?? '';
    if (raw === '') {
      emptyTargetOffsets.push(offset);
    }
  }

  const generated =
    emptyTargetOffsets.length > 0
      ? generateSmartFillValues(seeds, compSeeds, totalSpan, direction)
      : [];

  return {
    startOffset,
    seedCount,
    totalSpan,
    generated,
    emptyTargetOffsets,
  };
}

export function previewSmartFillForSelection(
  sheet: Worksheet,
  computedSheet: Record<string, ComputedCell>,
  selection: SelectionRange
): { canFill: boolean; emptyTargetsCount: number; previewHint: string } {
  const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
  if (minRow === maxRow && minCol === maxCol) {
    return { canFill: false, emptyTargetsCount: 0, previewHint: 'Select range' };
  }

  let emptyTargetsCount = 0;
  const sampleNextValues: string[] = [];

  if (maxRow > minRow) {
    const rowSpan = maxRow - minRow + 1;
    for (let c = minCol; c <= maxCol; c++) {
      const plan = planLineSmartFill(
        (offset) => {
          const id = coordToId(minRow + offset, c);
          return { cell: sheet.cells[id], comp: computedSheet[id] };
        },
        rowSpan,
        'vertical'
      );
      if (!plan) continue;
      emptyTargetsCount += plan.emptyTargetOffsets.length;
      if (sampleNextValues.length === 0 && plan.emptyTargetOffsets.length > 0) {
        for (const off of plan.emptyTargetOffsets.slice(0, 2)) {
          const item = plan.generated[off - plan.startOffset];
          if (item) sampleNextValues.push(item.raw);
        }
      }
    }
  } else if (maxCol > minCol) {
    const colSpan = maxCol - minCol + 1;
    const plan = planLineSmartFill(
      (offset) => {
        const id = coordToId(minRow, minCol + offset);
        return { cell: sheet.cells[id], comp: computedSheet[id] };
      },
      colSpan,
      'horizontal'
    );
    if (plan) {
      emptyTargetsCount += plan.emptyTargetOffsets.length;
      for (const off of plan.emptyTargetOffsets.slice(0, 2)) {
        const item = plan.generated[off - plan.startOffset];
        if (item) sampleNextValues.push(item.raw);
      }
    }
  }

  if (emptyTargetsCount === 0) {
    return { canFill: false, emptyTargetsCount: 0, previewHint: 'Include empty cells' };
  }

  const previewText = sampleNextValues
    .map((v) => (v.length > 8 ? `${v.slice(0, 7)}…` : v))
    .join(', ');

  return {
    canFill: true,
    emptyTargetsCount,
    previewHint: previewText ? `→ ${previewText}${emptyTargetsCount > 2 ? '…' : ''}` : 'Pattern',
  };
}

export function applySmartFillToSheet(
  sheet: Worksheet,
  computedSheet: Record<string, ComputedCell>,
  selection: SelectionRange
): { filledCount: number; hadStartCells: boolean; hadNoEmptyAfter: boolean } {
  const { minRow, maxRow, minCol, maxCol } = normalizeRange(selection);
  let filledCount = 0;
  let hadStartCells = false;
  let hadNoEmptyAfter = false;

  if (maxRow > minRow) {
    const rowSpan = maxRow - minRow + 1;
    for (let c = minCol; c <= maxCol; c++) {
      const plan = planLineSmartFill(
        (offset) => {
          const id = coordToId(minRow + offset, c);
          return { cell: sheet.cells[id], comp: computedSheet[id] };
        },
        rowSpan,
        'vertical'
      );
      if (!plan) continue;
      hadStartCells = true;
      if (plan.emptyTargetOffsets.length === 0) {
        hadNoEmptyAfter = true;
        continue;
      }
      for (const off of plan.emptyTargetOffsets) {
        const gen = plan.generated[off - plan.startOffset];
        if (!gen) continue;
        const targetId = coordToId(minRow + off, c);
        sheet.cells[targetId] = {
          raw: gen.raw,
          style: gen.style ? { ...gen.style } : undefined,
        };
        filledCount++;
      }
    }
  } else if (maxCol > minCol) {
    const colSpan = maxCol - minCol + 1;
    const plan = planLineSmartFill(
      (offset) => {
        const id = coordToId(minRow, minCol + offset);
        return { cell: sheet.cells[id], comp: computedSheet[id] };
      },
      colSpan,
      'horizontal'
    );
    if (plan) {
      hadStartCells = true;
      if (plan.emptyTargetOffsets.length === 0) {
        hadNoEmptyAfter = true;
      } else {
        for (const off of plan.emptyTargetOffsets) {
          const gen = plan.generated[off - plan.startOffset];
          if (!gen) continue;
          const targetId = coordToId(minRow, minCol + off);
          sheet.cells[targetId] = {
            raw: gen.raw,
            style: gen.style ? { ...gen.style } : undefined,
          };
          filledCount++;
        }
      }
    }
  }

  return { filledCount, hadStartCells, hadNoEmptyAfter };
}

