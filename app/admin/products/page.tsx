'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { resolveImageUrl, DEFAULT_PRODUCT_IMAGE } from '@/lib/transformers';
import { Plus, Edit, Package, RefreshCw } from 'lucide-react';

export default function AdminProductsPage() {
  const { products, syncFromBackend } = usePlatformStore();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    syncFromBackend().catch(() => {});
  }, [syncFromBackend]);

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      await syncFromBackend();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            Product &amp; Catalog Manager
          </h2>
          <p className="text-[14px] text-ink-secondary">
            Manage Ghanaian agricultural produce, availability states, and portal publication status.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="border border-hairline bg-white hover:border-forest text-ink text-[12.5px] font-medium px-3 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Refresh product catalog"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync'}</span>
          </button>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2 rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      <div className="bg-white border border-hairline rounded overflow-hidden">
        {products.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-sage/60 text-forest mx-auto flex items-center justify-center mb-3">
              <Package className="w-6 h-6 stroke-[1.8]" />
            </div>
            <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
              No Produce Commodities Cataloged Yet
            </h3>
            <p className="text-[13px] text-ink-secondary max-w-[440px] mx-auto mb-5">
              Create your first export agricultural SKU with technical specifications, packaging options, and export presentation imagery.
            </p>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Produce SKU</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-3.5 px-5 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Packaging</th>
                  <th className="py-3.5 px-4 font-medium">MOQ</th>
                  <th className="py-3.5 px-4 font-medium">Availability</th>
                  <th className="py-3.5 px-4 font-medium">Portal Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {products.map((p) => {
                  const resolvedImg = resolveImageUrl(p.image);
                  return (
                    <tr key={p.id} className="hover:bg-offwhite/50 transition-colors">
                      <td className="py-3.5 px-5 flex items-center gap-3">
                        <div className="w-11 h-11 rounded bg-offwhite border border-hairline overflow-hidden shrink-0 flex items-center justify-center">
                          {resolvedImg ? (
                            <img
                              src={resolvedImg}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                              }}
                            />
                          ) : (
                            <Package className="w-5 h-5 text-forest/60" />
                          )}
                        </div>
                        <span className="font-medium text-ink">{p.name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary">{p.category}</td>
                      <td className="py-3.5 px-4 text-ink-secondary">{p.packaging}</td>
                      <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{p.moq}</td>
                      <td className="py-3.5 px-4">
                        <Badge status={p.availability} />
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge status={p.publishedBuyer ? 'Published' : 'Draft'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="inline-flex items-center gap-1 text-forest font-medium hover:underline text-[13px]"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
