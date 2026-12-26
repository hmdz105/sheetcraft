import { Worksheet } from '../types';

export interface WorkbookTemplate {
  key: string;
  title: string;
  subtitle: string;
  sheets: Worksheet[];
}

export function createBlankSheet(id: string, name: string): Worksheet {
  return {
    id,
    name,
    rowCount: 60,
    colCount: 26,
    cells: {},
    colWidths: {},
    rowHeights: {},
    conditionalRules: [],
    chart: null,
    showGridlines: true,
  };
}

export function getStarterTemplates(): WorkbookTemplate[] {
  const headerStyle = {
    bold: true,
    bg: '#0f5132',
    color: '#ffffff',
    align: 'center' as const,
    border: 'all' as const,
  };
  const subHeaderStyle = {
    bold: true,
    bg: '#ecfdf5',
    color: '#064e3b',
    border: 'bottomThick' as const,
  };
  const currencyStyle = {
    numFmt: 'currency' as const,
    decimals: 0,
    align: 'right' as const,
  };
  const totalCurrencyStyle = {
    bold: true,
    numFmt: 'currency' as const,
    decimals: 0,
    align: 'right' as const,
    bg: '#f1f5f9',
    border: 'all' as const,
  };
  const percentStyle = {
    numFmt: 'percent' as const,
    decimals: 1,
    align: 'right' as const,
  };

  const financialSummarySheet: Worksheet = {
    id: 'sheet_fin_summary',
    name: 'Financial Summary',
    rowCount: 60,
    colCount: 26,
    colWidths: {
      0: 210,
      1: 125,
      2: 125,
      3: 125,
      4: 125,
      5: 140,
      6: 125,
      7: 130,
    },
    rowHeights: {
      0: 36,
      2: 30,
    },
    showGridlines: true,
    conditionalRules: [
      {
        id: 'rule_margin_positive',
        range: 'H13:H15',
        type: 'contains',
        value: 'Healthy',
        textColor: '#065f46',
        bgColor: '#d1fae5',
      },
    ],
    chart: {
      id: 'chart_quarterly_rev',
      title: 'Quarterly Revenue by Line',
      type: 'bar',
      range: 'A3:E6',
    },
    cells: {
      A1: {
        raw: 'FY2026 Revenue & Operating Margin Model',
        style: { bold: true, fontSize: 15, color: '#0f172a' },
      },
      A3: { raw: 'Line Item', style: { ...headerStyle, align: 'left' } },
      B3: { raw: 'Q1', style: headerStyle },
      C3: { raw: 'Q2', style: headerStyle },
      D3: { raw: 'Q3', style: headerStyle },
      E3: { raw: 'Q4', style: headerStyle },
      F3: { raw: 'FY Total', style: headerStyle },
      G3: { raw: 'Qtr Avg', style: headerStyle },
      H3: { raw: 'QoQ Growth', style: headerStyle },

      A4: { raw: 'Enterprise Subscriptions', style: { bold: false } },
      B4: { raw: '184000', style: currencyStyle },
      C4: { raw: '212500', style: currencyStyle },
      D4: { raw: '248000', style: currencyStyle },
      E4: { raw: '289000', style: currencyStyle },
      F4: { raw: '=SUM(B4:E4)', style: { ...currencyStyle, bold: true } },
      G4: { raw: '=AVERAGE(B4:E4)', style: currencyStyle },
      H4: { raw: '=(E4-B4)/B4', style: percentStyle },

      A5: { raw: 'Self-Serve Plans', style: {} },
      B5: { raw: '92500', style: currencyStyle },
      C5: { raw: '104000', style: currencyStyle },
      D5: { raw: '119500', style: currencyStyle },
      E5: { raw: '136200', style: currencyStyle },
      F5: { raw: '=SUM(B5:E5)', style: { ...currencyStyle, bold: true } },
      G5: { raw: '=AVERAGE(B5:E5)', style: currencyStyle },
      H5: { raw: '=(E5-B5)/B5', style: percentStyle },

      A6: { raw: 'Implementation Services', style: {} },
      B6: { raw: '38000', style: currencyStyle },
      C6: { raw: '41500', style: currencyStyle },
      D6: { raw: '46000', style: currencyStyle },
      E6: { raw: '52800', style: currencyStyle },
      F6: { raw: '=SUM(B6:E6)', style: { ...currencyStyle, bold: true } },
      G6: { raw: '=AVERAGE(B6:E6)', style: currencyStyle },
      H6: { raw: '=(E6-B6)/B6', style: percentStyle },

      A7: { raw: 'Total Gross Revenue', style: { bold: true, bg: '#f1f5f9', border: 'all' } },
      B7: { raw: '=SUM(B4:B6)', style: totalCurrencyStyle },
      C7: { raw: '=SUM(C4:C6)', style: totalCurrencyStyle },
      D7: { raw: '=SUM(D4:D6)', style: totalCurrencyStyle },
      E7: { raw: '=SUM(E4:E6)', style: totalCurrencyStyle },
      F7: { raw: '=SUM(F4:F6)', style: { ...totalCurrencyStyle, bg: '#dcfce7', color: '#064e3b' } },
      G7: { raw: '=AVERAGE(B7:E7)', style: totalCurrencyStyle },
      H7: { raw: '=(E7-B7)/B7', style: { ...percentStyle, bold: true, bg: '#f1f5f9', border: 'all' } },

      A9: { raw: 'Operating Expenses', style: subHeaderStyle },
      B9: { raw: '', style: subHeaderStyle },
      C9: { raw: '', style: subHeaderStyle },
      D9: { raw: '', style: subHeaderStyle },
      E9: { raw: '', style: subHeaderStyle },
      F9: { raw: '', style: subHeaderStyle },
      G9: { raw: '', style: subHeaderStyle },
      H9: { raw: '', style: subHeaderStyle },

      A10: { raw: 'Cloud Infrastructure & COGS' },
      B10: { raw: '42000', style: currencyStyle },
      C10: { raw: '46500', style: currencyStyle },
      D10: { raw: '51200', style: currencyStyle },
      E10: { raw: '56800', style: currencyStyle },
      F10: { raw: '=SUM(B10:E10)', style: { ...currencyStyle, bold: true } },
      G10: { raw: '=AVERAGE(B10:E10)', style: currencyStyle },
      H10: { raw: '=F10/F7', style: percentStyle },

      A11: { raw: 'Product & Engineering' },
      B11: { raw: '118000', style: currencyStyle },
      C11: { raw: '124000', style: currencyStyle },
      D11: { raw: '132000', style: currencyStyle },
      E11: { raw: '139000', style: currencyStyle },
      F11: { raw: '=SUM(B11:E11)', style: { ...currencyStyle, bold: true } },
      G11: { raw: '=AVERAGE(B11:E11)', style: currencyStyle },
      H11: { raw: '=F11/F7', style: percentStyle },

      A12: { raw: 'Sales & Marketing' },
      B12: { raw: '68000', style: currencyStyle },
      C12: { raw: '74500', style: currencyStyle },
      D12: { raw: '81000', style: currencyStyle },
      E12: { raw: '88500', style: currencyStyle },
      F12: { raw: '=SUM(B12:E12)', style: { ...currencyStyle, bold: true } },
      G12: { raw: '=AVERAGE(B12:E12)', style: currencyStyle },
      H12: { raw: '=F12/F7', style: percentStyle },

      A13: { raw: 'Total Operating Expenses', style: { bold: true, bg: '#f1f5f9', border: 'all' } },
      B13: { raw: '=SUM(B10:B12)', style: totalCurrencyStyle },
      C13: { raw: '=SUM(C10:C12)', style: totalCurrencyStyle },
      D13: { raw: '=SUM(D10:D12)', style: totalCurrencyStyle },
      E13: { raw: '=SUM(E10:E12)', style: totalCurrencyStyle },
      F13: { raw: '=SUM(F10:F12)', style: totalCurrencyStyle },
      G13: { raw: '=AVERAGE(B13:E13)', style: totalCurrencyStyle },
      H13: { raw: '=IF(F13/F7<0.75, "Healthy", "Watch")', style: { bold: true, align: 'center' } },

      A14: { raw: 'Net Operating Income (EBITDA)', style: { bold: true, bg: '#ecfdf5', color: '#064e3b', border: 'all' } },
      B14: { raw: '=B7-B13', style: { ...totalCurrencyStyle, bg: '#ecfdf5', color: '#064e3b' } },
      C14: { raw: '=C7-C13', style: { ...totalCurrencyStyle, bg: '#ecfdf5', color: '#064e3b' } },
      D14: { raw: '=D7-D13', style: { ...totalCurrencyStyle, bg: '#ecfdf5', color: '#064e3b' } },
      E14: { raw: '=E7-E13', style: { ...totalCurrencyStyle, bg: '#ecfdf5', color: '#064e3b' } },
      F14: { raw: '=F7-F13', style: { ...totalCurrencyStyle, bg: '#d1fae5', color: '#064e3b' } },
      G14: { raw: '=AVERAGE(B14:E14)', style: { ...totalCurrencyStyle, bg: '#ecfdf5', color: '#064e3b' } },
      H14: { raw: '=IF(F14>250000, "Healthy", "Below Target")', style: { bold: true, align: 'center' } },

      A15: { raw: 'Operating Margin %', style: { bold: true, italic: true } },
      B15: { raw: '=B14/B7', style: { ...percentStyle, bold: true } },
      C15: { raw: '=C14/C7', style: { ...percentStyle, bold: true } },
      D15: { raw: '=D14/D7', style: { ...percentStyle, bold: true } },
      E15: { raw: '=E14/E7', style: { ...percentStyle, bold: true } },
      F15: { raw: '=F14/F7', style: { ...percentStyle, bold: true, color: '#065f46' } },
      G15: { raw: '=AVERAGE(B15:E15)', style: percentStyle },
      H15: { raw: '=IF(F15>=0.25, "Healthy", "Review")', style: { bold: true, align: 'center' } },
    },
  };

  const deptBudgetSheet: Worksheet = {
    id: 'sheet_dept_budget',
    name: 'Department Budget',
    rowCount: 60,
    colCount: 26,
    colWidths: {
      0: 185,
      1: 110,
      2: 135,
      3: 135,
      4: 135,
      5: 130,
    },
    rowHeights: {
      0: 34,
      2: 28,
    },
    showGridlines: true,
    conditionalRules: [],
    chart: null,
    cells: {
      A1: {
        raw: 'Department Headcount & Budget Variance',
        style: { bold: true, fontSize: 14, color: '#0f172a' },
      },
      A3: { raw: 'Department', style: { ...headerStyle, align: 'left' } },
      B3: { raw: 'Headcount', style: headerStyle },
      C3: { raw: 'Annual Budget', style: headerStyle },
      D3: { raw: 'Actual Spend', style: headerStyle },
      E3: { raw: 'Variance ($)', style: headerStyle },
      F3: { raw: 'Status', style: headerStyle },

      A4: { raw: 'Platform Engineering' },
      B4: { raw: '14', style: { align: 'center', numFmt: 'integer' } },
      C4: { raw: '520000', style: currencyStyle },
      D4: { raw: '513000', style: currencyStyle },
      E4: { raw: '=C4-D4', style: currencyStyle },
      F4: { raw: '=IF(E4>=0, "Under Budget", "Over Budget")', style: { bold: true, align: 'center', color: '#065f46', bg: '#ecfdf5' } },

      A5: { raw: 'Design & Research' },
      B5: { raw: '5', style: { align: 'center', numFmt: 'integer' } },
      C5: { raw: '195000', style: currencyStyle },
      D5: { raw: '188400', style: currencyStyle },
      E5: { raw: '=C5-D5', style: currencyStyle },
      F5: { raw: '=IF(E5>=0, "Under Budget", "Over Budget")', style: { bold: true, align: 'center', color: '#065f46', bg: '#ecfdf5' } },

      A6: { raw: 'Growth Marketing' },
      B6: { raw: '8', style: { align: 'center', numFmt: 'integer' } },
      C6: { raw: '300000', style: currencyStyle },
      D6: { raw: '312000', style: currencyStyle },
      E6: { raw: '=C6-D6', style: { ...currencyStyle, color: '#b91c1c' } },
      F6: { raw: '=IF(E6>=0, "Under Budget", "Over Budget")', style: { bold: true, align: 'center', color: '#991b1b', bg: '#fef2f2' } },

      A7: { raw: 'Customer Success' },
      B7: { raw: '7', style: { align: 'center', numFmt: 'integer' } },
      C7: { raw: '240000', style: currencyStyle },
      D7: { raw: '229500', style: currencyStyle },
      E7: { raw: '=C7-D7', style: currencyStyle },
      F7: { raw: '=IF(E7>=0, "Under Budget", "Over Budget")', style: { bold: true, align: 'center', color: '#065f46', bg: '#ecfdf5' } },

      A8: { raw: 'Total Organization', style: { bold: true, bg: '#f1f5f9', border: 'all' } },
      B8: { raw: '=SUM(B4:B7)', style: { bold: true, align: 'center', numFmt: 'integer', bg: '#f1f5f9', border: 'all' } },
      C8: { raw: '=SUM(C4:C7)', style: totalCurrencyStyle },
      D8: { raw: '=SUM(D4:D7)', style: totalCurrencyStyle },
      E8: { raw: '=C8-D8', style: totalCurrencyStyle },
      F8: { raw: '=IF(E8>=0, "On Track", "Review")', style: { bold: true, align: 'center', bg: '#dcfce7', color: '#065f46', border: 'all' } },
    },
  };

  const personalBudgetSheet: Worksheet = {
    id: 'sheet_personal_budget',
    name: 'Monthly Budget',
    rowCount: 60,
    colCount: 26,
    colWidths: { 0: 190, 1: 130, 2: 130, 3: 130, 4: 130 },
    rowHeights: { 0: 34, 2: 28 },
    showGridlines: true,
    cells: {
      A1: { raw: 'Personal Cashflow & Savings Planner', style: { bold: true, fontSize: 15 } },
      A3: { raw: 'Category', style: { ...headerStyle, align: 'left' } },
      B3: { raw: 'Planned', style: headerStyle },
      C3: { raw: 'Actual', style: headerStyle },
      D3: { raw: 'Difference', style: headerStyle },
      E3: { raw: '% of Total', style: headerStyle },
      A4: { raw: 'Housing & Utilities' },
      B4: { raw: '2400', style: currencyStyle },
      C4: { raw: '2385', style: currencyStyle },
      D4: { raw: '=B4-C4', style: currencyStyle },
      E4: { raw: '=C4/$C$9', style: percentStyle },
      A5: { raw: 'Groceries & Dining' },
      B5: { raw: '850', style: currencyStyle },
      C5: { raw: '910', style: currencyStyle },
      D5: { raw: '=B5-C5', style: currencyStyle },
      E5: { raw: '=C5/$C$9', style: percentStyle },
      A6: { raw: 'Transportation' },
      B6: { raw: '420', style: currencyStyle },
      C6: { raw: '390', style: currencyStyle },
      D6: { raw: '=B6-C6', style: currencyStyle },
      E6: { raw: '=C6/$C$9', style: percentStyle },
      A7: { raw: 'Index Fund Investing' },
      B7: { raw: '1500', style: currencyStyle },
      C7: { raw: '1650', style: currencyStyle },
      D7: { raw: '=B7-C7', style: currencyStyle },
      E7: { raw: '=C7/$C$9', style: percentStyle },
      A8: { raw: 'Health & Recreation' },
      B8: { raw: '350', style: currencyStyle },
      C8: { raw: '310', style: currencyStyle },
      D8: { raw: '=B8-C8', style: currencyStyle },
      E8: { raw: '=C8/$C$9', style: percentStyle },
      A9: { raw: 'Total Monthly Outflow', style: { bold: true, bg: '#f1f5f9', border: 'all' } },
      B9: { raw: '=SUM(B4:B8)', style: totalCurrencyStyle },
      C9: { raw: '=SUM(C4:C8)', style: totalCurrencyStyle },
      D9: { raw: '=B9-C9', style: totalCurrencyStyle },
      E9: { raw: '=SUM(E4:E8)', style: { ...percentStyle, bold: true, bg: '#f1f5f9', border: 'all' } },
    },
  };

  return [
    {
      key: 'financial-model',
      title: 'FY2026 Financial & Margin Model',
      subtitle: 'Multi-sheet revenue, EBITDA margins, QoQ formulas, and live chart',
      sheets: [financialSummarySheet, deptBudgetSheet],
    },
    {
      key: 'personal-budget',
      title: 'Monthly Cashflow Planner',
      subtitle: 'Planned vs. actual spending with absolute $C$9 percentage shares',
      sheets: [personalBudgetSheet],
    },
    {
      key: 'blank-workbook',
      title: 'Blank Workbook',
      subtitle: 'Fresh grid ready for custom tables, data imports, and formulas',
      sheets: [createBlankSheet('sheet_1', 'Sheet1')],
    },
  ];
}
