'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Buyer,
  CartItem,
  ExportDocument,
  LogisticsDetails,
  MilestoneIndex,
  Notification,
  Order,
  PaymentStatus,
  Product,
  User,
  UserRole,
  MarketType,
  CurrencyType,
  DeliveryMethod,
  emptyUser,
} from '@/types';
import { SHIPMENT_MILESTONES } from './constants';
import { resolveOrderFulfillment } from './buyer-capabilities';
import { api } from './api';
import { isProductOutOfStock } from './utils';

// Module-level deduplication & cooldown for syncFromBackend() to prevent mount request storms
let _activeSyncPromise: Promise<void> | null = null;
let _lastSyncAt = 0;
let _lastSyncToken = '';
let _syncSeq = 0;
const SYNC_COOLDOWN_MS = 5000;

function _formatActivityTime(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function _getCurrentToken(): string {
  if (typeof window === 'undefined') return '';
  const fromCookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('nyuli_access_token='))
    ?.split('=')[1];
  if (fromCookie) return fromCookie;
  try {
    const fromSession = sessionStorage.getItem('nyuli_access_token');
    if (fromSession) return fromSession;
  } catch {
    // Non-blocking
  }
  return localStorage.getItem('nyuli_access_token') || '';
}

interface PlatformStore {
  // User & Role Context
  user: User;
  setUser: (user: User) => void;
  logout: () => void;

  // Sidebar UI State
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;

  // Cart
  cart: CartItem[];
  addToCart: (productId: string) => void;
  addToCartWithQty: (
    productId: string,
    qty: number,
    unit?: string,
    fallback?: { name: string; availability?: string }
  ) => void;
  updateCartQty: (index: number, qty: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;

  // Products
  products: Product[];
  saveProduct: (productData: Partial<Product> & { id?: string }) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;

  // Buyers
  buyers: Buyer[];
  updateBuyerProfile: (buyerId: string, data: Partial<Buyer>) => Promise<Buyer>;
  deleteBuyer: (buyerId: string) => Promise<void>;

  // Orders & Shipments
  orders: Order[];
  submitOrder: (params: {
    buyerId: string;
    buyerCompany: string;
    contactName: string;
    contactPhone?: string;
    shippingAddress?: string;
    destination?: string;
    country?: string;
    incoterm?: string;
    shippingNotes?: string;
    marketType?: MarketType;
    currency?: CurrencyType;
    region?: string;
    city?: string;
    digitalAddress?: string;
    deliveryMethod?: string;
    paymentMethodUsed?: string;
    buyerPoNumber?: string;
  }) => Promise<Order>;
  updateMilestone: (
    orderId: string,
    milestoneIndex: MilestoneIndex,
    location: string,
    note: string,
    notifyBuyer: boolean,
    options?: {
      stageName?: string;
      reeferTemp?: string;
      allowRegression?: boolean;
    }
  ) => Promise<Order>;
  updateLogistics: (orderId: string, logistics: Partial<LogisticsDetails>) => Promise<Order>;
  updatePayment: (
    orderId: string,
    payment: { status: PaymentStatus; ref?: string; date?: string; paidAmount?: number }
  ) => Promise<Order>;
  updateOrderQuote: (
    orderId: string,
    quote: { totalAmount: number; note?: string; notifyBuyer?: boolean }
  ) => Promise<Order>;
  cancelOrder: (orderId: string, reason?: string) => Promise<Order>;

  // Documents Vault
  documents: ExportDocument[];
  uploadDocument: (doc: Omit<ExportDocument, 'id' | 'date'>) => Promise<ExportDocument>;
  removeDocument: (id: string) => Promise<void>;

  // Notifications
  notifications: Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;

  // Activity Log
  adminActivity: Array<{ text: string; time: string }>;

  // Logistics & Delivery Methods (Domestic & International)
  deliveryMethods: DeliveryMethod[];
  saveDeliveryMethod: (method: Partial<DeliveryMethod>) => Promise<DeliveryMethod>;
  toggleDeliveryMethodActive: (id: string) => Promise<void>;
  deleteDeliveryMethod: (id: string) => Promise<void>;

  // Dynamic Site Content & Landing Page CMS
  siteContent: Record<string, any>;
  updateSiteSection: (
    key: string,
    payload: {
      title?: string;
      subtitle?: string;
      content_data: any;
      is_published?: boolean;
    }
  ) => Promise<any>;
  resetSiteSection: (key: string) => Promise<any>;

  // Live Backend Synchronization (deduplicated)
  hasSynced: boolean;
  isSyncing: boolean;
  syncFromBackend: (force?: boolean) => Promise<void>;
}

export const usePlatformStore = create<PlatformStore>()(
  persist(
    (set, get) => ({
      // Current User
      user: emptyUser,
      setUser: (user) => {
        const prev = get().user;
        const switchedAccount =
          Boolean(prev?.id && user?.id && prev.id !== user.id) ||
          Boolean(
            prev?.email &&
              user?.email &&
              prev.email.toLowerCase() !== user.email.toLowerCase()
          );
        if (switchedAccount) {
          _activeSyncPromise = null;
          _lastSyncAt = 0;
          _lastSyncToken = '';
          set({
            user,
            cart: [],
            orders: [],
            buyers: [],
            documents: [],
            notifications: [],
            adminActivity: [],
            hasSynced: false,
            isSyncing: false,
          });
        } else {
          set({ user });
        }
      },
      logout: () => {
        _activeSyncPromise = null;
        _lastSyncAt = 0;
        _lastSyncToken = '';
        set({
          user: emptyUser,
          cart: [],
          orders: [],
          buyers: [],
          documents: [],
          notifications: [],
          adminActivity: [],
          hasSynced: false,
          isSyncing: false,
        });
      },

      // Sidebar UI State
      sidebarCollapsed: false,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      // Cart
      cart: [],
      addToCart: (productId) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product || isProductOutOfStock(product)) return;
        set((state) => {
          const existing = state.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.productId === productId ? { ...c, qty: c.qty + 100 } : c
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                unit: 'Cartons',
                qty: 100,
                priceLabel: 'Quote on Proforma',
              },
            ],
          };
        });
      },
      addToCartWithQty: (productId, qty, unit = 'Cartons', fallback) => {
        const product = get().products.find((p) => p.id === productId);
        if (product) {
          if (isProductOutOfStock(product)) return;
        } else if (!fallback || isProductOutOfStock({ availability: fallback.availability })) {
          return;
        }
        const safeQty = qty > 0 ? Math.floor(qty) : 1;
        const resolvedName = product?.name || fallback?.name || 'Agricultural Produce';
        set((state) => {
          const existing = state.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.productId === productId ? { ...c, qty: c.qty + safeQty } : c
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId,
                name: resolvedName,
                unit: unit || product?.packaging || 'Cartons',
                qty: safeQty,
                priceLabel: 'Quote on Proforma',
              },
            ],
          };
        });
      },
      updateCartQty: (index, qty) =>
        set((state) => ({
          cart: state.cart.map((item, i) =>
            i === index ? { ...item, qty: Math.max(1, qty) } : item
          ),
        })),
      removeCartItem: (index) =>
        set((state) => ({
          cart: state.cart.filter((_, i) => i !== index),
        })),
      clearCart: () => set({ cart: [] }),

      // Products (backend-authoritative; throws on API failure)
      products: [],
      saveProduct: async (productData) => {
        if (productData.id && !productData.id.startsWith('prod-temp-')) {
          const updated = await api.products.update(productData.id, productData);
          set((state) => ({
            products: state.products.map((p) => (p.id === updated.id ? updated : p)),
          }));
          return updated;
        }

        const created = await api.products.create(productData);
        set((state) => ({
          products: [created, ...state.products.filter((p) => p.id !== created.id)],
        }));
        return created;
      },
      deleteProduct: async (productId) => {
        const prev = get().products;
        set({ products: prev.filter((p) => p.id !== productId) });
        try {
          await api.products.delete(productId);
        } catch (err) {
          set({ products: prev });
          throw err;
        }
      },

      // Buyers (backend-authoritative; throws on API failure)
      buyers: [],
      updateBuyerProfile: async (buyerId, data) => {
        const updated = await api.buyers.updateProfile(buyerId, data);
        set((state) => ({
          buyers: state.buyers.map((b) => (b.id === buyerId ? updated : b)),
          user:
            state.user.buyerId === buyerId
              ? {
                  ...state.user,
                  company: updated.company || state.user.company,
                  name: updated.contact || state.user.name,
                }
              : state.user,
        }));
        return updated;
      },
      deleteBuyer: async (buyerId) => {
        await api.buyers.delete(buyerId);
        set((state) => {
          const removedOrderIds = new Set(
            state.orders.filter((o) => o.buyerId === buyerId).map((o) => o.id)
          );
          return {
            buyers: state.buyers.filter((b) => b.id !== buyerId),
            orders: state.orders.filter((o) => o.buyerId !== buyerId),
            documents: state.documents.filter(
              (d) => d.buyerId !== buyerId && !removedOrderIds.has(d.orderId)
            ),
          };
        });
      },

      // Orders
      orders: [],
      submitOrder: async ({
        buyerId,
        buyerCompany,
        contactPhone,
        shippingAddress,
        destination,
        country,
        incoterm,
        shippingNotes,
        marketType,
        currency,
        region,
        city,
        digitalAddress,
        deliveryMethod,
        paymentMethodUsed,
        buyerPoNumber,
      }) => {
        const cartSnapshot = get().cart;
        const totalQty = cartSnapshot.reduce((s, i) => s + Number(i.qty), 0) + ' Cartons';
        const productSummary =
          cartSnapshot.length === 1
            ? cartSnapshot[0].name
            : cartSnapshot.map((i) => `${i.name} (${i.qty} Cartons)`).join(' + ');

        const orderData = {
          buyerId,
          product: productSummary || 'Ghanaian Agricultural Consignment',
          quantity: totalQty,
          items: cartSnapshot.map((i) => ({
            productId: i.productId,
            cartons: Math.max(1, Number(i.qty) || 1),
          })),
          destination:
            destination ||
            (marketType === 'domestic'
              ? [city, region].filter(Boolean).join(', ')
              : ''),
          country: country || (marketType === 'domestic' ? 'Ghana' : ''),
          incoterm: incoterm || deliveryMethod || '',
          shippingNotes,
          contactPhone,
          shippingAddress,
          marketType: marketType || 'international',
          currency: currency || (marketType === 'domestic' ? 'GHS' : 'USD'),
          region,
          city,
          digitalAddress,
          deliveryMethod,
          paymentMethodUsed,
          buyerPoNumber,
        };

        const createdOrder = await api.orders.create(orderData);

        set((state) => ({
          orders: [createdOrder, ...state.orders.filter((o) => o.id !== createdOrder.id)],
          cart: [],
          adminActivity: [
            {
              text: `Order ${createdOrder.id} submitted by ${buyerCompany || createdOrder.buyerCompany}`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));

        return createdOrder;
      },

      updateMilestone: async (orderId, milestoneIndex, location, note, notifyBuyer, options) => {
        const existingOrder = get().orders.find((o) => o.id === orderId);
        const existingBuyer = get().buyers.find((b) => b.id === existingOrder?.buyerId);
        const profile = resolveOrderFulfillment(existingOrder, existingBuyer);
        const milestones = profile.milestones;
        const milestoneName =
          options?.stageName ||
          milestones[milestoneIndex] ||
          SHIPMENT_MILESTONES[milestoneIndex] ||
          'Updated';

        const updatedOrder = await api.orders.updateMilestone(orderId, {
          milestoneIndex,
          stageName: milestoneName,
          location,
          note,
          notifyBuyer,
          reeferTemp: options?.reeferTemp,
          allowRegression: options?.allowRegression,
        });

        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          adminActivity: [
            {
              text: `Order ${orderId} updated to ${milestoneName}`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));

        return updatedOrder;
      },

      updateLogistics: async (orderId, logistics) => {
        const updatedOrder = await api.orders.updateLogistics(orderId, logistics);
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          adminActivity: [
            {
              text: `Logistics updated for Order ${orderId}`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));
        return updatedOrder;
      },

      updatePayment: async (orderId, payment) => {
        const updatedOrder = await api.orders.updatePayment(orderId, {
          paymentStatus: payment.status,
          paymentRef: payment.ref,
          paymentDate: payment.date,
          paidAmount: payment.paidAmount,
        });
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        }));
        return updatedOrder;
      },

      updateOrderQuote: async (orderId, quote) => {
        const updatedOrder = await api.orders.updateQuote(orderId, quote);
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          adminActivity: [
            {
              text: `Commercial quote issued for Order ${orderId} (${updatedOrder.orderTotal})`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));
        return updatedOrder;
      },

      cancelOrder: async (orderId, reason = '') => {
        const updatedOrder = await api.orders.cancel(orderId, reason);
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          adminActivity: [
            {
              text: `Order ${orderId} cancelled`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));
        return updatedOrder;
      },

      // Documents
      documents: [],
      uploadDocument: async (doc) => {
        const created = await api.documents.create({
          name: doc.name,
          type: doc.type,
          orderId: doc.orderId,
          buyerId: doc.buyerId,
          size: doc.size,
          storagePath: doc.storagePath,
        });

        set((state) => ({
          documents: [created, ...state.documents.filter((d) => d.id !== created.id)],
          adminActivity: [
            {
              text: `${created.type} uploaded for Order ${created.orderId}`,
              time: _formatActivityTime(),
            },
            ...state.adminActivity,
          ],
        }));

        return created;
      },
      removeDocument: async (id) => {
        const prev = get().documents;
        set({ documents: prev.filter((d) => d.id !== id) });
        try {
          await api.documents.delete(id);
        } catch (err) {
          set({ documents: prev });
          throw err;
        }
      },

      // Notifications (backed by PostgreSQL /api/v1/notifications)
      notifications: [],
      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
        if (id && !id.startsWith('n-')) {
          api.notifications.markRead(id).catch(() => {});
        }
      },
      markAllNotificationsRead: (role) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.role === role ? { ...n, read: true } : n
          ),
        }));
        api.notifications.markAllRead().catch(() => {});
      },

      // Admin Activity
      adminActivity: [],

      // Logistics & Delivery Methods (Domestic & International)
      deliveryMethods: [],
      saveDeliveryMethod: async (methodData) => {
        if (methodData.id && !methodData.id.startsWith('temp-')) {
          const updated = await api.deliveryMethods.update(methodData.id, methodData);
          set((state) => ({
            deliveryMethods: state.deliveryMethods.map((m) =>
              m.id === updated.id ? updated : m
            ),
          }));
          return updated;
        }
        const created = await api.deliveryMethods.create(methodData);
        set((state) => ({
          deliveryMethods: [...state.deliveryMethods, created],
        }));
        return created;
      },
      toggleDeliveryMethodActive: async (id) => {
        const prev = get().deliveryMethods;
        const method = prev.find((m) => m.id === id);
        if (!method) return;
        const newActive = !method.isActive;
        set({
          deliveryMethods: prev.map((m) =>
            m.id === id ? { ...m, isActive: newActive } : m
          ),
        });
        try {
          const updated = await api.deliveryMethods.update(id, { isActive: newActive });
          set((state) => ({
            deliveryMethods: state.deliveryMethods.map((m) => (m.id === id ? updated : m)),
          }));
        } catch (err) {
          set({ deliveryMethods: prev });
          throw err;
        }
      },
      deleteDeliveryMethod: async (id) => {
        const prev = get().deliveryMethods;
        set({ deliveryMethods: prev.filter((m) => m.id !== id) });
        try {
          await api.deliveryMethods.delete(id);
        } catch (err) {
          set({ deliveryMethods: prev });
          throw err;
        }
      },

      // Landing Page CMS & Site Content
      siteContent: {},
      updateSiteSection: async (key, payload) => {
        const updated = await api.content.updateSection(key, payload);
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: updated,
          },
        }));
        return updated;
      },
      resetSiteSection: async (key) => {
        const resetSection = await api.content.resetSection(key);
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: resetSection,
          },
        }));
        return resetSection;
      },

      // Live Backend Synchronization (deduplicated with short cooldown unless forced)
      hasSynced: false,
      isSyncing: false,
      syncFromBackend: async (force = false) => {
        const token = _getCurrentToken();
        const now = Date.now();
        const tokenChanged = token !== _lastSyncToken;

        // Reuse in-flight sync if token hasn't changed and caller isn't forcing
        if (_activeSyncPromise && !force && !tokenChanged) {
          return _activeSyncPromise;
        }
        // Skip duplicate sync storms within cooldown window for the same auth token
        if (!force && !tokenChanged && now - _lastSyncAt < SYNC_COOLDOWN_MS) {
          if (!get().hasSynced) {
            set({ hasSynced: true });
          }
          return;
        }

        _lastSyncToken = token;
        if (tokenChanged) {
          set({
            orders: [],
            buyers: [],
            documents: [],
            notifications: [],
            adminActivity: [],
            hasSynced: false,
            isSyncing: true,
          });
        } else {
          set({ isSyncing: true });
        }

        const seq = ++_syncSeq;
        const runSync = (async () => {
          try {
            const [backendProducts, backendMethods, backendContent] = await Promise.allSettled([
              api.products.list(),
              api.deliveryMethods.list(),
              api.content.getAll(),
            ]);

            // Drop stale responses if a newer sync started while this one was in flight
            if (seq !== _syncSeq) return;

            if (backendProducts.status === 'fulfilled' && Array.isArray(backendProducts.value)) {
              set({ products: backendProducts.value });
            }
            if (backendMethods.status === 'fulfilled' && Array.isArray(backendMethods.value)) {
              set({ deliveryMethods: backendMethods.value });
            }
            if (backendContent.status === 'fulfilled' && backendContent.value) {
              set({ siteContent: backendContent.value });
            }

            if (!token) {
              _lastSyncAt = Date.now();
              return;
            }

            const [backendOrders, backendBuyers, backendDocs, backendNotifs] = await Promise.allSettled([
              api.orders.list(),
              api.buyers.list(),
              api.documents.list(),
              api.notifications.list(),
            ]);

            if (seq !== _syncSeq) return;

            if (backendOrders.status === 'fulfilled' && Array.isArray(backendOrders.value)) {
              set({ orders: backendOrders.value });
            }
            if (backendBuyers.status === 'fulfilled' && Array.isArray(backendBuyers.value)) {
              set({ buyers: backendBuyers.value });
            }
            if (backendDocs.status === 'fulfilled' && Array.isArray(backendDocs.value)) {
              set({ documents: backendDocs.value });
            }
            if (backendNotifs.status === 'fulfilled' && Array.isArray(backendNotifs.value)) {
              set({ notifications: backendNotifs.value });
            }
            _lastSyncAt = Date.now();
          } catch {
            // Gracefully continue if backend is temporarily unreachable
          } finally {
            if (seq === _syncSeq) {
              _activeSyncPromise = null;
              set({ isSyncing: false, hasSynced: true });
            }
          }
        })();

        _activeSyncPromise = runSync;
        return runSync;
      },
    }),
    {
      name: 'nyuli-platform-storage',
      version: 10,
      // Avoid persisting sensitive B2B buyers/orders/documents/notifications in localStorage
      partialize: (state) => ({
        user: state.user,
        sidebarCollapsed: state.sidebarCollapsed,
        cart: state.cart,
      }),
      migrate: () => {
        return {
          user: emptyUser,
          sidebarCollapsed: false,
          cart: [],
        };
      },
    }
  )
);
