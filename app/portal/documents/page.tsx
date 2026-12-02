'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';

function BuyerDocumentsContent({ initialQuery }: { initialQuery: string }) {
  const { documents, buyers, user, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const [search, setSearch] = useState(initialQuery);
  const [docType, setDocType] = useState('ALL');

  const activeBuyerId = user.buyerId || buyers.find((b) => b.email === user.email)?.id;

  const myDocs = useMemo(() => {
    return documents.filter((d) => !activeBuyerId || d.buyerId === activeBuyerId);
  }, [documents, activeBuyerId]);

  const filteredDocs = useMemo(() => {
    return myDocs.filter((d) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        [d.orderId, d.name, d.type, d.certificateNo, d.issuer]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      const matchType = docType === 'ALL' || d.type === docType;

      return matchSearch && matchType;
    });
  }, [myDocs, search, docType]);

  const handleDownload = async (id: string, name: string) => {
    setDownloadingId(id);
    try {
      await api.documents.download(id, name);
      showToast(`Downloaded ${name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to download document.';
      showToast(msg, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading font-semibold text-[22px] text-ink">My Documents</h2>
        <p className="text-[14px] text-ink-secondary mt-0.5">
          Access invoices, shipment documents and certificates associated with your orders.
        </p>
      </div>

      {/* Search & Filters (Exact match from home.html) */}
      <div className="bg-white border border-hairline rounded p-4 flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Order ID or filename..."
          className="input-field sm:w-[240px]"
        />

        <select
          value={docType}
          onChange={(e) => setDocType(e.target.value)}
          className="input-field sm:w-[200px]"
        >
          <option value="ALL">All Document Types</option>
          <option value="Purchase Order">Purchase Order</option>
          <option value="Proforma Invoice">Proforma Invoice</option>
          <option value="Commercial Invoice">Commercial Invoice</option>
          <option value="Packing List">Packing List</option>
          <option value="Phytosanitary Certificate">Phytosanitary Certificate</option>
          <option value="Bill of Lading">Bill of Lading</option>
          <option value="Air Waybill">Air Waybill</option>
          <option value="Other Documents">Other Documents</option>
        </select>
      </div>

      {/* Documents Table */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-hairline">
          {filteredDocs.length === 0 ? (
            <p className="p-8 text-center text-ink-secondary text-[13px]">
              No documents match your current filters.
            </p>
          ) : (
            filteredDocs.map((d) => (
              <div key={d.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink text-[14px]">{d.name}</p>
                    <span className="text-[11.5px] font-medium text-forest bg-sage/60 px-2 py-0.5 rounded inline-block mt-1">
                      {d.type}
                    </span>
                  </div>
                  <span className="text-[11.5px] text-ink-secondary tabular-nums shrink-0">{d.date}</span>
                </div>

                <div className="flex items-center justify-between text-[12px] pt-1 border-t border-hairline/60">
                  <span className="text-ink-secondary">
                    Consignment Ref:{' '}
                    <Link href={`/portal/orders/${d.orderId}`} className="text-forest font-semibold hover:underline">
                      {d.orderId}
                    </Link>
                  </span>
                  <button
                    type="button"
                    disabled={downloadingId === d.id}
                    onClick={() => handleDownload(d.id, d.name)}
                    className="text-forest font-semibold hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {downloadingId === d.id ? 'Downloading...' : 'Download'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                <th className="py-3.5 px-5 font-medium">Document Name</th>
                <th className="py-3.5 px-4 font-medium">Document Type</th>
                <th className="py-3.5 px-4 font-medium">Order ID</th>
                <th className="py-3.5 px-4 font-medium">Date Uploaded</th>
                <th className="py-3.5 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-ink-secondary">
                    No documents match your current filters.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-offwhite/50">
                    <td className="py-3.5 px-5 font-medium text-ink">{d.name}</td>
                    <td className="py-3.5 px-4 text-ink-secondary">{d.type}</td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/portal/orders/${d.orderId}`}
                        className="text-forest font-medium hover:underline"
                      >
                        {d.orderId}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary">{d.date}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={downloadingId === d.id}
                        onClick={() => handleDownload(d.id, d.name)}
                        className="text-forest font-medium hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {downloadingId === d.id ? 'Downloading...' : 'Download'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function BuyerDocumentsWithParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  return <BuyerDocumentsContent key={initialQuery} initialQuery={initialQuery} />;
}

export default function BuyerDocumentsPage() {
  return (
    <Suspense fallback={null}>
      <BuyerDocumentsWithParams />
    </Suspense>
  );
}