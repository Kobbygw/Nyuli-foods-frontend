'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { api } from '@/lib/api';
import { getBuyerCapabilities, BuyerTierKey } from '@/lib/buyer-capabilities';
import { formatMoney } from '@/lib/pricing';
import { GHANA_REGIONS } from '@/lib/constants';
import { AccountType, Buyer, BuyerStatus, MarketType } from '@/types';
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  Check,
  X,
  AlertTriangle,
  Loader2,
  Trash2,
  MailCheck,
  MailWarning,
  Pencil,
  FileText,
  Download,
  Save,
} from 'lucide-react';

const TIER_OPTIONS: Array<{
  key: BuyerTierKey;
  label: string;
  buyerType: MarketType;
  accountType: AccountType;
}> = [
  {
    key: 'ghana_individual',
    label: 'Ghana Individual (Domestic · GHS)',
    buyerType: 'domestic',
    accountType: 'individual',
  },
  {
    key: 'ghana_company',
    label: 'Ghana Wholesale Company (Domestic B2B · GHS)',
    buyerType: 'domestic',
    accountType: 'company',
  },
  {
    key: 'international_individual',
    label: 'International Individual (Air Express · USD)',
    buyerType: 'international',
    accountType: 'individual',
  },
  {
    key: 'international_company',
    label: 'Verified International Company (Commercial Export · USD)',
    buyerType: 'international',
    accountType: 'company',
  },
];

export default function AdminBuyerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { buyers, orders, documents, deleteBuyer, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const storeBuyer = buyers.find((b) => b.id === id);
  const [fetchedBuyer, setFetchedBuyer] = useState<Buyer | null>(null);
  const [loading, setLoading] = useState(!storeBuyer);
  const [internalNote, setInternalNote] = useState(storeBuyer?.internalNotes || '');
  const initializedNoteForId = useRef<string | null>(storeBuyer ? storeBuyer.id : null);

  const [modalStatus, setModalStatus] = useState<BuyerStatus | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingBuyer, setDeletingBuyer] = useState(false);
  const [decidingUpgrade, setDecidingUpgrade] = useState<'approve' | 'decline' | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Admin Edit Profile & Tier modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editTier, setEditTier] = useState<BuyerTierKey>('international_company');
  const [editCompany, setEditCompany] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editRegion, setEditRegion] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editDigitalAddress, setEditDigitalAddress] = useState('');
  const [editPort, setEditPort] = useState('');
  const [editWebsite, setEditWebsite] = useState('');

  const buyer = fetchedBuyer?.id === id ? fetchedBuyer : storeBuyer || null;
  usePageTitle(buyer?.company ? `${buyer.company} Profile — Admin` : 'Buyer Profile — Admin');

  // Always fetch fresh buyer details (including live email_verified status) on mount / ID change
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api.buyers
      .get(id)
      .then((b) => {
        if (cancelled || !b) return;
        setFetchedBuyer(b);
        if (initializedNoteForId.current !== b.id) {
          setInternalNote(b.internalNotes || '');
          initializedNoteForId.current = b.id;
        }
        usePlatformStore.setState((state) => ({
          buyers: state.buyers.some((item) => item.id === b.id)
            ? state.buyers.map((item) => (item.id === b.id ? b : item))
            : [...state.buyers, b],
        }));
      })
      .catch(() => {
        if (!cancelled) syncFromBackend();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, syncFromBackend]);

  const caps = useMemo(() => getBuyerCapabilities(buyer), [buyer]);

  const bOrders = useMemo(
    () => (buyer ? orders.filter((o) => o.buyerId === buyer.id) : []),
    [orders, buyer]
  );

  const bDocs = useMemo(() => {
    if (!buyer) return [];
    const orderIds = new Set(bOrders.map((o) => o.id));
    return documents.filter((d) => d.buyerId === buyer.id || (d.orderId && orderIds.has(d.orderId)));
  }, [documents, buyer, bOrders]);

  const financialSummaryByCurrency = useMemo(() => {
    const map: Record<string, { totalAmount: number; totalPaid: number; totalBalance: number }> = {};

    for (const o of bOrders) {
      if ((o.statusLabel || '').trim().toLowerCase() === 'cancelled') continue;
      if (typeof o.totalAmount !== 'number' || Number.isNaN(o.totalAmount)) continue;
      const cur = (o.currency || (o.marketType === 'domestic' ? 'GHS' : 'USD')).toUpperCase();
      if (!map[cur]) {
        map[cur] = { totalAmount: 0, totalPaid: 0, totalBalance: 0 };
      }
      map[cur].totalAmount += o.totalAmount;
      if (typeof o.paidAmount === 'number' && !Number.isNaN(o.paidAmount)) {
        map[cur].totalPaid += o.paidAmount;
      }
      if (typeof o.balanceAmount === 'number' && !Number.isNaN(o.balanceAmount)) {
        map[cur].totalBalance += o.balanceAmount;
      }
    }
    return Object.entries(map).map(([currency, totals]) => ({
      currency: (currency === 'GHS' ? 'GHS' : 'USD') as 'GHS' | 'USD',
      ...totals,
    }));
  }, [bOrders]);

  const openEditModal = () => {
    if (!buyer) return;
    setEditTier(caps.tierKey);
    setEditCompany(buyer.company || '');
    setEditContact(buyer.contact || '');
    setEditPhone(buyer.phone || '');
    setEditCountry(buyer.country || (caps.isDomestic ? 'Ghana' : ''));
    setEditRegion(buyer.region || '');
    setEditCity(buyer.city || '');
    setEditDigitalAddress(buyer.digitalAddress || '');
    setEditPort(buyer.port || '');
    setEditWebsite(buyer.website || '');
    setEditModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    const tierCfg = TIER_OPTIONS.find((t) => t.key === editTier) || TIER_OPTIONS[0];
    const isDomesticEdit = tierCfg.buyerType === 'domestic';
    const isIndividualEdit = tierCfg.accountType === 'individual';

    if (!editContact.trim()) {
      showToast('Contact / Full Name is required.', 'error');
      return;
    }
    if (!isIndividualEdit && !editCompany.trim()) {
      showToast('Company Name is required for business accounts.', 'error');
      return;
    }
    if (!isDomesticEdit && (!editCountry.trim() || editCountry.trim().toLowerCase() === 'ghana')) {
      showToast('Please enter a non-Ghana country for International accounts.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await api.buyers.updateProfile(buyer.id, {
        buyerType: tierCfg.buyerType,
        accountType: tierCfg.accountType,
        company: isIndividualEdit ? editContact.trim() : editCompany.trim(),
        contact: editContact.trim(),
        phone: editPhone.trim(),
        country: isDomesticEdit ? 'Ghana' : editCountry.trim(),
        region: isDomesticEdit ? editRegion.trim() : '',
        city: editCity.trim(),
        digitalAddress: isDomesticEdit ? editDigitalAddress.trim() : '',
        port: editPort.trim(),
        website: isIndividualEdit ? '' : editWebsite.trim(),
      });
      setFetchedBuyer(updated);
      usePlatformStore.setState((state) => ({
        buyers: state.buyers.map((b) => (b.id === updated.id ? updated : b)),
      }));
      showToast(`Profile and account tier updated for ${updated.company}.`);
      setEditModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update buyer profile.';
      showToast(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading && !buyer) {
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
      const updated = await api.buyers.updateStatus(buyer.id, modalStatus, internalNote);
      setFetchedBuyer(updated);
      usePlatformStore.setState((state) => ({
        buyers: state.buyers.map((b) => (b.id === updated.id ? updated : b)),
      }));
      showToast(`Account status updated to "${modalStatus}".`);
      setModalStatus(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update account status.';
      showToast(msg, 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNote = async () => {
    if (!buyer) return;
    setSavingNote(true);
    try {
      const updated = await api.buyers.updateStatus(buyer.id, buyer.status, internalNote);
      setFetchedBuyer(updated);
      setInternalNote(updated.internalNotes || '');
      usePlatformStore.setState((state) => ({
        buyers: state.buyers.map((b) => (b.id === updated.id ? updated : b)),
      }));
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
      setFetchedBuyer(updated);
      await syncFromBackend(true);
      showToast(
        action === 'approve'
          ? `Promoted ${updated.company} to Verified International Company.`
          : 'Upgrade request declined. Buyer has been notified and remains active on their existing tier.'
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

  const handleDownloadDoc = async (docId: string, docName: string) => {
    setDownloadingDocId(docId);
    try {
      await api.documents.download(docId, docName);
      showToast(`Downloaded ${docName}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to download document.';
      showToast(msg, 'error');
    } finally {
      setDownloadingDocId(null);
    }
  };

  const editTierMeta = TIER_OPTIONS.find((t) => t.key === editTier) || TIER_OPTIONS[0];
  const editIsDomestic = editTierMeta.buyerType === 'domestic';
  const editIsIndividual = editTierMeta.accountType === 'individual';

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
        {/* Left Column: KYC Profile + Tier Capabilities + Order History + Documents */}
        <div className="lg:col-span-7 space-y-6">
          {/* Buyer Profile Card */}
          <div className="bg-white border border-hairline rounded p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-4 border-b border-hairline">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-heading font-semibold text-[20px] text-ink">
                    {buyer.company}
                  </h2>
                  <span
                    className={`text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      caps.isDomestic
                        ? 'text-forest bg-sage/70 border-forest/20'
                        : caps.isIndividual
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-offwhite text-ink-secondary border-hairline'
                    }`}
                  >
                    {caps.tierLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap mt-1.5 text-[12.5px] text-ink-secondary">
                  <span className="tabular-nums">Registered {buyer.registeredDate || '—'}</span>
                  <span>&bull;</span>
                  {buyer.emailVerified === true ? (
                    <span className="inline-flex items-center gap-1 text-forest font-medium">
                      <MailCheck className="w-3.5 h-3.5" />
                      <span>Email Verified</span>
                    </span>
                  ) : buyer.emailVerified === false ? (
                    <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
                      <MailWarning className="w-3.5 h-3.5" />
                      <span>Email Unverified</span>
                    </span>
                  ) : (
                    <span className="text-ink-secondary">No Linked Login</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge status={buyer.status} />
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium border border-hairline rounded bg-white hover:bg-offwhite text-ink transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-forest" />
                  <span>Edit Profile &amp; Tier</span>
                </button>
              </div>
            </div>

            <dl className="divide-y divide-hairline text-[13.5px]">
              <div className="py-2.5 grid grid-cols-3 gap-2">
                <dt className="text-ink-secondary">
                  {caps.isIndividual ? 'Full Name' : 'Contact Person'}
                </dt>
                <dd className="col-span-2 font-medium text-ink">{buyer.contact || '—'}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3 gap-2">
                <dt className="text-ink-secondary">
                  {caps.isIndividual ? 'Email Address' : 'Business Email'}
                </dt>
                <dd className="col-span-2 text-ink break-all">{buyer.email || '—'}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3 gap-2">
                <dt className="text-ink-secondary">Phone / WhatsApp</dt>
                <dd className="col-span-2 text-ink tabular-nums">{buyer.phone || '—'}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3 gap-2">
                <dt className="text-ink-secondary">Country</dt>
                <dd className="col-span-2 text-ink">{buyer.country || '—'}</dd>
              </div>

              {caps.isDomestic && (
                <>
                  <div className="py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-ink-secondary">Ghana Region</dt>
                    <dd className="col-span-2 text-ink">
                      {buyer.region ? `${buyer.region} Region` : '—'}
                    </dd>
                  </div>
                  <div className="py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-ink-secondary">City / Town</dt>
                    <dd className="col-span-2 text-ink">{buyer.city || '—'}</dd>
                  </div>
                  <div className="py-2.5 grid grid-cols-3 gap-2">
                    <dt className="text-ink-secondary">GhanaPost Digital GPS</dt>
                    <dd className="col-span-2 text-forest font-mono font-medium">
                      {buyer.digitalAddress || '—'}
                    </dd>
                  </div>
                </>
              )}

              {caps.isDomestic && !caps.isIndividual && (
                <div className="py-2.5 grid grid-cols-3 gap-2">
                  <dt className="text-ink-secondary">Distribution Hub</dt>
                  <dd className="col-span-2 text-ink font-medium">{buyer.port || '—'}</dd>
                </div>
              )}

              {!caps.isDomestic && caps.isIndividual && (
                <div className="py-2.5 grid grid-cols-3 gap-2">
                  <dt className="text-ink-secondary">Delivery City / Address</dt>
                  <dd className="col-span-2 text-ink font-medium">
                    {buyer.city || buyer.port || '—'}
                  </dd>
                </div>
              )}

              {!caps.isDomestic && !caps.isIndividual && (
                <div className="py-2.5 grid grid-cols-3 gap-2">
                  <dt className="text-ink-secondary">Destination Port</dt>
                  <dd className="col-span-2 text-ink font-medium">{buyer.port || '—'}</dd>
                </div>
              )}

              {!caps.isIndividual && (
                <div className="py-2.5 grid grid-cols-3 gap-2">
                  <dt className="text-ink-secondary">Business Website</dt>
                  <dd className="col-span-2 text-ink truncate">
                    {buyer.website && /^https?:\/\//i.test(buyer.website.trim()) ? (
                      <a
                        href={buyer.website.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-forest hover:underline"
                      >
                        {buyer.website.trim()}
                      </a>
                    ) : buyer.website ? (
                      <span className="text-ink-secondary">{buyer.website}</span>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Account Tier & Entitlements Summary */}
          <div className="bg-white border border-hairline rounded p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Tier Entitlements &amp; Ordering Rules
              </h3>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
                {caps.currency}
              </span>
            </div>
            <p className="text-[13px] text-ink-secondary leading-relaxed">{caps.tierSummary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-[12.5px]">
              <div className="bg-offwhite border border-hairline rounded p-3">
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Currency</p>
                <p className="font-semibold text-ink mt-0.5">{caps.currencyLabel}</p>
              </div>
              <div className="bg-offwhite border border-hairline rounded p-3">
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Volume Rule</p>
                <p className="font-semibold text-ink mt-0.5 tabular-nums">
                  {caps.maxCartonQty
                    ? `${caps.minCartonQty}–${caps.maxCartonQty} cartons`
                    : `Min ${caps.minCartonQty} carton${caps.minCartonQty === 1 ? '' : 's'}`}
                </p>
              </div>
              <div className="bg-offwhite border border-hairline rounded p-3">
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Logistics</p>
                <p className="font-semibold text-ink mt-0.5">
                  {caps.isDomestic
                    ? 'Ghana Cold Road'
                    : caps.canUseSeaFreight
                    ? 'Ocean & Air Freight'
                    : 'Air Express Parcel'}
                </p>
              </div>
              <div className="bg-offwhite border border-hairline rounded p-3">
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">
                  Proforma / PO
                </p>
                <p className="font-semibold text-ink mt-0.5">
                  {caps.canUseCommercialTerms ? 'Enabled (B2B)' : 'Upfront Retail'}
                </p>
              </div>
            </div>
          </div>

          {/* Buyer Order History + Financial Summary */}
          <div className="bg-white border border-hairline rounded p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Order History ({bOrders.length})
              </h3>
              <Link
                href={`/admin/orders?q=${encodeURIComponent(buyer.company)}`}
                className="text-[12.5px] font-medium text-forest hover:underline"
              >
                View in Orders &rarr;
              </Link>
            </div>

            {bOrders.length > 0 && financialSummaryByCurrency.length > 0 && (
              <div className="space-y-2.5">
                {financialSummaryByCurrency.map((summary) => (
                  <div key={summary.currency} className="grid grid-cols-3 gap-3 text-[12.5px]">
                    <div className="bg-offwhite border border-hairline rounded p-3">
                      <p className="text-[11px] uppercase tracking-wider text-ink-secondary">
                        Total Ordered ({summary.currency})
                      </p>
                      <p className="font-semibold text-ink mt-0.5 tabular-nums">
                        {formatMoney(summary.totalAmount, summary.currency)}
                      </p>
                    </div>
                    <div className="bg-offwhite border border-hairline rounded p-3">
                      <p className="text-[11px] uppercase tracking-wider text-ink-secondary">
                        Recorded Paid ({summary.currency})
                      </p>
                      <p className="font-semibold text-forest mt-0.5 tabular-nums">
                        {formatMoney(summary.totalPaid, summary.currency)}
                      </p>
                    </div>
                    <div className="bg-offwhite border border-hairline rounded p-3">
                      <p className="text-[11px] uppercase tracking-wider text-ink-secondary">
                        Balance Due ({summary.currency})
                      </p>
                      <p className="font-semibold text-ink mt-0.5 tabular-nums">
                        {formatMoney(summary.totalBalance, summary.currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {bOrders.length === 0 ? (
              <p className="text-[13.5px] text-ink-secondary py-2">
                No orders placed by this buyer account yet.
              </p>
            ) : (
              <div className="divide-y divide-hairline text-[13.5px]">
                {bOrders.map((o) => (
                  <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-medium text-forest hover:underline tabular-nums"
                      >
                        {o.id}
                      </Link>
                      <p className="text-[12px] text-ink-secondary truncate">
                        {o.product} &bull; {o.quantity} &bull; {o.orderTotal || '—'} &bull;{' '}
                        {o.orderDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge status={o.paymentStatus} />
                      <Badge status={o.statusLabel} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Buyer Documents & Vault Records */}
          <div className="bg-white border border-hairline rounded p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Buyer Documents ({bDocs.length})
              </h3>
            </div>
            {bDocs.length === 0 ? (
              <p className="text-[13.5px] text-ink-secondary py-1">
                No trade, receipt, or compliance documents have been uploaded for this account yet.
              </p>
            ) : (
              <div className="divide-y divide-hairline text-[13.5px]">
                {bDocs.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">
                        {d.type}{' '}
                        {d.orderId && (
                          <span className="text-[11.5px] font-normal text-ink-secondary">
                            ({d.orderId})
                          </span>
                        )}
                      </p>
                      <p className="text-[12px] text-ink-secondary truncate tabular-nums">
                        {d.name} &bull; {d.size || 'File'} &bull; {d.date}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingDocId === d.id}
                      onClick={() => handleDownloadDoc(d.id, d.name)}
                      className="inline-flex items-center gap-1 text-forest font-medium text-[12.5px] hover:underline shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingDocId === d.id ? 'Downloading...' : 'Download'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Upgrade Review + Account Status Actions + Internal Notes */}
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
                This buyer requested an upgrade to a{' '}
                <strong className="text-ink">Verified International Company</strong> account:
              </p>
              <div className="bg-white/90 border border-gold/30 rounded p-3 text-[12.5px] space-y-1">
                <p>
                  <span className="text-ink-secondary">Company:</span>{' '}
                  <strong className="text-ink">{buyer.pendingUpgradeCompany || '—'}</strong>
                </p>
                <p>
                  <span className="text-ink-secondary">Destination Country:</span>{' '}
                  <span className="text-ink font-medium">
                    {buyer.pendingUpgradeCountry || '—'}
                  </span>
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
              Sensitive account actions require administrative confirmation and sync login access.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {buyer.status !== 'Active' && (
                <button
                  type="button"
                  onClick={() => setModalStatus('Active')}
                  className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Approve &amp; Activate</span>
                </button>
              )}

              {buyer.status === 'Pending Admin Approval' && (
                <button
                  type="button"
                  onClick={() => setModalStatus('Rejected')}
                  className="border border-red-200 text-red-700 hover:bg-red-50 text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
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
              placeholder="Record payment terms, verification notes, or trade desk correspondence..."
            />
            <button
              type="button"
              disabled={savingNote}
              onClick={handleSaveNote}
              className="border border-forest text-forest hover:bg-forest hover:text-white text-[13px] font-medium px-4 py-1.5 rounded transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {savingNote && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{savingNote ? 'Saving...' : 'Save Internal Note'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Edit Profile & Account Tier Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => !savingProfile && setEditModalOpen(false)}
        title="Edit Buyer Profile & Account Tier"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Account Tier *
            </label>
            <select
              value={editTier}
              onChange={(e) => {
                const next = e.target.value as BuyerTierKey;
                setEditTier(next);
                if (next === 'ghana_individual' || next === 'ghana_company') {
                  setEditCountry('Ghana');
                } else if (editCountry.trim().toLowerCase() === 'ghana') {
                  setEditCountry('');
                }
              }}
              className="input-field w-full"
            >
              {TIER_OPTIONS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {!editIsIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className="input-field w-full"
                />
              </div>
            )}

            <div className={editIsIndividual ? 'sm:col-span-2' : ''}>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                {editIsIndividual ? 'Full Name *' : 'Contact Person *'}
              </label>
              <input
                type="text"
                required
                value={editContact}
                onChange={(e) => setEditContact(e.target.value)}
                className="input-field w-full"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Phone / WhatsApp
              </label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="input-field w-full"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Country *
              </label>
              <input
                type="text"
                required
                disabled={editIsDomestic}
                value={editIsDomestic ? 'Ghana' : editCountry}
                onChange={(e) => setEditCountry(e.target.value)}
                placeholder="e.g. United Kingdom, Netherlands, USA"
                className="input-field w-full disabled:bg-offwhite disabled:text-ink-secondary"
              />
            </div>
          </div>

          {editIsDomestic ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Ghana Region
                </label>
                <select
                  value={editRegion}
                  onChange={(e) => setEditRegion(e.target.value)}
                  className="input-field w-full"
                >
                  <option value="">Select region...</option>
                  {GHANA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} Region
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  City / Town
                </label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="input-field w-full"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  GhanaPost GPS
                </label>
                <input
                  type="text"
                  value={editDigitalAddress}
                  onChange={(e) => setEditDigitalAddress(e.target.value)}
                  placeholder="e.g. AK-039-5028"
                  className="input-field w-full"
                />
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {editIsDomestic && !editIsIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Distribution Hub
                </label>
                <input
                  type="text"
                  value={editPort}
                  onChange={(e) => setEditPort(e.target.value)}
                  className="input-field w-full"
                />
              </div>
            )}

            {!editIsDomestic && editIsIndividual && (
              <div className="sm:col-span-2">
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Delivery City / Street Address
                </label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="input-field w-full"
                />
              </div>
            )}

            {!editIsDomestic && !editIsIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Destination Port
                </label>
                <input
                  type="text"
                  value={editPort}
                  onChange={(e) => setEditPort(e.target.value)}
                  className="input-field w-full"
                />
              </div>
            )}

            {!editIsIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Business Website
                </label>
                <input
                  type="text"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  placeholder="https://"
                  className="input-field w-full"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
            <button
              type="button"
              disabled={savingProfile}
              onClick={() => setEditModalOpen(false)}
              className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {savingProfile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Status Transition Confirmation Modal */}
      <Modal
        isOpen={modalStatus !== null}
        onClose={() => setModalStatus(null)}
        title="Confirm Account Status Transition"
      >
        <p className="text-[14px] text-ink-secondary leading-relaxed mb-6">
          Are you sure you want to transition{' '}
          <strong className="text-ink">{buyer.company}</strong> to status{' '}
          <strong className="text-forest">{modalStatus}</strong>?
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            disabled={updatingStatus}
            onClick={() => setModalStatus(null)}
            className="border border-hairline px-4 py-2 rounded text-[13.5px] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={updatingStatus}
            onClick={handleConfirmStatus}
            className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13.5px] font-medium disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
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
                This permanently removes <strong className="text-ink">{buyer.company}</strong> (
                {buyer.email}) and revokes their portal login.
                {bOrders.length > 0 && (
                  <>
                    {' '}
                    It will also delete{' '}
                    <strong className="text-red-700">
                      {bOrders.length} associated order{bOrders.length === 1 ? '' : 's'}
                    </strong>{' '}
                    and linked trade documents.
                  </>
                )}
              </p>
              <p className="text-[12px] text-red-700 font-medium">This action cannot be undone.</p>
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
