'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { resolveImageUrl } from '@/lib/transformers';
import { Product } from '@/types';
import { Plus, Edit, Package, RefreshCw, Trash2, AlertTriangle, Loader2 } from 'lucide-react';

export default function AdminProductsPage() {
  const { products, syncFromBackend, deleteProduct } = usePlatformStore();
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(productToDelete.id);
      showToast(`Product "${productToDelete.name}" has been removed from catalog.`);
      setProductToDelete(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete product', 'error');
    } finally {
      setDeleting(false);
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
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2 rounded transition-colors shadow-xs"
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
          <>
            {/* Desktop Table View (Hidden on mobile) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                    <th className="py-3.5 px-5 font-medium">Product</th>
                    <th className="py-3.5 px-4 font-medium">Category</th>
                    <th className="py-3.5 px-4 font-medium">Packaging</th>
                    <th className="py-3.5 px-4 font-medium">MOQ</th>
                    <th className="py-3.5 px-4 font-medium">Availability</th>
                    <th className="py-3.5 px-4 font-medium">Portal Status</th>
                    <th className="py-3.5 px-5 font-medium text-right">Actions</th>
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
                          <div className="inline-flex items-center gap-3">
                            <Link
                              href={`/admin/products/${p.id}/edit`}
                              className="inline-flex items-center gap-1 text-forest font-medium hover:underline text-[13px]"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(p)}
                              className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-medium hover:underline text-[13px] cursor-pointer"
                              title={`Delete ${p.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View (Visible on mobile screens) */}
            <div className="md:hidden divide-y divide-hairline">
              {products.map((p) => {
                const resolvedImg = resolveImageUrl(p.image);
                return (
                  <div key={p.id} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 rounded bg-offwhite border border-hairline overflow-hidden shrink-0 flex items-center justify-center">
                        {resolvedImg ? (
                          <img
                            src={resolvedImg}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-6 h-6 text-forest/60" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-ink text-[15px] truncate">{p.name}</h4>
                        <p className="text-[12px] text-ink-secondary mt-0.5">{p.category}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <Badge status={p.availability} />
                          <Badge status={p.publishedBuyer ? 'Published' : 'Draft'} />
                        </div>
                      </div>
                    </div>

                    <div className="bg-offwhite/70 p-2.5 rounded text-[12px] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Packaging:</span>
                        <span className="font-medium text-ink">{p.packaging}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">MOQ:</span>
                        <span className="font-medium text-ink">{p.moq}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="flex-1 py-2 text-center text-[12.5px] font-semibold text-forest bg-forest/10 hover:bg-forest/15 border border-forest/20 rounded transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit Product</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setProductToDelete(p)}
                        className="py-2 px-3 text-[12.5px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(productToDelete)}
        onClose={() => !deleting && setProductToDelete(null)}
        title="Delete Produce SKU"
        maxWidth="sm"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-heading font-semibold text-[16px] text-ink">
                Confirm Deletion
              </h4>
              <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-ink font-semibold">&ldquo;{productToDelete?.name}&rdquo;</strong>? This action removes the SKU from the catalog, public website, and authenticated buyer portal.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setProductToDelete(null)}
              className="px-4 py-2 text-[13px] font-medium border border-hairline rounded hover:bg-offwhite text-ink transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-4 py-2 text-[13px] font-medium bg-red-600 hover:bg-red-700 text-white rounded transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Product</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
