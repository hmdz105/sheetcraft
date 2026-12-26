# SheetCraft — Interactive Spreadsheet & Formula Studio

An interactive Excel-style spreadsheet web application featuring a 34-function formula engine, rich cell formatting ribbon, conditional formatting rules & heatmaps, multi-sheet tabs, drag-to-fill series/formulas, live SVG charts, CSV import/export, and optional Google Sign-In workbook persistence.

## Live Deployments

- **GitHub Pages (`github.io`)**: https://hmdz105.github.io/sheetcraft/
- **Google Cloud Run**: https://sheetcraft-bzaqtxsrnq-ue.a.run.app

## Features

- **Formula Engine (`src/engine/formula.ts`)**:
  - 34 built-in Excel functions (`SUM`, `AVERAGE`, `MEDIAN`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `SUMIF`, `COUNTIF`, `AVERAGEIF`, `IF`, `IFS`, `IFERROR`, `AND`, `OR`, `NOT`, `ROUND`, `ROUNDUP`, `ROUNDDOWN`, `ABS`, `SQRT`, `POWER`, `PRODUCT`, `MOD`, `CONCAT`, `UPPER`, `LOWER`, `TRIM`, `LEN`, `LEFT`, `RIGHT`, `MID`, `PMT`, `NPV`, `TODAY`, `YEAR`, `MONTH`, `DAY`).
  - Relative (`B4`), absolute (`$B$4`), range (`B4:E7`), and cross-sheet (`'Department Budget'!C8`) references, circular reference detection (`#CIRC!`), live autocomplete, color-coded referenced cell highlights, and point-and-click cell/range insertion.
- **Formatting & Grid Editing**:
  - Font family, font size, bold/italic/underline/strikethrough, text & fill color palettes, alignment, text wrap, borders, Format Painter, number formatting (`Currency`, `Accounting`, `Percent`, `Integer`, `Decimal`, `Scientific`, `Date`), and decimal precision controls.
  - Resizable columns/rows, drag-to-select ranges, Fill Handle auto-fill, Undo/Redo, right-click row/column context menu, AutoSum (`Σ`), sorting, Find & Replace, and native TSV/CSV paste from Excel or Google Sheets.
- **Charts, Multi-Sheet Tabs & CSV I/O**:
  - Live Bar, Line, and Pie SVG charts, Conditional Formatting rules & heatmaps, multi-sheet tabs, starter templates, and CSV import/export.

## Local Development

```bash
npm install
npm run dev
```

To rebuild the static GitHub Pages bundle in `docs/`:

```bash
npm run build:pages
```
