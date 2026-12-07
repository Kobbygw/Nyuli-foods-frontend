'use client';

import React, { useState, useEffect } from 'react';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
import { PORTS_OF_DESTINATION, GHANA_REGIONS, GHANA_MAJOR_CITIES } from '@/lib/constants';
import { performLogout } from '@/lib/auth';
import {
  Building2,
  Ship,
  Bell,
  Shield,
  LogOut,
  Loader2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  Truck,
  Plane,
  Save,
  ArrowUpRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { DeliveryBranch } from '@/types';

export default function BuyerSettingsPage() {
  const { user, buyers, updateBuyerProfile, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [loggingOut, setLoggingOut] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFulfillment, setSavingFulfillment] = useState(false);

  // Active buyer profile strictly scoped to the authenticated buyer (never falls back to another buyer)
  const buyer = buyers.find(
    (b) =>
      (user.buyerId && b.id === user.buyerId) ||
      (user.role === 'buyer' && user.email && b.email.toLowerCase() === user.email.toLowerCase())
  );
  const caps = getBuyerCapabilities(buyer);
  const isDomestic = caps.isDomestic;
  const isIndividual = caps.isIndividual;

  // Account Upgrade Modal State
  const [upgradeTarget, setUpgradeTarget] = useState<
    'ghana_company' | 'international_company' | null
  >(null);
  const [upgradeCompany, setUpgradeCompany] = useState('');
  const [upgradeCountry, setUpgradeCountry] = useState('');
  const [upgradePort, setUpgradePort] = useState<string>(PORTS_OF_DESTINATION[0]);
  const [upgradeWebsite, setUpgradeWebsite] = useState('');
  const [submittingUpgrade, setSubmittingUpgrade] = useState(false);

  const openUpgradeModal = (target: 'ghana_company' | 'international_company') => {
    setUpgradeTarget(target);
    setUpgradeCompany(
      buyer && !isIndividual ? buyer.company || '' : ''
    );
    setUpgradeCountry(
      buyer?.country && buyer.country.toLowerCase() !== 'ghana' ? buyer.country : ''
    );
    setUpgradePort(
      buyer?.port && !isDomestic ? buyer.port : PORTS_OF_DESTINATION[0]
    );
    setUpgradeWebsite(buyer?.website || '');
  };

  const handleSubmitUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer || !upgradeTarget) return;
    setSubmittingUpgrade(true);
    try {
      await api.buyers.requestUpgrade(buyer.id, {
        target_tier: upgradeTarget,
        company: upgradeCompany.trim(),
        country: upgradeTarget === 'international_company' ? upgradeCountry.trim() : 'Ghana',
        port: upgradeTarget === 'international_company' ? upgradePort.trim() : undefined,
        website: upgradeWebsite.trim(),
      });
      await syncFromBackend(true);
      showToast(
        upgradeTarget === 'ghana_company'
          ? 'Your account has been upgraded to a Ghana Wholesale Company Account!'
          : 'Your International Company upgrade request has been submitted for KYC review. Your current access remains active while we review.'
      );
      setUpgradeTarget(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to process account upgrade request.';
      showToast(msg, 'error');
    } finally {
      setSubmittingUpgrade(false);
    }
  };

  const [notifPrefs, setNotifPrefs] = useState({
    orderProforma: true,
    dispatchMilestones: true,
    tradeDocs: true,
    paymentReceipts: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('nyuli_buyer_notif_prefs');
      if (saved) {
        setNotifPrefs((prev) => ({ ...prev, ...JSON.parse(saved) }));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleNotifPref = (key: keyof typeof notifPrefs) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('nyuli_buyer_notif_prefs', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast('Notification preference saved.');
      return next;
    });
  };

  // Profile Form State
  const [company, setCompany] = useState(buyer?.company || '');
  const [contact, setContact] = useState(buyer?.contact || '');
  const [email, setEmail] = useState(buyer?.email || user.email || '');
  const [phone, setPhone] = useState(buyer?.phone || '');
  const [country, setCountry] = useState(buyer?.country || '');
  const [website, setWebsite] = useState(buyer?.website || '');
  const [taxId, setTaxId] = useState(buyer?.taxId || '');
  const [businessRegNo, setBusinessRegNo] = useState(buyer?.businessRegNo || '');

  // International Export Compliance & Notify Party (International Company)
  const [eoriNumber, setEoriNumber] = useState(buyer?.eoriNumber || '');
  const [notifyPartyName, setNotifyPartyName] = useState(buyer?.notifyPartyName || '');
  const [notifyPartyEmail, setNotifyPartyEmail] = useState(buyer?.notifyPartyEmail || '');
  const [notifyPartyPhone, setNotifyPartyPhone] = useState(buyer?.notifyPartyPhone || '');
  const [savingCompliance, setSavingCompliance] = useState(false);

  // Saved Delivery Branches State (Ghana Wholesale Company)
  const [branches, setBranches] = useState<DeliveryBranch[]>(buyer?.deliveryBranches || []);
  const [savingBranch, setSavingBranch] = useState(false);
  const [branchLabel, setBranchLabel] = useState('');
  const [branchRegion, setBranchRegion] = useState<string>(GHANA_REGIONS[0]);
  const [branchCity, setBranchCity] = useState('');
  const [branchGps, setBranchGps] = useState('');
  const [branchContact, setBranchContact] = useState('');
  const [branchPhone, setBranchPhone] = useState('');

  // Fulfillment & Logistics State
  const [port, setPort] = useState(buyer?.port || '');
  const [region, setRegion] = useState(buyer?.region || '');
  const [city, setCity] = useState(buyer?.city || '');
  const [digitalAddress, setDigitalAddress] = useState(buyer?.digitalAddress || '');

  // Synchronize state when buyer data updates
  useEffect(() => {
    if (buyer) {
      setCompany(buyer.company || '');
      setContact(buyer.contact || '');
      setEmail(buyer.email || user.email || '');
      setPhone(buyer.phone || '');
      setCountry(buyer.country || '');
      setWebsite(buyer.website || '');
      setTaxId(buyer.taxId || '');
      setBusinessRegNo(buyer.businessRegNo || '');
      setEoriNumber(buyer.eoriNumber || '');
      setNotifyPartyName(buyer.notifyPartyName || '');
      setNotifyPartyEmail(buyer.notifyPartyEmail || '');
      setNotifyPartyPhone(buyer.notifyPartyPhone || '');
      setBranches(buyer.deliveryBranches || []);
      setPort(buyer.port || '');
      setRegion(buyer.region || '');
      setCity(buyer.city || '');
      setDigitalAddress(buyer.digitalAddress || '');
    }
  }, [buyer, user.email]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    setSavingProfile(true);
    try {
      await updateBuyerProfile(buyer.id, {
        company: isIndividual ? contact : company,
        contact,
        phone,
        country,
        website: isIndividual ? '' : website,
        taxId: isIndividual ? '' : taxId.trim(),
        businessRegNo: isIndividual ? '' : businessRegNo.trim(),
      });
      showToast(isIndividual ? 'Personal profile updated successfully.' : 'Company profile updated successfully.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const persistBranches = async (nextBranches: DeliveryBranch[], successMsg: string) => {
    if (!buyer) return;
    setSavingBranch(true);
    try {
      await updateBuyerProfile(buyer.id, { deliveryBranches: nextBranches });
      setBranches(nextBranches);
      showToast(successMsg);
    } catch (err: any) {
      showToast(err?.message || 'Unable to update delivery branches.', 'error');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchLabel.trim() || !branchCity.trim()) {
      showToast('Enter both a branch name and city.', 'error');
      return;
    }
    const newBranch: DeliveryBranch = {
      id: `br-${Date.now().toString(36)}`,
      label: branchLabel.trim(),
      region: branchRegion,
      city: branchCity.trim(),
      digitalAddress: branchGps.trim(),
      contactName: branchContact.trim() || contact,
      contactPhone: branchPhone.trim() || phone,
      isDefault: branches.length === 0,
    };
    await persistBranches([...branches, newBranch], `Saved branch "${newBranch.label}".`);
    setBranchLabel('');
    setBranchCity('');
    setBranchGps('');
    setBranchContact('');
    setBranchPhone('');
  };

  const handleSetDefaultBranch = async (branchId: string) => {
    const next = branches.map((b) => ({ ...b, isDefault: b.id === branchId }));
    await persistBranches(next, 'Default receiving branch updated.');
  };

  const handleRemoveBranch = async (branchId: string) => {
    const remaining = branches.filter((b) => b.id !== branchId);
    if (remaining.length > 0 && !remaining.some((b) => b.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    await persistBranches(remaining, 'Delivery branch removed.');
  };

  const handleSaveCompliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    setSavingCompliance(true);
    try {
      await updateBuyerProfile(buyer.id, {
        eoriNumber: eoriNumber.trim(),
        notifyPartyName: notifyPartyName.trim(),
        notifyPartyEmail: notifyPartyEmail.trim(),
        notifyPartyPhone: notifyPartyPhone.trim(),
      });
      showToast('Importer customs compliance details saved.');
    } catch (err: any) {
      showToast(err?.message || 'Unable to save customs compliance details.', 'error');
    } finally {
      setSavingCompliance(false);
    }
  };

  const handleSaveFulfillment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    setSavingFulfillment(true);
    try {
      if (isDomestic) {
        await updateBuyerProfile(buyer.id, {
          region,
          city,
          digitalAddress,
        });
        showToast('Ghana domestic delivery address saved successfully.');
      } else if (isIndividual) {
        await updateBuyerProfile(buyer.id, {
          port,
          city: port,
        });
        showToast('Saved international delivery address updated.');
      } else {
        await updateBuyerProfile(buyer.id, {
          port,
        });
        showToast(`Default discharge port set to ${port}.`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to update fulfillment destination.', 'error');
    } finally {
      setSavingFulfillment(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await performLogout();
  };

  return (
    <div className="max-w-[840px] space-y-6 pb-12">
      {/* 1. KYC Verification & Account Tier Banner */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-full shrink-0 ${
                buyer?.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700'
                  : buyer?.status === 'Pending Admin Approval'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {buyer?.status === 'Active' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : buyer?.status === 'Pending Admin Approval' ? (
                <Clock className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-heading font-semibold text-[17px] text-ink">
                  KYC &amp; Trade Verification
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${
                    buyer?.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : buyer?.status === 'Pending Admin Approval'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {buyer?.status === 'Active'
                    ? isIndividual
                      ? isDomestic
                        ? '✓ Active Individual (Ghana)'
                        : '✓ Active Individual (International)'
                      : isDomestic
                      ? '✓ Verified Domestic Company'
                      : '✓ Verified Export Importer'
                    : buyer?.status || 'Pending Verification'}
                </span>
              </div>
              <p className="text-[13px] text-ink-secondary mt-1">
                {isIndividual
                  ? isDomestic
                    ? 'Active personal buyer account for fresh & frozen produce delivery across Ghana.'
                    : 'Active international individual buyer account—freight and dispatch details are confirmed per order.'
                  : isDomestic
                  ? 'Active commercial account for Ghana domestic wholesale and cold-chain road fulfillment.'
                  : 'Verified international company account for commercial export consignments.'}
              </p>
            </div>
          </div>
        </div>

        {/* Verification Credentials Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 text-[12.5px]">
          <div className="bg-offwhite p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Account ID</div>
            <div className="font-mono font-medium text-ink mt-0.5">{buyer?.id || '—'}</div>
          </div>
          <div className="bg-offwhite/70 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Account Type</div>
            <div className="font-medium text-ink mt-0.5">
              {isIndividual ? 'Individual' : 'Company / Business'}
            </div>
          </div>
          <div className="bg-offwhite/70 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Market</div>
            <div className="font-medium text-ink mt-0.5">
              {isDomestic ? 'Ghana Domestic' : 'International'}
            </div>
          </div>
          <div className="bg-offwhite/70 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Registered Date</div>
            <div className="font-medium text-ink mt-0.5">{buyer?.registeredDate || '—'}</div>
          </div>
        </div>
      </div>

      {/* 2. Personal or Company Profile */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            {isIndividual ? 'Personal Account Profile' : 'Company & Organization Profile'}
          </h3>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isIndividual && (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">Company / Business Name</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
                className="input-field"
                placeholder="e.g. Kumasi Harvest Kitchen Ltd"
              />
            </div>
          )}
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {isIndividual ? 'Full Name' : 'Authorized Contact Person'}
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
              className="input-field"
              placeholder="e.g. Ama Osei"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {isIndividual ? 'Email Address (Primary Login)' : 'Business Email (Primary Login)'}
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="input-field bg-offwhite/70 text-ink-secondary cursor-not-allowed"
              title="Email address is linked to your security login credentials."
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Phone / WhatsApp Line</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
              placeholder="e.g. +233 24 450 2917"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Country (Market Lock)</label>
            <input
              type="text"
              value={country}
              disabled
              className="input-field bg-offwhite/70 text-ink-secondary cursor-not-allowed"
              title="Country is tied to your verified fulfillment market. Use Account Upgrade or contact NYULI Operations to change market."
            />
          </div>
          {!isIndividual && (
            <>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">Company Website (Optional)</label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="input-field"
                  placeholder="e.g. https://www.harvestkitchen.gh"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  {isDomestic ? 'GRA TIN (Printed on Invoices)' : 'Corporate Tax ID / VAT No. (Optional)'}
                </label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="input-field font-mono"
                  placeholder={isDomestic ? 'e.g. C0012345678' : 'e.g. GB123456789'}
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  {isDomestic ? 'RGD Business Registration No. (Optional)' : 'Company Registration No. (Optional)'}
                </label>
                <input
                  type="text"
                  value={businessRegNo}
                  onChange={(e) => setBusinessRegNo(e.target.value)}
                  className="input-field font-mono"
                  placeholder={isDomestic ? 'e.g. CS048291024' : 'e.g. 12345678'}
                />
              </div>
            </>
          )}

          <div className="sm:col-span-2 pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60 shadow-xs cursor-pointer"
            >
              {savingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Profile Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Fulfillment & Delivery Coordinates */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          {isDomestic ? (
            <Truck className="w-4 h-4 text-forest" />
          ) : isIndividual ? (
            <Plane className="w-4 h-4 text-forest" />
          ) : (
            <Ship className="w-4 h-4 text-forest" />
          )}
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            {isDomestic
              ? 'Ghana Domestic Delivery Coordinates'
              : isIndividual
              ? 'International Air Parcel Delivery Address'
              : 'Saved Destination Port (Ex-Port of Tema)'}
          </h3>
        </div>

        <p className="text-[13px] text-ink-secondary mb-4">
          {isDomestic
            ? isIndividual
              ? 'Default Ghana address and GhanaPost GPS coordinates for cold-chain delivery or depot pickup.'
              : 'Default road delivery address and GhanaPost GPS coordinates for cold-chain van distribution to your premises.'
            : isIndividual
            ? 'Default overseas city and street address used when calculating air-express parcel deliveries.'
            : 'Default discharge port used for ocean container freight calculations ex-Port of Tema.'}
        </p>

        <form onSubmit={handleSaveFulfillment} className="space-y-4">
          {isDomestic ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Delivery Region (Ghana)
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select Ghana region...</option>
                  {GHANA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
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
                  list="ghana-cities-settings"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Accra, Kumasi, East Legon..."
                  className="input-field"
                />
                <datalist id="ghana-cities-settings">
                  {GHANA_MAJOR_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  GhanaPost GPS Address
                </label>
                <input
                  type="text"
                  value={digitalAddress}
                  onChange={(e) => setDigitalAddress(e.target.value)}
                  placeholder="e.g. GA-492-1029"
                  className="input-field"
                />
              </div>
            </div>
          ) : isIndividual ? (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Saved International Delivery City &amp; Address
              </label>
              <input
                type="text"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="e.g. London SW1A 1AA, United Kingdom"
                className="input-field sm:w-[420px]"
              />
            </div>
          ) : (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Primary Discharge Port of Destination
              </label>
              <select
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="input-field sm:w-[360px]"
              >
                <option value="">Select destination port...</option>
                {!PORTS_OF_DESTINATION.includes(
                  port as (typeof PORTS_OF_DESTINATION)[number]
                ) &&
                  port && <option value={port}>{port}</option>}
                {PORTS_OF_DESTINATION.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={savingFulfillment}
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60 shadow-xs cursor-pointer"
            >
              {savingFulfillment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Coordinates...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" />
                  <span>Save Delivery Destination</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 3a. Saved Delivery Branches (Ghana Wholesale Company) */}
      {isDomestic && !isIndividual && (
        <div
          id="branches"
          className="bg-white border border-hairline rounded p-6 shadow-xs space-y-5"
        >
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                Saved Delivery Branches &amp; Receiving Locations
              </h3>
            </div>
            <p className="text-[13px] text-ink-secondary mt-1">
              Save kitchen, store, or warehouse receiving points with their GhanaPost GPS and site manager contact for one-click selection at checkout.
            </p>
          </div>

          {branches.length > 0 && (
            <div className="divide-y divide-hairline border border-hairline rounded overflow-hidden">
              {branches.map((br) => (
                <div
                  key={br.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  <div className="space-y-0.5 text-[13px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">{br.label}</span>
                      {br.isDefault && (
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage px-2 py-0.5 rounded">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-ink-secondary">
                      {br.city}, {br.region} Region
                      {br.digitalAddress ? ` · GPS: ${br.digitalAddress}` : ''}
                    </p>
                    {(br.contactName || br.contactPhone) && (
                      <p className="text-[12px] text-ink-muted">
                        Receiver: {[br.contactName, br.contactPhone].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!br.isDefault && (
                      <button
                        type="button"
                        disabled={savingBranch}
                        onClick={() => void handleSetDefaultBranch(br.id)}
                        className="text-[12px] font-medium text-forest hover:underline px-2 py-1 cursor-pointer disabled:opacity-50"
                      >
                        Set default
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingBranch}
                      onClick={() => void handleRemoveBranch(br.id)}
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                      title="Remove branch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {branches.length < 15 && (
            <form
              onSubmit={handleAddBranch}
              className="bg-offwhite/70 border border-hairline rounded p-4 space-y-3"
            >
              <p className="text-[12.5px] font-semibold text-ink">Add a Delivery Branch</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    Branch / Site Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={branchLabel}
                    onChange={(e) => setBranchLabel(e.target.value)}
                    placeholder="e.g. Osu Kitchen / East Legon Store"
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    Ghana Region *
                  </label>
                  <select
                    value={branchRegion}
                    onChange={(e) => setBranchRegion(e.target.value)}
                    className="input-field text-[13px]"
                  >
                    {GHANA_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r} Region
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    required
                    value={branchCity}
                    onChange={(e) => setBranchCity(e.target.value)}
                    placeholder="e.g. Accra, Kumasi, Tema"
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    GhanaPost GPS (Optional)
                  </label>
                  <input
                    type="text"
                    value={branchGps}
                    onChange={(e) => setBranchGps(e.target.value)}
                    placeholder="e.g. GA-184-2201"
                    className="input-field text-[13px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    Site Receiver Name
                  </label>
                  <input
                    type="text"
                    value={branchContact}
                    onChange={(e) => setBranchContact(e.target.value)}
                    placeholder={contact || 'Receiving Manager'}
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                    Site Receiver Phone
                  </label>
                  <input
                    type="tel"
                    value={branchPhone}
                    onChange={(e) => setBranchPhone(e.target.value)}
                    placeholder={phone || '+233 24 000 0000'}
                    className="input-field text-[13px]"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingBranch}
                  className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {savingBranch ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Add Branch</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3a-intl. Importer Customs & Notify Party Profile (International Company) */}
      {!isDomestic && !isIndividual && (
        <div
          id="compliance"
          className="bg-white border border-hairline rounded p-6 shadow-xs space-y-4"
        >
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                Customs Compliance &amp; Notify Party (Customs Broker)
              </h3>
            </div>
            <p className="text-[13px] text-ink-secondary mt-1">
              Printed automatically on your generated Commercial Invoices and Packing Lists to accelerate destination port clearance.
            </p>
          </div>

          <form onSubmit={handleSaveCompliance} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                EORI / FDA / Importer Compliance ID
              </label>
              <input
                type="text"
                value={eoriNumber}
                onChange={(e) => setEoriNumber(e.target.value)}
                placeholder="e.g. GB123456789000 or NL801234567"
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Notify Party / Customs Broker Name
              </label>
              <input
                type="text"
                value={notifyPartyName}
                onChange={(e) => setNotifyPartyName(e.target.value)}
                placeholder="e.g. EuroClear Logistics B.V."
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Broker Arrival Notice Email
              </label>
              <input
                type="email"
                value={notifyPartyEmail}
                onChange={(e) => setNotifyPartyEmail(e.target.value)}
                placeholder="e.g. customs@euroclear.nl"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Broker Direct Phone
              </label>
              <input
                type="tel"
                value={notifyPartyPhone}
                onChange={(e) => setNotifyPartyPhone(e.target.value)}
                placeholder="e.g. +31 10 000 0000"
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingCompliance}
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60 shadow-xs cursor-pointer"
              >
                {savingCompliance ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Compliance...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Customs Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3b. Account Tier & Self-Service Upgrade */}
      {(caps.canUpgradeToGhanaCompany ||
        caps.canUpgradeToInternationalCompany ||
        Boolean(buyer?.pendingUpgradeType)) && (
        <div
          id="upgrade"
          className="bg-white border border-forest/25 rounded p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
                Account Capabilities &amp; Upgrades
              </span>
              <h3 className="font-heading font-semibold text-[16.5px] text-ink mt-2">
                {buyer?.pendingUpgradeType
                  ? 'International Company Upgrade Under Review'
                  : 'Need Wholesale PO Terms or Commercial Export Freight?'}
              </h3>
              <p className="text-[13px] text-ink-secondary mt-1 leading-relaxed">
                {buyer?.pendingUpgradeType
                  ? `Your request to upgrade to a Verified International Company (${buyer.pendingUpgradeCompany || ''}) is being reviewed by our Export Operations Desk. Your current ${caps.tierLabel} access remains active in the meantime.`
                  : caps.canUpgradeToGhanaCompany
                  ? 'Upgrade to a Ghana Wholesale Company account instantly to unlock Commercial Proforma Invoices, Company Purchase Order (PO) uploads, and bulk carton ordering.'
                  : 'Apply to upgrade to a Verified International Company Account to unlock 20ft/40ft Reefer Sea Containers, Incoterms 2020 (FOB/CIF/CFR), Purchase Order & 50% Deposit terms, and full Phytosanitary + Bill of Lading documentation.'}
              </p>
            </div>
          </div>

          {!buyer?.pendingUpgradeType && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {caps.canUpgradeToGhanaCompany && (
                <button
                  type="button"
                  onClick={() => openUpgradeModal('ghana_company')}
                  className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors cursor-pointer"
                >
                  <span>Upgrade to Ghana Wholesale Company</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
              {caps.canUpgradeToInternationalCompany && (
                <button
                  type="button"
                  onClick={() => openUpgradeModal('international_company')}
                  className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors cursor-pointer"
                >
                  <span>Apply for Verified International Company</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. Trade Alert & Notification Preferences */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            Trade Alert &amp; Dispatch Notifications
          </h3>
        </div>
        <div className="space-y-3 text-[13.5px]">
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Order Acceptance &amp; Proforma Invoice Alerts</span>
            <input
              type="checkbox"
              checked={notifPrefs.orderProforma}
              onChange={() => toggleNotifPref('orderProforma')}
              className="accent-forest"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Cold-Chain Dispatch &amp; Live Transit Milestone Updates</span>
            <input
              type="checkbox"
              checked={notifPrefs.dispatchMilestones}
              onChange={() => toggleNotifPref('dispatchMilestones')}
              className="accent-forest"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Phytosanitary, Waybill &amp; Delivery Note Availability</span>
            <input
              type="checkbox"
              checked={notifPrefs.tradeDocs}
              onChange={() => toggleNotifPref('tradeDocs')}
              className="accent-forest"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1">
            <span>Deposit Confirmation &amp; Final Payment Receipts</span>
            <input
              type="checkbox"
              checked={notifPrefs.paymentReceipts}
              onChange={() => toggleNotifPref('paymentReceipts')}
              className="accent-forest"
            />
          </label>
        </div>
      </div>

      {/* 5. Session & Security */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-ink-secondary" />
            <h3 className="font-heading font-semibold text-[15.5px] text-ink">
              Security &amp; Active Session
            </h3>
          </div>
          <p className="text-[13px] text-ink-secondary mt-1">
            Signed in as <span className="font-medium text-ink">{user.email || 'buyer'}</span> (Role: {user.role}).
          </p>
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-[13px] font-medium px-4 py-2.5 rounded transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {loggingOut ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-red-700" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </>
          )}
        </button>
      </div>

      {/* Account Upgrade Modal */}
      <Modal
        isOpen={upgradeTarget !== null}
        onClose={() => !submittingUpgrade && setUpgradeTarget(null)}
        title={
          upgradeTarget === 'ghana_company'
            ? 'Upgrade to Ghana Wholesale Company'
            : 'Apply for Verified International Company'
        }
      >
        <form onSubmit={handleSubmitUpgrade} className="space-y-4">
          <p className="text-[13px] text-ink-secondary leading-relaxed">
            {upgradeTarget === 'ghana_company'
              ? 'Enter your registered business name to instantly unlock wholesale PO uploads and Proforma invoicing in GHS.'
              : 'Provide your company and port details for KYC review. You will keep full access to your current account while our export team reviews your application.'}
          </p>

          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Registered Company / Business Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={upgradeCompany}
              onChange={(e) => setUpgradeCompany(e.target.value)}
              placeholder="e.g. Atlantic Food Imports Ltd"
              className="input-field"
            />
          </div>

          {upgradeTarget === 'international_company' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Destination Country *
                </label>
                <input
                  type="text"
                  required
                  value={upgradeCountry}
                  onChange={(e) => setUpgradeCountry(e.target.value)}
                  placeholder="e.g. United Kingdom, Netherlands"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Destination Sea / Air Port *
                </label>
                <input
                  type="text"
                  required
                  value={upgradePort}
                  onChange={(e) => setUpgradePort(e.target.value)}
                  placeholder="e.g. London Gateway, Rotterdam"
                  className="input-field"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Business Website (Optional)
            </label>
            <input
              type="url"
              value={upgradeWebsite}
              onChange={(e) => setUpgradeWebsite(e.target.value)}
              placeholder="https://company.com"
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
            <button
              type="button"
              disabled={submittingUpgrade}
              onClick={() => setUpgradeTarget(null)}
              className="px-4 py-2 border border-hairline rounded text-[13px] hover:bg-offwhite cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingUpgrade}
              className="px-5 py-2 bg-forest hover:bg-forest-dark text-white rounded text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {submittingUpgrade && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {submittingUpgrade
                  ? 'Submitting...'
                  : upgradeTarget === 'ghana_company'
                  ? 'Activate Company Account'
                  : 'Submit Upgrade for KYC Review'}
              </span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
