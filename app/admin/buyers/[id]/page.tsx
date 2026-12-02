'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { api } from '@/lib/api';
import { Buyer, BuyerStatus } from '@/types';
import { ArrowLeft, Building2, ShieldCheck, Lock, Check, X, AlertTriangle, Loader2, Trash2 } from 'lucide-react';

export default function AdminBuyerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { buyers, orders, setBuyerStatus, saveBuyerInternalNote, deleteBuyer, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const storeBuyer = buyers.find((b) => b.id === id);
  const [liveBuyer, setLiveBuyer] = useState<Buyer | null>(storeBuyer || null);
  usePageTitle(liveBuyer?.company ? `${liveBuyer.company} Profile — Admin` : 'Buyer Profile — Admin');
  const [loading, setLoading] = useState(!storeBuyer);
  const [internalNote, setInternalNote] = useState(storeBuyer?.internalNotes || '');
  const [modalStatus, setModalStatus] = useState<BuyerStatus | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingBuyer, setDeletingBuyer] = useState(false);
  const [decidingUpgrade, setDecidingUpgrade] = useState<'approve' | 'decline' | null>(null);

  useEffect(() => {
    if (storeBuyer) {
      setLiveBuyer(storeBuyer);
      setInternalNote(storeBuyer.internalNotes || '');
      setLoading(false);
    } else if (id) {
      setLoading(true);
      api.buyers
        .get(id)
        .then((b) => {
          if (b) {
            setLiveBuyer(b);
            setInternalNote(b.internalNotes || '');
          }
        })
        .catch(() => {
          // If direct fetch failed, try synchronizing the store
          syncFromBackend().finally(() => setLoading(false));
        })
        .finally(() => setLoading(false));
    }
  }, [id, storeBuyer, syncFromBackend]);

  const buyer = liveBuyer || storeBuyer;
  const bOrders = orders.filter((o) => o.buyerId === buyer?.id);

  if (loading) {
    return (
      <div className="bg-white border border-hairline rounded p-16 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-forest mx-auto mb-2" />
        <p className="text-[14px] text-ink-secondary">Loading buyer KYC profile...</p>
      </div>
    );
  }

  if (!buyer) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center">
        <p className="text-[16px] font-semibold text-ink mb-2">Buyer Account Not Found</p>
        <p className="text-[13px] text-ink-secondary mb-4">
          No buyer profile matching ID &ldquo;{id}&rdquo; was found in the trade directory.
        </p>
        <Link href="/admin/buyers" className="text-forest hover:underline text-[13.5px]">
          &larr; Return to Buyer Directory
        </Link>
      </div>
    );
  }

  const handleConfirmStatus = async () => {
    if (!modalStatus || !buyer) return;
    setUpdatingStatus(true);
    try {
      await api.buyers.updateStatus(buyer.id, modalStatus, internalNote);
      setBuyerStatus(buyer.id, modalStatus);
      setLiveBuyer({ ...buyer, status: modalStatus });
      showToast(`Account status updated to "${modalStatus}".`);
      setModalStatus(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to update account status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNote = async () => {
    if (!buyer) return;
    setSavingNote(true);
    try {
      await api.buyers.updateStatus(buyer.id, buyer.status, internalNote);
      saveBuyerInternalNote(buyer.id, internalNote);
      setLiveBuyer({ ...buyer, internalNotes: internalNote });
      showToast('Internal operations note saved to database.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save internal note.';
      showToast(msg, 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleUpgradeDecision = async (action: 'approve' | 'decline') => {
    if (!buyer) return;
    setDecidingUpgrade(action);
    try {
      const updated = await api.buyers.decideUpgrade(buyer.id, action, internalNote);
      setLiveBuyer(updated);
      await syncFromBackend();
      showToast(
        action === 'approve'
          ? `Promoted ${updated.company} to Verified International Company!`
          : 'Upgrade request declined. Buyer remains active on their existing tier.'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to process upgrade decision.';
      showToast(msg, 'error');
    } finally {
      setDecidingUpgrade(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!buyer) return;
    setDeletingBuyer(true);
    try {
      await deleteBuyer(buyer.id);
      showToast(`Buyer "${buyer.company}" and linked login credentials have been permanently deleted.`);
      setDeleteModalOpen(false);
      router.push('/admin/buyers');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete buyer account.';
      showToast(msg, 'error');
    } finally {
      setDeletingBuyer(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/admin/buyers"
        className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Buyer Directory</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: KYC Profile + Order History */}
        <div className="lg:col-span-7 space-y-6">
          {/* Corporate Profile Card */}
          <div className="bg-white border border-hairline rounded p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-hairline">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-heading font-semibold text-[20px] text-ink">{buyer.company}</h2>
                  <span
                    className={`text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      buyer.accountType === 'individual'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-offwhite text-ink-secondary border-hairline'
                    }`}
                  >
                    {buyer.accountType === 'individual' ? 'Individual' : 'Company'}
                  </span>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-2 py-0.5 rounded">
                    {buyer.buyerType === 'domestic' || buyer.country === 'Ghana' ? 'Ghana Domestic' : 'International'}
                  </span>
                </div>
                <p className="text-[13px] text-ink-secondary tabular-nums mt-0.5">
                  Registered {buyer.registeredDate}
                </p>
              </div>
              <Badge status={buyer.status} />
            </div>

            <dl className="divide-y divide-hairline text-[13.5px]">
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Contact Person</dt>
                <dd className="col-span-2 font-medium text-ink">{buyer.contact}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Business Email</dt>
                <dd className="col-span-2 text-ink">{buyer.email}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Phone / WhatsApp</dt>
                <dd className="col-span-2 text-ink tabular-nums">{buyer.phone}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Country</dt>
                <dd className="col-span-2 text-ink">{buyer.country}</dd>
              </div>

              {buyer.region && (
                <div className="py-2.5 grid grid-cols-3">
                  <dt className="text-ink-secondary">Ghana Region</dt>
                  <dd className="col-span-2 text-ink">{buyer.region} Region</dd>
                </div>
              )}

              {buyer.city && (
                <div className="py-2.5 grid grid-cols-3">
                  <dt className="text-ink-secondary">City / Town</dt>
                  <dd className="col-span-2 text-ink">{buyer.city}</dd>
                </div>
              )}

              {buyer.digitalAddress && (
                <div className="py-2.5 grid grid-cols-3">
                  <dt className="text-ink-secondary">GhanaPost Digital Address</dt>
                  <dd className="col-span-2 text-forest font-mono font-medium">{buyer.digitalAddress}</dd>
                </div>
              )}

              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">
                  {buyer.buyerType === 'domestic' || buyer.country === 'Ghana' ? 'Distribution Hub' : 'Destination Port'}
                </dt>
                <dd className="col-span-2 text-ink font-medium">{buyer.port || 'Accra Central Cold Hub'}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Business Website</dt>
                <dd className="col-span-2 text-ink truncate">
                  {buyer.website ? (
                    <a
                      href={buyer.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-forest hover:underline"
                    >
                      {buyer.website}
                    </a>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Buyer Order History */}
          <div className="bg-white border border-hairline rounded p-6">
            <h3 className="font-heading font-semibold text-[15.5px] text-ink mb-3">
              Order History ({bOrders.length})
            </h3>
            {bOrders.length === 0 ? (
              <p className="text-[13.5px] text-ink-secondary py-3">
                No orders placed by this buyer account yet.
              </p>
            ) : (
              <div className="divide-y divide-hairline text-[13.5px]">
                {bOrders.map((o) => (
                  <div key={o.id} className="py-3 flex items-center justify-between">
                    <div>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-medium text-forest hover:underline tabular-nums"
                      >
                        {o.id}
                      </Link>
                      <p className="text-[12px] text-ink-secondary">
                        {o.product} · {o.quantity} · {o.orderDate}
                      </p>
                    </div>
                    <Badge status={o.statusLabel} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Account Status Actions & Internal Notes */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Tier Upgrade Request Review Card */}
          {buyer.pendingUpgradeType && (
            <div className="bg-gold-soft/60 border border-gold/50 rounded p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#7A5908]" />
                <h3 className="font-heading font-semibold text-[15px] text-ink">
                  Pending Export Company Upgrade
                </h3>
              </div>
              <p className="text-[12.5px] text-ink-secondary leading-relaxed">
                This buyer requested an upgrade to a <strong className="text-ink">Verified International Company</strong> account:
              </p>
              <div className="bg-white/90 border border-gold/30 rounded p-3 text-[12.5px] space-y-1">
                <p>
                  <span className="text-ink-secondary">Company:</span>{' '}
                  <strong className="text-ink">{buyer.pendingUpgradeCompany || '—'}</strong>
                </p>
                <p>
                  <span className="text-ink-secondary">Destination Country:</span>{' '}
                  <span className="text-ink font-medium">{buyer.pendingUpgradeCountry || '—'}</span>
                </p>
                <p>
                  <span className="text-ink-secondary">Destination Port:</span>{' '}
                  <span className="text-ink font-medium">{buyer.pendingUpgradePort || '—'}</span>
                </p>
                {buyer.pendingUpgradeWebsite && (
                  <p>
                    <span className="text-ink-secondary">Website:</span>{' '}
                    <span className="text-forest">{buyer.pendingUpgradeWebsite}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={decidingUpgrade !== null}
                  onClick={() => handleUpgradeDecision('approve')}
                  className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-3.5 py-2 rounded inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {decidingUpgrade === 'approve' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Approve Export Company</span>
                </button>
                <button
                  type="button"
                  disabled={decidingUpgrade !== null}
                  onClick={() => handleUpgradeDecision('decline')}
                  className="border border-red-200 bg-white text-red-700 hover:bg-red-50 text-[12.5px] font-medium px-3.5 py-2 rounded inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {decidingUpgrade === 'decline' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  <span>Decline</span>
                </button>
              </div>
            </div>
          )}

          {/* Account Status Control */}
          <div className="bg-white border border-hairline rounded p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Account Status Control
              </h3>
            </div>
            <p className="text-[13px] text-ink-secondary">
              Sensitive account actions require administrative confirmation.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {buyer.status !== 'Active' && (
                <button
                  type="button"
                  onClick={() => setModalStatus('Active')}
                  className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Approve &amp; Activate</span>
                </button>
              )}

              {buyer.status === 'Pending Admin Approval' && (
                <button
                  type="button"
                  onClick={() => setModalStatus('Rejected')}
                  className="border border-red-200 text-red-700 hover:bg-red-50 text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Reject Application</span>
                </button>
              )}

              {buyer.status === 'Active' && (
                <button
                  type="button"
                  onClick={() => setModalStatus('Suspended')}
                  className="border border-red-200 text-red-700 hover:bg-red-50 text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Suspend Account</span>
                </button>
              )}
            </div>

            <div className="pt-4 mt-2 border-t border-hairline flex items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-semibold text-red-700">Permanent Removal</p>
                <p className="text-[11.5px] text-ink-secondary">
                  Deletes this buyer profile, login credentials, and any linked orders or documents.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="shrink-0 border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Buyer</span>
              </button>
            </div>
          </div>

          {/* Internal Operations Notes */}
          <div className="bg-white border border-hairline rounded p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-ink-secondary" />
                <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                  Internal Operations Notes
                </h3>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-offwhite border border-hairline px-2 py-0.5 rounded text-ink-secondary">
                Admin Only
              </span>
            </div>
            <p className="text-[12px] text-ink-secondary mb-3">
              Confidential trade desk notes. These are never visible to the buyer.
            </p>
            <textarea
              rows={4}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              className="input-field mb-3"
              placeholder="Record payment terms, credit limits, or broker correspondence..."
            />
            <button
              type="button"
              disabled={savingNote}
              onClick={handleSaveNote}
              className="border border-forest text-forest hover:bg-forest hover:text-white text-[13px] font-medium px-4 py-1.5 rounded transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {savingNote && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{savingNote ? 'Saving...' : 'Save Internal Note'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={modalStatus !== null}
        onClose={() => setModalStatus(null)}
        title="Confirm Account Status Transition"
      >
        <p className="text-[14px] text-ink-secondary leading-relaxed mb-6">
          Are you sure you want to transition <strong className="text-ink">{buyer.company}</strong> to status <strong className="text-forest">{modalStatus}</strong>?
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            disabled={updatingStatus}
            onClick={() => setModalStatus(null)}
            className="border border-hairline px-4 py-2 rounded text-[13.5px] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={updatingStatus}
            onClick={handleConfirmStatus}
            className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13.5px] font-medium disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {updatingStatus && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{updatingStatus ? 'Updating...' : 'Confirm Transition'}</span>
          </button>
        </div>
      </Modal>

      {/* Delete Buyer Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => !deletingBuyer && setDeleteModalOpen(false)}
        title="Permanently Delete Buyer Account"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-heading font-semibold text-[15.5px] text-ink">
                Delete {buyer.company}?
              </h4>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                This permanently removes <strong className="text-ink">{buyer.company}</strong> ({buyer.email}) and revokes their portal login.
                {bOrders.length > 0 && (
                  <>
                    {' '}
                    It will also delete <strong className="text-red-700">{bOrders.length} associated order{bOrders.length === 1 ? '' : 's'}</strong> and linked trade documents.
                  </>
                )}
              </p>
              <p className="text-[12px] text-red-700 font-medium">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={deletingBuyer}
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium border border-hairline rounded hover:bg-offwhite text-ink transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingBuyer}
              onClick={handleConfirmDelete}
              className="px-4 py-2 text-[13px] font-medium bg-red-600 hover:bg-red-700 text-white rounded transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {deletingBuyer ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Permanently Delete</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
