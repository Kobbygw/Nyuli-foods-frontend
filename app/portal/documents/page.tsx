'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';

export default function BuyerDocumentsPage() {
  const { documents, user, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const [search, setSearch] = useState('');
  const [docType, setDocType] = useState('ALL');

  const myDocs = useMemo(() => {
    return documents.filter((d) => d.buyerId === user.buyerId);
  }, [documents, user.buyerId]);

  const filteredDocs = useMemo(() => {
    return myDocs.filter((d) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || d.orderId.toLowerCase().includes(q) || d.name.toLowerCase().includes(q);
      const matchType = docType === 'ALL' || d.type === docType;

      return matchSearch && matchType;
    });
  }, [myDocs, search, docType]);

  const handleDownload = (name: string) => {
    showToast(`Downloading ${name}...`);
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
          <option value="Proforma Invoice">Proforma Invoice</option>
          <option value="Commercial Invoice">Commercial Invoice</option>
          <option value="Packing List">Packing List</option>
          <option value="Phytosanitary Certificate">Phytosanitary Certificate</option>
          <option value="Bill of Lading">Bill of Lading</option>
        </select>
      </div>

      {/* Documents Table */}
      <div className="bg-white border border-hairline rounded overflow-hidden">
        <div className="overflow-x-auto">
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
                        onClick={() => handleDownload(d.name)}
                        className="text-forest font-medium hover:underline"
                      >
                        Download PDF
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