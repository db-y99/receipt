export interface ParsedCreditSlip {
  fullName: string;
  account: string;
  address: string;
  customerId: string;
  bank: string;
  amount: number;
  docNo: string;
  dateIso: string;
  dateDisplay: string;
  details: string;
  contractId: string;
}

const FIELD_LABELS = [
  'Họ tên / A/C Name',
  'Số TK / A/C No',
  'Địa chỉ / Address',
  'MST / Số CMT / ID No',
  'Ngày cấp / Issue Date',
  'Nơi cấp / Issue Place',
  'Tại ngân hàng / With Bank',
  'Số tiền nợ / Debit Amount',
  'Số tiền có / Credit Amount',
  'Số tiền phí / Fee',
  'Loại tiền / Currency',
  'Bằng chữ / In Words',
  'Trong đó VAT / VAT',
  'Tỷ giá / Rate',
  'Nội dung / Details',
  'Ngân hàng gửi / Order Bank',
  'Ngân hàng nhận / Ben Bank',
  'Ngày in / Print Date',
  'Ngày / Date',
  'Số chứng từ / Doc No',
  'Người ra lệnh',
  'Người hưởng',
  'Không phải hóa đơn',
  'CHỨNG TỪ GIAO DỊCH',
  'GIẤY BÁO CÓ',
  'Ghi chú:',
  'Note:',
  'Mã số thuế',
  'Signature Valid',
  'Xác nhận của ngân hàng',
];

function normalizeLine(line: string): string {
  return line.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function isFieldLabel(line: string): boolean {
  return FIELD_LABELS.some((label) => line.startsWith(label));
}

function readValue(lines: string[], index: number): { value: string; next: number } {
  const line = lines[index];
  const colon = line.indexOf(':');
  let value = '';
  let next = index + 1;
  if (colon >= 0) {
    value = line.slice(colon + 1).trim();
  } else if (lines[next]?.startsWith(':')) {
    value = lines[next].slice(1).trim();
    next += 1;
  }
  while (next < lines.length && !isFieldLabel(lines[next])) {
    const extra = lines[next].replace(/^:\s*/, '').trim();
    if (extra) value = `${value} ${extra}`.trim();
    next += 1;
  }
  return { value: value.replace(/\s+/g, ' ').trim(), next };
}

function collect(lines: string[], label: string): string[] {
  const values: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].startsWith(label)) continue;
    const read = readValue(lines, index);
    values.push(read.value);
    index = read.next - 1;
  }
  return values;
}

function parseVnd(raw: string): number {
  const match = raw.match(/(\d{1,3}(?:\.\d{3})*|\d+),\d{2}/);
  if (!match) return 0;
  const value = Number.parseInt(match[1].replace(/\./g, ''), 10);
  return Number.isNaN(value) ? 0 : value;
}

export function parseCreditAdviceLines(rawLines: string[]): ParsedCreditSlip | null {
  const lines = rawLines.map(normalizeLine).filter(Boolean);
  const text = lines.join('\n');
  if (!text.includes('GIẤY BÁO CÓ') && !text.includes('CREDIT ADVICE')) return null;

  const dateMatch = text.match(/Ngày \/ Date\s*:?\s*(\d{2})\/(\d{2})\/(\d{4})/);
  const docMatch = text.match(/Số chứng từ \/ Doc No\s*:?\s*([A-Za-z0-9.]+)/);
  const fullName = collect(lines, 'Họ tên / A/C Name')[0]?.trim() || '';
  const account = collect(lines, 'Số TK / A/C No')[0]?.trim() || '';
  const address = collect(lines, 'Địa chỉ / Address')[0]?.trim() || '';
  const customerId = collect(lines, 'MST / Số CMT / ID No')[0]?.trim() || '';
  const bank = collect(lines, 'Ngân hàng gửi / Order Bank')[0]?.trim() || '';
  const details = collect(lines, 'Nội dung / Details')[0]?.trim() || '';
  const amount =
    parseVnd(collect(lines, 'Số tiền có / Credit Amount')[0] || '') ||
    parseVnd(collect(lines, 'Số tiền nợ / Debit Amount')[0] || '');

  if (!dateMatch || !fullName || amount <= 0) return null;

  const contractMatch = details.match(/\bAP\d{6,}\b/);
  return {
    fullName,
    account,
    address,
    customerId,
    bank,
    amount,
    docNo: docMatch?.[1] || '',
    dateIso: `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`,
    dateDisplay: `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`,
    details,
    contractId: contractMatch?.[0] || '',
  };
}
