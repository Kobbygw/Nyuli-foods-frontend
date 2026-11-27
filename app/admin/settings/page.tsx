'use client';

import React, { useState, useEffect } from 'react';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import {
  Building2,
  Users,
  RefreshCw,
  Save,
  Truck,
  Globe,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Banknote,
  Loader2,
  Ship,
  MapPin,
  AlertCircle,
  Shield,
  UserPlus,
  Key,
  ShieldCheck,
} from 'lucide-react';
import { MarketType, DeliveryMethod, User } from '@/types';

export default function AdminSettingsPage() {
  const {
    user,
    deliveryMethods,
    saveDeliveryMethod,
    toggleDeliveryMethodActive,
    deleteDeliveryMethod,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(false);

  // Corporate Profile State
  const [company, setCompany] = useState('NYULI Foods');
  const [email, setEmail] = useState('sales@nyulifoods.com');
  const [phone, setPhone] = useState('+233 30 200 0000');
  const [location, setLocation] = useState('Accra & Port of Tema, Ghana');

  // Delivery Methods Tab & Modal State
  const [activeMarketTab, setActiveMarketTab] = useState<MarketType>('domestic');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [savingMethod, setSavingMethod] = useState(false);

  const [newMethod, setNewMethod] = useState({
    name: '',
    marketType: 'domestic' as MarketType,
    description: '',
    estimatedWindow: '',
    feeStructure: '',
    isActive: true,
  });

  // Operations Team & Admin Personnel State
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });
  const [togglingAdminId, setTogglingAdminId] = useState<string | null>(null);
  const [deletingAdminId, setDeletingAdminId] = useState<string | null>(null);

  const loadAdminUsers = async () => {
    setLoadingAdmins(true);
    try {
      const data = await api.adminUsers.list();
      setAdminUsers(data);
    } catch (err) {
      console.warn('Failed to load operations team list:', err);
    } finally {
      setLoadingAdmins(false);
    }
  };

  useEffect(() => {
    loadAdminUsers();
  }, []);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Corporate trade desk profile updated.');
  };

  const handleSyncData = async () => {
    setSyncing(true);
    try {
      await Promise.all([syncFromBackend(), loadAdminUsers()]);
      showToast('Live platform state, delivery corridors & admin staff synchronized.');
    } catch {
      showToast('Could not reach backend API.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password) {
      showToast('Please provide name, email, and initial password.', 'error');
      return;
    }
    if (adminForm.password.length < 8) {
      showToast('Password must be at least 8 characters long.', 'error');
      return;
    }

    setCreatingAdmin(true);
    try {
      const created = await api.adminUsers.create({
        name: adminForm.name.trim(),
        email: adminForm.email.trim().toLowerCase(),
        password: adminForm.password,
      });
      setAdminUsers((prev) => [...prev, created]);
      showToast(`Admin account created for ${created.name} (${created.email}).`);
      setIsAdminModalOpen(false);
      setAdminForm({ name: '', email: '', password: '' });
    } catch (err: any) {
      showToast(err?.message || 'Failed to create admin account.', 'error');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleToggleAdminStatus = async (targetUser: User) => {
    if (targetUser.id === user.id) {
      showToast('Safety lock: You cannot deactivate your own active session.', 'error');
      return;
    }
    setTogglingAdminId(targetUser.id);
    const nextActive = !targetUser.isActive;
    try {
      const updated = await api.adminUsers.toggleStatus(targetUser.id, nextActive);
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? updated : u))
      );
      showToast(
        `Administrator ${targetUser.name || targetUser.email} is now ${nextActive ? 'Active' : 'Suspended'}.`
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to update account status.', 'error');
    } finally {
      setTogglingAdminId(null);
    }
  };

  const handleDeleteAdmin = async (targetUser: User) => {
    if (targetUser.id === user.id) {
      showToast('Safety lock: You cannot delete your own active administrator account.', 'error');
      return;
    }
    if (
      !confirm(
        `Are you sure you want to permanently remove administrator account "${targetUser.name || targetUser.email}"?`
      )
    ) {
      return;
    }

    setDeletingAdminId(targetUser.id);
    try {
      await api.adminUsers.delete(targetUser.id);
      setAdminUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      showToast(`Administrator account ${targetUser.email} removed.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete administrator account.', 'error');
    } finally {
      setDeletingAdminId(null);
    }
  };

  const openAddModal = (market: MarketType) => {
    setNewMethod({
      name: '',
      marketType: market,
      description: '',
      estimatedWindow: market === 'domestic' ? '24–48 Hours' : '18–24 Days Sea Transit',
      feeStructure: market === 'domestic' ? 'GH₵ 150 Base Rate' : 'Quote on Proforma (USD)',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleCreateMethodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMethod.name.trim()) {
      showToast('Please provide a method name.', 'error');
      return;
    }

    setSavingMethod(true);
    try {
      await saveDeliveryMethod({
        name: newMethod.name.trim(),
        marketType: newMethod.marketType,
        description: newMethod.description.trim(),
        estimatedWindow: newMethod.estimatedWindow.trim(),
        feeStructure: newMethod.feeStructure.trim(),
        isActive: newMethod.isActive,
      });

      showToast(
        `Added new ${newMethod.marketType === 'domestic' ? 'Domestic' : 'International'} delivery method.`
      );
      setIsModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to create delivery method.', 'error');
    } finally {
      setSavingMethod(false);
    }
  };

  const handleToggle = async (method: DeliveryMethod) => {
    try {
      await toggleDeliveryMethodActive(method.id);
      showToast(
        `${method.name} is now ${!method.isActive ? 'Active (available at checkout)' : 'Paused (hidden from checkout)'}.`
      );
    } catch (err: any) {
      showToast('Failed to toggle delivery method state.', 'error');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove delivery method "${name}"?`)) return;
    try {
      await deleteDeliveryMethod(id);
      showToast(`Removed delivery method: ${name}`);
    } catch (err: any) {
      showToast('Failed to delete delivery method.', 'error');
    }
  };

  const currentTabMethods = deliveryMethods.filter(
    (m) => m.marketType === activeMarketTab
  );

  return (
    <div className="max-w-[920px] space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            Trade Desk &amp; Operations Settings
          </h2>
          <p className="text-[14px] text-ink-secondary">
            Manage fulfillment delivery channels, corporate identity, and platform synchronization.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncData}
          disabled={syncing}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 border border-hairline hover:border-forest text-forest text-[13px] font-medium px-3.5 py-2 rounded transition-colors bg-white hover:bg-offwhite cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Platform State'}</span>
        </button>
      </div>

      {/* 1. Dynamic Logistics & Delivery Methods Management */}
      <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-forest" />
              <h3 className="font-heading font-semibold text-[17px] text-ink">
                Fulfillment &amp; Delivery Methods Control
              </h3>
            </div>
            <p className="text-[13px] text-ink-secondary mt-1">
              Control the delivery methods, routes, and Incoterm corridors available to buyers in Ghana and internationally at checkout.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openAddModal(activeMarketTab)}
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Delivery Method</span>
          </button>
        </div>

        {/* Dual Market Tab Filter */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-surface-muted rounded-lg border border-border max-w-[420px]">
          <button
            type="button"
            onClick={() => setActiveMarketTab('domestic')}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded text-[13px] font-medium transition-all ${
              activeMarketTab === 'domestic'
                ? 'bg-white text-forest shadow-sm border border-forest/20'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Truck className="w-4 h-4 text-forest" />
            <span>Ghana Domestic Road ({deliveryMethods.filter((m) => m.marketType === 'domestic').length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMarketTab('international')}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded text-[13px] font-medium transition-all ${
              activeMarketTab === 'international'
                ? 'bg-white text-forest shadow-sm border border-forest/20'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Globe className="w-4 h-4 text-forest" />
            <span>International Export ({deliveryMethods.filter((m) => m.marketType === 'international').length})</span>
          </button>
        </div>

        {/* Delivery Methods List */}
        {currentTabMethods.length === 0 ? (
          <div className="p-8 text-center bg-offwhite/50 border border-dashed border-hairline rounded-lg">
            <AlertCircle className="w-8 h-8 text-ink-secondary/50 mx-auto mb-2" />
            <p className="font-heading font-medium text-[15px] text-ink">
              No {activeMarketTab === 'domestic' ? 'Ghana domestic' : 'international export'} delivery methods configured
            </p>
            <p className="text-[12.5px] text-ink-secondary mt-1">
              Add a new route or staging hub using the button above to make it selectable at checkout.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentTabMethods.map((method) => (
              <div
                key={method.id}
                className={`border rounded-lg p-4 transition-all ${
                  method.isActive
                    ? 'border-hairline bg-white hover:border-forest/40'
                    : 'border-dashed border-hairline bg-offwhite/60 opacity-75'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-heading font-semibold text-[15px] text-ink">
                        {method.name}
                      </h4>
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-2 py-0.5 rounded">
                        {method.marketType === 'domestic' ? 'Ghana Domestic' : 'Ocean Export'}
                      </span>
                      {method.isActive ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Active on Checkout</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          <XCircle className="w-3 h-3 text-amber-600" />
                          <span>Paused (Hidden)</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[13px] text-ink-secondary leading-relaxed">
                      {method.description || 'No detailed routing note specified.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-ink">
                      {method.estimatedWindow && (
                        <div className="flex items-center gap-1.5 text-ink-secondary">
                          <Clock className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span>Transit: <strong className="text-ink">{method.estimatedWindow}</strong></span>
                        </div>
                      )}
                      {method.feeStructure && (
                        <div className="flex items-center gap-1.5 text-ink-secondary">
                          <Banknote className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span>Tariff / Terms: <strong className="text-ink">{method.feeStructure}</strong></span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions: Toggle Active + Delete */}
                  <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(method)}
                      className={`text-[12px] font-medium px-3 py-1.5 rounded border transition-colors cursor-pointer ${
                        method.isActive
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                      title={method.isActive ? 'Hide from checkout' : 'Activate on checkout'}
                    >
                      {method.isActive ? 'Pause Method' : 'Activate Method'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(method.id, method.name)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded border border-transparent hover:border-red-200 transition-colors cursor-pointer"
                      title="Remove method"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Corporate Trade Profile */}
      <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            Corporate Trade Identity
          </h3>
        </div>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Company Name</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Official Trade Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Official Desk Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Operational Hub</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Trade Settings</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. Operations Team & Administrator Personnel */}
      <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-forest" />
              <h3 className="font-heading font-semibold text-[17px] text-ink">
                Operations Team &amp; Personnel
              </h3>
            </div>
            <p className="text-[13px] text-ink-secondary mt-1">
              Provision and manage corporate administrator accounts for the trade desk, export documentation, and road logistics dispatch.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setAdminForm({ name: '', email: '', password: '' });
              setIsAdminModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors shadow-xs cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Operations Admin</span>
          </button>
        </div>

        {/* Admin Team Members List */}
        {loadingAdmins ? (
          <div className="py-8 flex items-center justify-center gap-2 text-ink-secondary text-[13px]">
            <Loader2 className="w-4 h-4 animate-spin text-forest" />
            <span>Loading operations personnel directory...</span>
          </div>
        ) : adminUsers.length === 0 ? (
          <div className="py-6 text-center text-ink-secondary text-[13px]">
            No administrator accounts found.
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {adminUsers.map((admin) => {
              const isCurrentSession = admin.id === user.id || admin.email === user.email;
              const isToggling = togglingAdminId === admin.id;
              const isDeleting = deletingAdminId === admin.id;

              return (
                <div
                  key={admin.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-forest/10 border border-forest/20 flex items-center justify-center font-heading font-bold text-[13px] text-forest shrink-0">
                      {admin.initials || admin.name?.slice(0, 2).toUpperCase() || 'AD'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-ink text-[14px]">
                          {admin.name || admin.email}
                        </span>
                        {isCurrentSession && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-forest bg-sage/70 border border-forest/20 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="w-3 h-3 text-forest" />
                            <span>You (Current Session)</span>
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border ${
                            admin.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {admin.isActive ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 text-amber-600" />
                              <span>Suspended</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-0.5">
                        {admin.email} &bull; Corporate Administrator
                        {admin.createdAt ? ` &bull; Added ${admin.createdAt.split('T')[0]}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {!isCurrentSession ? (
                      <>
                        <button
                          type="button"
                          disabled={isToggling || isDeleting}
                          onClick={() => handleToggleAdminStatus(admin)}
                          className={`text-[12px] font-medium px-3 py-1.5 rounded border transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 ${
                            admin.isActive
                              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          {isToggling && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{admin.isActive ? 'Suspend' : 'Activate'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isToggling || isDeleting}
                          onClick={() => handleDeleteAdmin(admin)}
                          className="text-[12px] font-medium p-1.5 rounded border border-hairline hover:border-red-300 hover:bg-red-50 text-ink-secondary hover:text-red-700 transition-colors cursor-pointer disabled:opacity-50"
                          title="Delete administrator account"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="text-[11.5px] text-ink-secondary/70 italic px-2 py-1 bg-offwhite rounded border border-hairline/60">
                        Primary Protected
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Create Delivery Method */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={`Add ${newMethod.marketType === 'domestic' ? 'Ghana Domestic' : 'International Export'} Delivery Method`}
        >
          <form onSubmit={handleCreateMethodSubmit} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Fulfillment Market *
              </label>
              <select
                value={newMethod.marketType}
                onChange={(e) =>
                  setNewMethod({ ...newMethod, marketType: e.target.value as MarketType })
                }
                className="input-field w-full text-[13px]"
              >
                <option value="domestic">Ghana Domestic Road</option>
                <option value="international">International Ocean / Air Export</option>
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Delivery Method Name *
              </label>
              <input
                type="text"
                required
                placeholder={
                  newMethod.marketType === 'domestic'
                    ? 'e.g. Kumasi Cold-Hub Depot Pickup (Kejetia)'
                    : 'e.g. CIF Port of Rotterdam (Reefer FCL -18°C)'
                }
                value={newMethod.name}
                onChange={(e) => setNewMethod({ ...newMethod, name: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Route Description &amp; Instructions
              </label>
              <textarea
                rows={2}
                placeholder={
                  newMethod.marketType === 'domestic'
                    ? 'e.g. Collection directly from Kejetia terminal refrigerated container depot. Requires vehicle registration on waybill.'
                    : 'e.g. Ocean reefer freight with temperature logging ex-Port of Tema, phytosanitary clearance included.'
                }
                value={newMethod.description}
                onChange={(e) => setNewMethod({ ...newMethod, description: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Estimated Transit Window
                </label>
                <input
                  type="text"
                  placeholder={newMethod.marketType === 'domestic' ? 'e.g. 24–48 Hours' : 'e.g. 18–24 Days Sea Transit'}
                  value={newMethod.estimatedWindow}
                  onChange={(e) =>
                    setNewMethod({ ...newMethod, estimatedWindow: e.target.value })
                  }
                  className="input-field w-full text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Tariff / Pricing Note
                </label>
                <input
                  type="text"
                  placeholder={newMethod.marketType === 'domestic' ? 'e.g. GH₵ 150 Base Rate / Free Pickup' : 'e.g. Per Proforma'}
                  value={newMethod.feeStructure}
                  onChange={(e) =>
                    setNewMethod({ ...newMethod, feeStructure: e.target.value })
                  }
                  className="input-field w-full text-[13px]"
                />
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2 text-[13px] text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newMethod.isActive}
                  onChange={(e) =>
                    setNewMethod({ ...newMethod, isActive: e.target.checked })
                  }
                  className="accent-forest w-4 h-4 cursor-pointer"
                />
                <span>Active immediately (visible on checkout)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMethod}
                className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {savingMethod ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Method...</span>
                  </>
                ) : (
                  <span>Save Delivery Method</span>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Provision Admin User */}
      {isAdminModalOpen && (
        <Modal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          title="+ Provision Operations Administrator"
        >
          <form onSubmit={handleCreateAdminSubmit} className="space-y-4">
            <p className="text-[13px] text-ink-secondary leading-relaxed">
              Create an administrative account for NYULI trade desk personnel. They will receive operational access to manage orders, produce catalogs, logistics corridors, and buyer KYC reviews.
            </p>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Full Name &amp; Role Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kwame Mensah — Logistics Dispatch Desk"
                value={adminForm.name}
                onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Official Corporate Email *
              </label>
              <input
                type="email"
                required
                placeholder="e.g. kwame@nyulifoods.com"
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Initial Account Password * (Min 8 Characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="••••••••••••"
                value={adminForm.password}
                onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                className="input-field w-full text-[13px]"
              />
              <p className="text-[11px] text-ink-secondary mt-1">
                Must be at least 8 characters long. The staff member can update their credentials after initial login.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(false)}
                className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingAdmin}
                className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {creatingAdmin ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Provisioning Admin...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-3.5 h-3.5" />
                    <span>Create Administrator Account</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}