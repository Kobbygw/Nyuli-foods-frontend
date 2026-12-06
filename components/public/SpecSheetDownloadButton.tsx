'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { FileDown, Loader2 } from 'lucide-react';

interface SpecSheetDownloadButtonProps {
  productId: string;
  productName: string;
  className?: string;
}

export function SpecSheetDownloadButton({
  productId,
  productName,
  className = '',
}: SpecSheetDownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const slug = productName.replace(/[^A-Za-z0-9\-_]+/g, '_').replace(/^_+|_+$/g, '') || productId;
      await api.products.downloadSpecSheet(productId, `NYULI_Spec_${slug}.pdf`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate PDF right now.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className={
          className ||
          'inline-flex items-center justify-center gap-2 border border-hairline hover:border-forest text-ink hover:text-forest bg-white font-medium text-[13.5px] px-4 py-2.5 rounded transition-colors disabled:opacity-50 cursor-pointer'
        }
      >
        {downloading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <FileDown className="w-4 h-4 text-forest" />
        )}
        <span>{downloading ? 'Generating PDF...' : 'Spec Sheet (PDF)'}</span>
      </button>
      {errorMsg && (
        <span className="text-[11.5px] text-red-700" role="alert">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
