import React, { useMemo, useRef, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { ParsedCreditSlip } from '../utils/parseCreditAdvice';
import { readCreditAdvicePdf } from '../utils/readCreditAdvicePdf';

interface CreditPdfImportProps {
  onApply: (slip: ParsedCreditSlip) => void;
}

const formatAmount = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount);

export const CreditPdfImport: React.FC<CreditPdfImportProps> = ({ onApply }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [slips, setSlips] = useState<ParsedCreditSlip[]>([]);
  const [query, setQuery] = useState('');
  const [activeDoc, setActiveDoc] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return slips;
    return slips.filter((slip) =>
      [slip.fullName, slip.account, slip.docNo, slip.contractId, slip.details, slip.dateDisplay]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [query, slips]);

  const applySlip = (slip: ParsedCreditSlip) => {
    setActiveDoc(slip.docNo);
    setMessage(`Đã điền ${slip.fullName}.`);
    onApply(slip);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setError('');
    setMessage('');
    setSlips([]);
    setActiveDoc('');
    try {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setError('Chỉ nhận file PDF giấy báo có Vietcombank.');
        return;
      }
      const parsed = await readCreditAdvicePdf(await file.arrayBuffer());
      if (!parsed.length) {
        setError('Không thấy giấy báo có trong file này.');
        return;
      }
      setSlips(parsed);
      setQuery('');
      if (parsed.length === 1) {
        applySlip(parsed[0]);
      } else {
        setMessage(`Đã đọc ${parsed.length} giấy báo có. Chọn một dòng để điền.`);
      }
    } catch {
      setError('Không đọc được file PDF.');
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="mb-6 rounded-lg border border-dashed border-blue-300 bg-blue-50 p-3">
      <div className="space-y-2">
        <p className="text-xs font-medium text-blue-900">Có sẵn PDF ngân hàng thì tải lên, khỏi nhập tay.</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          Tải PDF Vietcombank
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => {
            void onFile(event.target.files?.[0]);
          }}
        />
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {message && !error && <p className="mt-2 text-xs text-blue-800">{message}</p>}

      {slips.length > 1 && (
        <div className="mt-3">
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm tên, số chứng từ, mã hợp đồng..."
            className="mb-2 w-full rounded border border-blue-200 bg-white p-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <ul className="max-h-64 overflow-y-auto rounded border border-blue-100 bg-white">
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-xs text-gray-500">Không có giao dịch khớp.</li>
            )}
            {filtered.map((slip) => {
              const selected = slip.docNo === activeDoc && activeDoc !== '';
              return (
                <li key={`${slip.docNo}-${slip.fullName}-${slip.amount}`}>
                  <button
                    type="button"
                    onClick={() => applySlip(slip)}
                    className={`w-full border-b border-blue-50 px-3 py-2 text-left hover:bg-blue-50 ${
                      selected ? 'bg-blue-100' : ''
                    }`}
                  >
                    <span className="block text-sm font-medium text-gray-900">{slip.fullName}</span>
                    <span className="mt-0.5 block text-xs text-gray-600">
                      {formatAmount(slip.amount)} đ · {slip.dateDisplay}
                      {slip.contractId ? ` · ${slip.contractId}` : ''}
                      {slip.docNo ? ` · ${slip.docNo}` : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
