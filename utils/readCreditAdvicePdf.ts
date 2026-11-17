import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ParsedCreditSlip, parseCreditAdviceLines } from './parseCreditAdvice';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

const COLUMN_SPLIT = 290;

interface Glyph {
  str: string;
  x: number;
  y: number;
}

function isTextGlyph(item: unknown): item is { str: string; transform: number[] } {
  return !!item && typeof item === 'object' && 'str' in item && 'transform' in item;
}

function glyphsToLines(glyphs: Glyph[]): string[] {
  const sorted = [...glyphs].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 1.5) return b.y - a.y;
    return a.x - b.x;
  });
  const rows: Glyph[][] = [];
  for (const glyph of sorted) {
    const row = rows[rows.length - 1];
    if (!row || Math.abs(row[0].y - glyph.y) > 1.5) {
      rows.push([glyph]);
    } else {
      row.push(glyph);
    }
  }
  const lines: string[] = [];
  const join = (group: Glyph[]) => group.map((glyph) => glyph.str).join(' ').replace(/\s+/g, ' ').trim();
  for (const row of rows) {
    const left = join(row.filter((glyph) => glyph.x < COLUMN_SPLIT));
    const right = join(row.filter((glyph) => glyph.x >= COLUMN_SPLIT));
    if (left) lines.push(left);
    if (right) lines.push(right);
  }
  return lines;
}

export async function readCreditAdvicePdf(data: ArrayBuffer): Promise<ParsedCreditSlip[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise;
  const slips: ParsedCreditSlip[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      const glyphs: Glyph[] = [];
      for (const item of content.items) {
        if (!isTextGlyph(item) || !item.str.trim()) continue;
        glyphs.push({
          str: item.str,
          x: item.transform[4] ?? 0,
          y: item.transform[5] ?? 0,
        });
      }
      const slip = parseCreditAdviceLines(glyphsToLines(glyphs));
      if (slip) slips.push(slip);
    }
  } finally {
    await doc.destroy();
  }
  return slips;
}
