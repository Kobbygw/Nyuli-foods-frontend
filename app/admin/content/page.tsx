'use client';

import React, { useState, useEffect } from 'react';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import {
  Globe,
  Calendar,
  Layers,
  Building2,
  Leaf,
  Award,
  Phone,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  MapPin,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  DEFAULT_HERO_CONTENT,
  DEFAULT_OPERATIONAL_PILLARS,
  DEFAULT_SEASONAL_CROPS,
  DEFAULT_INFRASTRUCTURE,
  DEFAULT_SUSTAINABILITY,
  DEFAULT_CERTIFICATIONS,
  DEFAULT_CONTACT_INFO,
} from '@/lib/default-content';
import {
  HeroContent,
  SeasonalCropItem,
  OperationalPillarItem,
  InfrastructureContent,
  SustainabilityContent,
  CertificationItem,
  ContactInfoContent,
} from '@/types';

type TabKey =
  | 'hero'
  | 'seasonal_calendar'
  | 'pillars'
  | 'infrastructure'
  | 'sustainability'
  | 'certifications'
  | 'contact_info';

export default function AdminContentPage() {
  const { siteContent, updateSiteSection, resetSiteSection, syncFromBackend } =
    usePlatformStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('hero');
  const [syncing, setSyncing] = useState(false);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [resettingSection, setResettingSection] = useState<string | null>(null);

  // Form State: Hero & Branding
  const [heroForm, setHeroForm] = useState<HeroContent>(DEFAULT_HERO_CONTENT);

  // Form State: Seasonal Crops
  const [seasonalForm, setSeasonalForm] = useState<{
    headline: string;
    description: string;
    crops: SeasonalCropItem[];
  }>({
    headline: 'Seasonal Harvest & Crop Processing Calendar',
    description:
      'Live production schedules ex-Bono East and Northern agricultural belts. Monitor peak intake cycles, cryogenic blast-freezing schedules, and ocean reefer forward allocations.',
    crops: DEFAULT_SEASONAL_CROPS,
  });
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<SeasonalCropItem | null>(null);
  const [newCrop, setNewCrop] = useState<Omit<SeasonalCropItem, 'id'>>({
    crop: '',
    category: 'Tubers & Frozen Produce',
    belt: 'Bono East Agricultural Zone',
    window: 'Peak Harvest: August — March',
    status: 'Peak Harvest & Freezing Active',
    badge: 'Active Processing',
    indicator: 'bg-emerald-500',
    description: '',
    specs: 'Cartons (10kg / 20kg) • Reefer Sea Freight (-18°C)',
    isActive: true,
  });

  // Form State: Pillars
  const [pillarsForm, setPillarsForm] = useState<OperationalPillarItem[]>(
    DEFAULT_OPERATIONAL_PILLARS
  );

  // Form State: Infrastructure
  const [infraForm, setInfraForm] = useState<InfrastructureContent>(DEFAULT_INFRASTRUCTURE);

  // Form State: Sustainability
  const [sustainForm, setSustainForm] = useState<SustainabilityContent>(DEFAULT_SUSTAINABILITY);

  // Form State: Certifications
  const [certsForm, setCertsForm] = useState<CertificationItem[]>(DEFAULT_CERTIFICATIONS);

  // Form State: Contact Details
  const [contactForm, setContactForm] = useState<ContactInfoContent>(DEFAULT_CONTACT_INFO);

  // Synchronize local form states whenever siteContent updates from backend
  useEffect(() => {
    if (siteContent.hero?.content_data) {
      setHeroForm({ ...DEFAULT_HERO_CONTENT, ...siteContent.hero.content_data });
    }
    if (siteContent.seasonal_calendar?.content_data) {
      setSeasonalForm({
        headline:
          siteContent.seasonal_calendar.content_data.headline ||
          'Seasonal Harvest & Crop Processing Calendar',
        description:
          siteContent.seasonal_calendar.content_data.description ||
          'Live production schedules ex-Bono East and Northern agricultural belts.',
        crops:
          siteContent.seasonal_calendar.content_data.crops || DEFAULT_SEASONAL_CROPS,
      });
    }
    if (siteContent.pillars?.content_data?.items) {
      setPillarsForm(siteContent.pillars.content_data.items);
    }
    if (siteContent.infrastructure?.content_data) {
      setInfraForm({ ...DEFAULT_INFRASTRUCTURE, ...siteContent.infrastructure.content_data });
    }
    if (siteContent.sustainability?.content_data) {
      setSustainForm({ ...DEFAULT_SUSTAINABILITY, ...siteContent.sustainability.content_data });
    }
    if (siteContent.certifications?.content_data?.certifications) {
      setCertsForm(siteContent.certifications.content_data.certifications);
    }
    if (siteContent.contact_info?.content_data) {
      setContactForm({ ...DEFAULT_CONTACT_INFO, ...siteContent.contact_info.content_data });
    }
  }, [siteContent]);

  const handleSyncContent = async () => {
    setSyncing(true);
    try {
      await syncFromBackend(true);
      showToast('Live public site content synchronized from database.');
    } catch {
      showToast('Failed to reach backend API.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // Section Save Dispatcher
  const handleSaveCurrentTab = async () => {
    setSavingSection(activeTab);
    try {
      if (activeTab === 'hero') {
        await updateSiteSection('hero', {
          title: heroForm.headline,
          subtitle: heroForm.eyebrow,
          content_data: heroForm,
          is_published: true,
        });
        showToast('Hero & Brand narrative published live.');
      } else if (activeTab === 'seasonal_calendar') {
        await updateSiteSection('seasonal_calendar', {
          title: seasonalForm.headline,
          subtitle: 'Live Origin Harvest Schedule',
          content_data: seasonalForm,
          is_published: true,
        });
        showToast('Seasonal crop calendar published live to homepage.');
      } else if (activeTab === 'pillars') {
        await updateSiteSection('pillars', {
          title: 'Core Agricultural Processing Pillars',
          subtitle: 'Built for Reliability ex-Origin',
          content_data: { items: pillarsForm },
          is_published: true,
        });
        showToast('Operational processing pillars published live.');
      } else if (activeTab === 'infrastructure') {
        await updateSiteSection('infrastructure', {
          title: infraForm.headline,
          subtitle: 'Zero-Spoilage Cold Chain Facility',
          content_data: infraForm,
          is_published: true,
        });
        showToast('Processing plant & infrastructure details published.');
      } else if (activeTab === 'sustainability') {
        await updateSiteSection('sustainability', {
          title: sustainForm.headline,
          subtitle: 'Origin Sourcing Partnerships',
          content_data: sustainForm,
          is_published: true,
        });
        showToast('Farmer sustainability metrics published live.');
      } else if (activeTab === 'certifications') {
        await updateSiteSection('certifications', {
          title: 'Food Safety & Regulatory Compliance Register',
          subtitle: 'Certified Quality for Trade',
          content_data: {
            headline: 'Rigorous Food Safety Standards ex-Port of Tema',
            description:
              'Every container consignment processed by NYULI Foods is backed by certified laboratory analysis, plant health inspections, and international food hygiene validations.',
            certifications: certsForm,
          },
          is_published: true,
        });
        showToast('Regulatory certifications register updated.');
      } else if (activeTab === 'contact_info') {
        await updateSiteSection('contact_info', {
          title: 'Corporate Desk & Processing Facilities',
          subtitle: 'Connect with NYULI Operations',
          content_data: contactForm,
          is_published: true,
        });
        showToast('Corporate desk contact details published live.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to publish section changes.', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // Section Reset Dispatcher
  const handleResetCurrentTab = () => {
    setPendingConfirm({
      title: 'Reset Section to Defaults',
      message: `Are you sure you want to reset "${activeTab}" back to factory production defaults? Any unsaved edits will be discarded.`,
      confirmLabel: 'Reset Section',
      onConfirm: async () => {
        setResettingSection(activeTab);
        try {
          await resetSiteSection(activeTab);
          showToast(`Section "${activeTab}" restored to factory defaults.`);
        } catch (err: any) {
          showToast(err?.message || 'Failed to reset section.', 'error');
        } finally {
          setResettingSection(null);
        }
      },
    });
  };

  // Crop Modal Actions
  const handleOpenAddCrop = () => {
    setEditingCrop(null);
    setNewCrop({
      crop: '',
      category: 'Tubers & Frozen Produce',
      belt: 'Techiman Agricultural Zone',
      window: 'Peak Harvest: August — March',
      status: 'Peak Harvest Active',
      badge: 'Active Processing',
      indicator: 'bg-emerald-500',
      description: '',
      specs: 'Cartons (10kg / 20kg) • Reefer Sea Freight (-18°C)',
      isActive: true,
    });
    setIsCropModalOpen(true);
  };

  const handleOpenEditCrop = (c: SeasonalCropItem) => {
    setEditingCrop(c);
    setNewCrop({
      crop: c.crop,
      category: c.category,
      belt: c.belt,
      window: c.window,
      status: c.status,
      badge: c.badge,
      indicator: c.indicator,
      description: c.description,
      specs: c.specs,
      isActive: c.isActive,
    });
    setIsCropModalOpen(true);
  };

  const handleSaveCropModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCrop.crop.trim()) {
      showToast('Crop name is required.', 'error');
      return;
    }

    if (editingCrop) {
      // Update existing crop
      setSeasonalForm((prev) => ({
        ...prev,
        crops: prev.crops.map((c) =>
          c.id === editingCrop.id ? { ...newCrop, id: editingCrop.id } : c
        ),
      }));
      showToast(`Updated crop specifications for "${newCrop.crop}".`);
    } else {
      // Add new crop
      const newId = 'crop-' + Date.now();
      setSeasonalForm((prev) => ({
        ...prev,
        crops: [{ ...newCrop, id: newId }, ...prev.crops],
      }));
      showToast(`Added "${newCrop.crop}" to seasonal crop calendar.`);
    }
    setIsCropModalOpen(false);
  };

  const handleToggleCropActive = (cropId: string) => {
    setSeasonalForm((prev) => ({
      ...prev,
      crops: prev.crops.map((c) =>
        c.id === cropId ? { ...c, isActive: !c.isActive } : c
      ),
    }));
  };

  const handleDeleteCrop = (cropId: string, cropName: string) => {
    setPendingConfirm({
      title: 'Remove Crop from Calendar',
      message: `Are you sure you want to remove "${cropName}" from the crop calendar?`,
      confirmLabel: 'Remove Crop',
      onConfirm: () => {
        setSeasonalForm((prev) => ({
          ...prev,
          crops: prev.crops.filter((c) => c.id !== cropId),
        }));
        showToast(`Removed "${cropName}" from seasonal calendar.`);
      },
    });
  };

  const currentSectionMeta = siteContent[activeTab];

  return (
    <div className="space-y-6 max-w-[1020px] pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading font-semibold text-[22px] text-ink">
              Public Site &amp; Landing Page Content Engine
            </h2>
            <span className="text-[11px] font-semibold text-forest bg-sage/70 border border-forest/20 px-2 py-0.5 rounded-full">
              PostgreSQL Backed
            </span>
          </div>
          <p className="text-[14px] text-ink-secondary mt-0.5">
            Manage live marketing narratives, origin harvest schedules, facility metrics, and statutory export standards.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncContent}
          disabled={syncing}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 border border-hairline hover:border-forest text-forest text-[13px] font-medium px-3.5 py-2 rounded transition-colors bg-white hover:bg-offwhite cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Site Content'}</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-1.5 border-b border-hairline overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'hero'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Globe className="w-4 h-4" />
          <span>1. Hero &amp; Branding</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('seasonal_calendar')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'seasonal_calendar'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Calendar className="w-4 h-4" />
          <span>2. Seasonal Crop Calendar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pillars')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'pillars'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Layers className="w-4 h-4" />
          <span>3. Operational Pillars</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('infrastructure')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'infrastructure'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Building2 className="w-4 h-4" />
          <span>4. Plant &amp; Cold-Chain</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sustainability')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'sustainability'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Leaf className="w-4 h-4" />
          <span>5. Farmers &amp; Community</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('certifications')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'certifications'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Award className="w-4 h-4" />
          <span>6. Food Safety &amp; Standards</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contact_info')}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer',
            activeTab === 'contact_info'
              ? 'border-forest text-forest bg-forest/5 rounded-t'
              : 'border-transparent text-ink-secondary hover:text-ink'
          )}
        >
          <Phone className="w-4 h-4" />
          <span>7. Contact &amp; Desk Details</span>
        </button>
      </div>

      {/* Action Bar: Save & Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-offwhite border border-hairline rounded p-4">
        <div className="text-[13px] text-ink-secondary">
          <span>Active Section: </span>
          <strong className="text-ink capitalize">{activeTab.replace('_', ' ')}</strong>
          {currentSectionMeta?.updated_at && (
            <span className="ml-2 text-[12px] text-ink-secondary/80">
              &bull; Last published: {new Date(currentSectionMeta.updated_at).toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            disabled={resettingSection === activeTab || savingSection === activeTab}
            onClick={handleResetCurrentTab}
            className="inline-flex items-center gap-1.5 border border-hairline hover:bg-white text-ink-secondary hover:text-ink text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors cursor-pointer disabled:opacity-50"
            title="Reset this section to factory default copy"
          >
            {resettingSection === activeTab ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>Reset to Default</span>
          </button>

          <button
            type="button"
            disabled={savingSection === activeTab || resettingSection === activeTab}
            onClick={handleSaveCurrentTab}
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2 rounded transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            {savingSection === activeTab ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Publishing Changes...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save &amp; Publish Section</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: HERO & BRANDING
         ========================================================================= */}
      {activeTab === 'hero' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              Hero Banner &amp; Primary Brand Narrative
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              The first impression international buyers and domestic commercial kitchens see when landing on the website.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Eyebrow Badge Tagline
              </label>
              <input
                type="text"
                value={heroForm.eyebrow}
                onChange={(e) => setHeroForm({ ...heroForm, eyebrow: e.target.value })}
                className="input-field"
                placeholder="e.g. Direct Origin Agrarian Processing • Ghana"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Main Hero Headline
              </label>
              <textarea
                rows={2}
                value={heroForm.headline}
                onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })}
                className="input-field font-heading font-semibold text-[16px]"
                placeholder="e.g. Connecting Ghanaian Agricultural Potential with Global & Domestic Food Markets."
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Narrative Paragraph / Description
              </label>
              <textarea
                rows={4}
                value={heroForm.description}
                onChange={(e) => setHeroForm({ ...heroForm, description: e.target.value })}
                className="input-field text-[13.5px] leading-relaxed"
                placeholder="Detailed narrative describing origin blast-freezing, cold-chain transport, and export consignments."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Primary CTA Button Label (Domestic Wholesale)
                </label>
                <input
                  type="text"
                  value={heroForm.primaryCtaText}
                  onChange={(e) => setHeroForm({ ...heroForm, primaryCtaText: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Order for Delivery in Ghana"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Secondary CTA Button Label (Export Trade)
                </label>
                <input
                  type="text"
                  value={heroForm.secondaryCtaText}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, secondaryCtaText: e.target.value })
                  }
                  className="input-field"
                  placeholder="e.g. Request International Export"
                />
              </div>
            </div>

            {/* Highlights Pills */}
            <div className="pt-2">
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Hero Operational Feature Pills (Top 3 Credential Badges)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {heroForm.highlights.map((h, i) => (
                  <input
                    key={i}
                    type="text"
                    value={h}
                    onChange={(e) => {
                      const updated = [...heroForm.highlights];
                      updated[i] = e.target.value;
                      setHeroForm({ ...heroForm, highlights: updated });
                    }}
                    className="input-field text-[12.5px]"
                    placeholder={`Highlight ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: SEASONAL CROP CALENDAR
         ========================================================================= */}
      {activeTab === 'seasonal_calendar' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h3 className="font-heading font-semibold text-[17px] text-ink">
                Seasonal Harvest &amp; Crop Processing Calendar
              </h3>
              <p className="text-[13px] text-ink-secondary mt-0.5">
                Manage featured crops, peak harvest windows, packaging specifications, and live allocation statuses displayed on the homepage.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenAddCrop}
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Seasonal Crop</span>
            </button>
          </div>

          {/* Headline & Description Editor */}
          <div className="grid grid-cols-1 gap-4 p-4 bg-offwhite rounded border border-hairline">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Calendar Section Headline
              </label>
              <input
                type="text"
                value={seasonalForm.headline}
                onChange={(e) =>
                  setSeasonalForm({ ...seasonalForm, headline: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Calendar Sub-Narrative
              </label>
              <textarea
                rows={2}
                value={seasonalForm.description}
                onChange={(e) =>
                  setSeasonalForm({ ...seasonalForm, description: e.target.value })
                }
                className="input-field text-[13px]"
              />
            </div>
          </div>

          {/* Crops Grid */}
          <div className="space-y-3">
            <h4 className="text-[14px] font-semibold text-ink">
              Featured Crops ({seasonalForm.crops.length} Total)
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {seasonalForm.crops.map((crop) => (
                <div
                  key={crop.id}
                  className={`border rounded-lg p-4 transition-all ${
                    crop.isActive
                      ? 'border-hairline bg-white shadow-2xs hover:border-forest/40'
                      : 'border-dashed border-hairline bg-offwhite/70 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-heading font-semibold text-[15px] text-ink">
                          {crop.crop}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sage/60 text-ink">
                          {crop.badge}
                        </span>
                      </div>
                      <p className="text-[12px] text-forest font-medium mt-0.5">{crop.category}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleCropActive(crop.id)}
                        className={`text-[11.5px] font-medium px-2 py-1 rounded border transition-colors cursor-pointer ${
                          crop.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                        title={crop.isActive ? 'Visible on homepage' : 'Hidden from homepage'}
                      >
                        {crop.isActive ? 'Active' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditCrop(crop)}
                        className="text-[11.5px] font-medium px-2.5 py-1 rounded border border-hairline hover:bg-offwhite text-ink transition-colors cursor-pointer"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteCrop(crop.id, crop.crop)}
                        className="p-1 rounded border border-hairline hover:border-red-300 hover:bg-red-50 text-ink-secondary hover:text-red-700 transition-colors cursor-pointer"
                        title="Delete crop"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[12.5px] text-ink-secondary line-clamp-2 mb-3">
                    {crop.description || 'No detailed intake note specified.'}
                  </p>

                  <div className="text-[12px] space-y-1 pt-2 border-t border-hairline/60 text-ink-muted">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-forest shrink-0" />
                      <span>Origin: <strong>{crop.belt}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-forest shrink-0" />
                      <span>Window: <strong>{crop.window}</strong></span>
                    </div>
                    <div className="text-[11px] text-ink font-mono bg-offwhite px-2 py-1 rounded mt-1">
                      {crop.specs}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: OPERATIONAL PILLARS
         ========================================================================= */}
      {activeTab === 'pillars' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              The 4 Core Operational Processing Pillars
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              These 4 core value propositions are showcased right below the Hero to establish NYULI's cold-chain and origin processing advantages.
            </p>
          </div>

          <div className="space-y-4">
            {pillarsForm.map((pillar, index) => (
              <div
                key={pillar.id || index}
                className="p-4 border border-hairline rounded bg-offwhite/30 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono font-bold text-forest text-[14px]">
                    Pillar {pillar.number || `0${index + 1}`}
                  </span>
                  <input
                    type="text"
                    value={pillar.tag}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPillarsForm((prev) =>
                        prev.map((item, i) => (i === index ? { ...item, tag: val } : item))
                      );
                    }}
                    className="input-field text-[12px] max-w-[260px]"
                    placeholder="Credential Tag (e.g. -35°C IQF Freezing)"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-ink mb-1">
                      Pillar Title
                    </label>
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPillarsForm((prev) =>
                          prev.map((item, i) => (i === index ? { ...item, title: val } : item))
                        );
                      }}
                      className="input-field font-semibold text-[13.5px]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-medium text-ink mb-1">
                      Pillar Value Narrative
                    </label>
                    <input
                      type="text"
                      value={pillar.description}
                      onChange={(e) => {
                        const updated = [...pillarsForm];
                        updated[index].description = e.target.value;
                        setPillarsForm(updated);
                      }}
                      className="input-field text-[13px]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: PLANT & COLD-CHAIN INFRASTRUCTURE
         ========================================================================= */}
      {activeTab === 'infrastructure' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              Processing Plant &amp; Industrial Cold-Chain
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              Highlight the Techiman agro-processing facility, blast tunnels, and Port of Tema staging capacity.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Infrastructure Section Headline
              </label>
              <input
                type="text"
                value={infraForm.headline}
                onChange={(e) => setInfraForm({ ...infraForm, headline: e.target.value })}
                className="input-field font-semibold"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Facility Strategic Overview
              </label>
              <textarea
                rows={2}
                value={infraForm.description}
                onChange={(e) => setInfraForm({ ...infraForm, description: e.target.value })}
                className="input-field text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Detailed Plant Narrative (Techiman &amp; Tema Hub)
              </label>
              <textarea
                rows={3}
                value={infraForm.facilityStory}
                onChange={(e) =>
                  setInfraForm({ ...infraForm, facilityStory: e.target.value })
                }
                className="input-field text-[13px] leading-relaxed"
              />
            </div>

            {/* 4 Metrics Editor */}
            <div className="pt-2">
              <label className="block text-[12.5px] font-medium text-ink mb-2">
                4 Industrial Capacity Metric Cards
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {infraForm.metrics.map((m, i) => (
                  <div key={i} className="p-3 border border-hairline rounded bg-offwhite/30 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-ink-secondary">
                          Metric Value
                        </label>
                        <input
                          type="text"
                          value={m.value}
                          onChange={(e) => {
                            const updated = [...infraForm.metrics];
                            updated[i].value = e.target.value;
                            setInfraForm({ ...infraForm, metrics: updated });
                          }}
                          className="input-field font-bold text-forest text-[14px]"
                          placeholder="e.g. 5,000 MT"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-ink-secondary">
                          Label
                        </label>
                        <input
                          type="text"
                          value={m.label}
                          onChange={(e) => {
                            const updated = [...infraForm.metrics];
                            updated[i].label = e.target.value;
                            setInfraForm({ ...infraForm, metrics: updated });
                          }}
                          className="input-field text-[12.5px]"
                          placeholder="e.g. Annual Capacity"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-ink-secondary">
                        Supporting Subtext
                      </label>
                      <input
                        type="text"
                        value={m.subtext}
                        onChange={(e) => {
                          const updated = [...infraForm.metrics];
                          updated[i].subtext = e.target.value;
                          setInfraForm({ ...infraForm, metrics: updated });
                        }}
                        className="input-field text-[12px]"
                        placeholder="e.g. Continuous -18°C temperature logging"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: SUSTAINABILITY & COMMUNITY
         ========================================================================= */}
      {activeTab === 'sustainability' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              Smallholder Farmer Partnerships &amp; Sustainability
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              Highlight direct origin sourcing, post-harvest loss reduction, and community cooperative initiatives.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Sustainability Section Headline
              </label>
              <input
                type="text"
                value={sustainForm.headline}
                onChange={(e) =>
                  setSustainForm({ ...sustainForm, headline: e.target.value })
                }
                className="input-field font-semibold"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Narrative Paragraph
              </label>
              <textarea
                rows={3}
                value={sustainForm.description}
                onChange={(e) =>
                  setSustainForm({ ...sustainForm, description: e.target.value })
                }
                className="input-field text-[13px] leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Partner Smallholder Farmers Count
                </label>
                <input
                  type="text"
                  value={sustainForm.farmerCount}
                  onChange={(e) =>
                    setSustainForm({ ...sustainForm, farmerCount: e.target.value })
                  }
                  className="input-field font-bold text-forest"
                  placeholder="e.g. 1,200+"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Post-Harvest Spoilage Reduction Rate
                </label>
                <input
                  type="text"
                  value={sustainForm.spoilageReduction}
                  onChange={(e) =>
                    setSustainForm({ ...sustainForm, spoilageReduction: e.target.value })
                  }
                  className="input-field font-bold text-forest"
                  placeholder="e.g. 42%"
                />
              </div>
            </div>

            {/* 3 Initiatives */}
            <div className="pt-2 space-y-3">
              <label className="block text-[12.5px] font-medium text-ink">
                3 Key Sourcing &amp; Community Initiatives
              </label>
              {sustainForm.initiatives.map((init, i) => (
                <div key={i} className="p-3 border border-hairline rounded bg-offwhite/30 space-y-2">
                  <input
                    type="text"
                    value={init.title}
                    onChange={(e) => {
                      const updated = [...sustainForm.initiatives];
                      updated[i].title = e.target.value;
                      setSustainForm({ ...sustainForm, initiatives: updated });
                    }}
                    className="input-field font-semibold text-[13px]"
                    placeholder={`Initiative ${i + 1} Title`}
                  />
                  <textarea
                    rows={2}
                    value={init.desc}
                    onChange={(e) => {
                      const updated = [...sustainForm.initiatives];
                      updated[i].desc = e.target.value;
                      setSustainForm({ ...sustainForm, initiatives: updated });
                    }}
                    className="input-field text-[12.5px]"
                    placeholder="Description of cooperative impact, payments, or zero-waste practices."
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: FOOD SAFETY & CERTIFICATIONS
         ========================================================================= */}
      {activeTab === 'certifications' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              Food Safety &amp; Regulatory Compliance Register
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              Maintain statutory compliance credentials (FDA Ghana, GEPA, PPRSD, HACCP, ISO 22000) displayed on the landing page and standards directory.
            </p>
          </div>

          <div className="divide-y divide-hairline">
            {certsForm.map((cert, index) => (
              <div key={cert.id || index} className="py-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-forest/10 border border-forest/20 flex items-center justify-center font-bold text-forest text-[12px] shrink-0">
                      {cert.authority.slice(0, 3).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-heading font-semibold text-[15px] text-ink">
                        {cert.authority}
                      </h4>
                      <p className="text-[12px] text-ink-secondary">{cert.fullName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...certsForm];
                        updated[index].isPublished = !updated[index].isPublished;
                        setCertsForm(updated);
                      }}
                      className={`text-[12px] font-medium px-3 py-1.5 rounded border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        cert.isPublished
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {cert.isPublished ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11.5px] font-medium text-ink mb-1">
                      Statutory Scope / Description
                    </label>
                    <input
                      type="text"
                      value={cert.scope}
                      onChange={(e) => {
                        const updated = [...certsForm];
                        updated[index].scope = e.target.value;
                        setCertsForm(updated);
                      }}
                      className="input-field text-[12.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11.5px] font-medium text-ink mb-1">
                      Status Label &amp; Badge
                    </label>
                    <input
                      type="text"
                      value={cert.status}
                      onChange={(e) => {
                        const updated = [...certsForm];
                        updated[index].status = e.target.value;
                        setCertsForm(updated);
                      }}
                      className="input-field text-[12.5px]"
                      placeholder="e.g. Active, Consignment-Certified, In Progress"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 7: CONTACT & OPERATIONAL DESK DETAILS
         ========================================================================= */}
      {activeTab === 'contact_info' && (
        <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-5">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[17px] text-ink">
              Corporate Desk &amp; Facility Contact Information
            </h3>
            <p className="text-[13px] text-ink-secondary mt-0.5">
              These details appear in the public footer, trade desk inquiries, and consignment confirmation documents.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Official Head Office Telephone
              </label>
              <input
                type="text"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                className="input-field"
                placeholder="+233 24 450 2917"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                WhatsApp / Commercial Hotline
              </label>
              <input
                type="text"
                value={contactForm.phoneWhatsApp}
                onChange={(e) =>
                  setContactForm({ ...contactForm, phoneWhatsApp: e.target.value })
                }
                className="input-field"
                placeholder="+233 24 450 2917"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Primary Sales &amp; Trade Inquiries Email
              </label>
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className="input-field"
                placeholder="sales@nyulifoods.com"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Operations &amp; Support Email
              </label>
              <input
                type="email"
                value={contactForm.supportEmail}
                onChange={(e) =>
                  setContactForm({ ...contactForm, supportEmail: e.target.value })
                }
                className="input-field"
                placeholder="sales@nyulifoods.com"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Head Office Street Address
              </label>
              <input
                type="text"
                value={contactForm.processingPlantAddress}
                onChange={(e) =>
                  setContactForm({ ...contactForm, processingPlantAddress: e.target.value })
                }
                className="input-field"
                placeholder="Plot 54, Aburaso — Gyabeng Street"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Postal Address (P.O. Box &amp; City)
              </label>
              <input
                type="text"
                value={contactForm.poBox || ''}
                onChange={(e) =>
                  setContactForm({ ...contactForm, poBox: e.target.value })
                }
                className="input-field"
                placeholder="P.O. Box NT 100, Kumasi, Ghana"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                GhanaPost GPS Digital Address
              </label>
              <input
                type="text"
                value={contactForm.gpsAddress || ''}
                onChange={(e) =>
                  setContactForm({ ...contactForm, gpsAddress: e.target.value })
                }
                className="input-field"
                placeholder="AK-W535-55450"
              />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: ADD / EDIT SEASONAL CROP
         ========================================================================= */}
      {isCropModalOpen && (
        <Modal
          isOpen={isCropModalOpen}
          onClose={() => setIsCropModalOpen(false)}
          title={editingCrop ? `Edit Crop: ${editingCrop.crop}` : '+ Add Featured Seasonal Crop'}
        >
          <form onSubmit={handleSaveCropModal} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Crop &amp; Variety Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Organic Sugarloaf Pineapple (IQF Chunks)"
                value={newCrop.crop}
                onChange={(e) => setNewCrop({ ...newCrop, crop: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Produce Category
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tropical Fruits & Frozen Chunks"
                  value={newCrop.category}
                  onChange={(e) => setNewCrop({ ...newCrop, category: e.target.value })}
                  className="input-field w-full text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Growing / Sourcing Belt
                </label>
                <input
                  type="text"
                  placeholder="e.g. Central & Eastern Agricultural Belt"
                  value={newCrop.belt}
                  onChange={(e) => setNewCrop({ ...newCrop, belt: e.target.value })}
                  className="input-field w-full text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Peak Harvest Window
                </label>
                <input
                  type="text"
                  placeholder="e.g. Peak Season: November — May"
                  value={newCrop.window}
                  onChange={(e) => setNewCrop({ ...newCrop, window: e.target.value })}
                  className="input-field w-full text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Status Badge Text
                </label>
                <input
                  type="text"
                  placeholder="e.g. Active Blast-Freezing / Allocations Open"
                  value={newCrop.badge}
                  onChange={(e) => setNewCrop({ ...newCrop, badge: e.target.value })}
                  className="input-field w-full text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Operational Intake &amp; Processing Description
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Direct farm-gate aggregation, washing, mechanical peeling, -35°C IQF cryogenic tunnel freezing, and vacuum barrier sealing."
                value={newCrop.description}
                onChange={(e) => setNewCrop({ ...newCrop, description: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Standard Packaging &amp; Freight Specifications
              </label>
              <input
                type="text"
                placeholder="e.g. Corrugated Cartons (10kg / 20kg) • Reefer Sea Freight (-18°C)"
                value={newCrop.specs}
                onChange={(e) => setNewCrop({ ...newCrop, specs: e.target.value })}
                className="input-field w-full text-[13px]"
              />
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2 text-[13px] text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newCrop.isActive}
                  onChange={(e) => setNewCrop({ ...newCrop, isActive: e.target.checked })}
                  className="accent-forest w-4 h-4 cursor-pointer"
                />
                <span>Active and published on public landing page</span>
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setIsCropModalOpen(false)}
                className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium transition-colors shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>{editingCrop ? 'Save Crop Changes' : 'Add to Crop Calendar'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      <Modal
        isOpen={pendingConfirm !== null}
        onClose={() => setPendingConfirm(null)}
        title={pendingConfirm?.title || 'Confirm Action'}
        maxWidth="sm"
      >
        {pendingConfirm && (
          <div className="space-y-4">
            <p className="text-[13.5px] text-ink-secondary leading-relaxed">
              {pendingConfirm.message}
            </p>
            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = pendingConfirm.onConfirm;
                  setPendingConfirm(null);
                  await action();
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
