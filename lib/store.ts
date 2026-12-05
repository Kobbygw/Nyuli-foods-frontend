'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Buyer,
  BuyerStatus,
  CartItem,
  CMSState,
  ExportDocument,
  LogisticsDetails,
  MilestoneIndex,
  Notification,
  Order,
  PaymentStatus,
  Product,
  ProductAvailability,
  User,
  UserRole,
  MarketType,
  CurrencyType,
  DeliveryMethod,
  emptyUser,
  defaultCMSState,
} from '@/types';
import { SHIPMENT_MILESTONES } from './constants';
import { resolveOrderFulfillment } from './buyer-capabilities';
import { api } from './api';
import { resolveImageUrl } from './transformers';

interface PlatformStore {
  // User & Role Context
  user: User;
  setUser: (user: User) => void;
  loginAs: (role: UserRole) => void;
  logout: () => void;

  // Sidebar UI State
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;

  // Buyer Preview Controls
  buyerDashboardEmptyPreview: boolean;
  toggleBuyerDashboardEmptyPreview: () => void;

  // Cart
  cart: CartItem[];
  addToCart: (productId: string) => void;
  addToCartWithQty: (productId: string, qty: number, unit?: string) => void;
  updateCartQty: (index: number, qty: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;

  // Products
  products: Product[];
  saveProduct: (productData: Partial<Product> & { id?: string }) => void;
  deleteProduct: (productId: string) => Promise<void>;
  toggleProductPublish: (productId: string, field: 'publishedBuyer' | 'publishedPublic') => void;

  // Buyers
  buyers: Buyer[];
  registerBuyer: (data: Omit<Buyer, 'id' | 'status' | 'registeredDate' | 'internalNotes'>) => string;
  setBuyerStatus: (buyerId: string, status: BuyerStatus) => void;
  saveBuyerInternalNote: (buyerId: string, note: string) => void;
  updateBuyerProfile: (buyerId: string, data: Partial<Buyer>) => Promise<Buyer>;
  deleteBuyer: (buyerId: string) => Promise<void>;

  // Orders & Shipments
  orders: Order[];
  submitOrder: (params: {
    buyerId: string;
    buyerCompany: string;
    contactName: string;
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
  }) => Promise<Order>;
  updateMilestone: (
    orderId: string,
    milestoneIndex: MilestoneIndex,
    location: string,
    note: string,
    notifyBuyer: boolean
  ) => Promise<Order>;
  updateLogistics: (orderId: string, logistics: Partial<LogisticsDetails>) => Promise<Order>;
  updatePayment: (
    orderId: string,
    payment: { status: PaymentStatus; ref?: string; date?: string; paidAmount?: number }
  ) => Promise<Order>;

  // Documents Vault
  documents: ExportDocument[];
  uploadDocument: (doc: Omit<ExportDocument, 'id' | 'date'>) => Promise<ExportDocument>;
  removeDocument: (id: string) => void;

  // Notifications
  notifications: Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;

  // Activity Log
  adminActivity: Array<{ text: string; time: string }>;

  // CMS
  cms: CMSState;
  updateCMSHomepage: (heroHeading: string, heroDesc: string, heroCta: string) => void;
  toggleSustainabilityStatus: (id: string) => void;
  toggleCertificationPublished: (id: string) => void;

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

  // Reset to seed data
  resetPlatformState: () => void;

  // Live Backend Synchronization
  syncFromBackend: () => Promise<void>;
}

export const usePlatformStore = create<PlatformStore>()(
  persist(
    (set, get) => ({
      // Current User
      user: emptyUser,
      setUser: (user) => set({ user }),
      loginAs: () => {
        // Disabled: live authentication required via FastAPI backend
      },
      logout: () =>
        set({
          user: emptyUser,
          cart: [],
          orders: [],
          buyers: [],
          documents: [],
          notifications: [],
          adminActivity: [],
        }),

      // Sidebar UI State
      sidebarCollapsed: false,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      // Buyer Preview Mode
      buyerDashboardEmptyPreview: false,
      toggleBuyerDashboardEmptyPreview: () =>
        set((state) => ({ buyerDashboardEmptyPreview: !state.buyerDashboardEmptyPreview })),

      // Cart
      cart: [],
      addToCart: (productId) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return;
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
      addToCartWithQty: (productId, qty, unit = 'Cartons') => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return;
        set((state) => {
          const existing = state.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.productId === productId ? { ...c, qty: c.qty + qty } : c
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                unit: unit || 'Cartons',
                qty: qty > 0 ? qty : 100,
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

      // Products
      products: [],
      saveProduct: (productData) => {
        if (productData.id && !productData.id.startsWith('prod-temp-')) {
          set((state) => ({
            products: state.products.map((p) =>
              p.id === productData.id ? ({ ...p, ...productData } as Product) : p
            ),
          }));

          api.products.update(productData.id, productData).catch((err) => {
            console.warn('Backend product update failed (using local store):', err);
          });
          return;
        }

        const tempId = 'prod-' + Date.now();
        const newProduct: Product = {
          id: tempId,
          name: productData.name || 'Untitled Produce',
          category: productData.category || 'Frozen Produce',
          shortDesc: productData.shortDesc || '',
          fullDesc: productData.fullDesc || '',
          image: resolveImageUrl(productData.image) || productData.image || '',
          gallery: (productData.gallery || [productData.image || '']).map(resolveImageUrl),
          packaging: productData.packaging || 'Export Cartons',
          packagingType: productData.packagingType || 'Bulk Cartons',
          processingType: productData.processingType || 'Peeled & Cut',
          moq: productData.moq || 'Confirmed per Order',
          storage: productData.storage || 'Frozen storage.',
          shelfLife: productData.shelfLife || 'Confirmed per specification.',
          availability: productData.availability || 'In Stock',
          priceMode: productData.priceMode || 'Request a Quote',
          pricingUnit: productData.pricingUnit || 'kg',
          weightPerCarton: productData.weightPerCarton ?? 10,
          priceGhs: productData.priceGhs ?? null,
          priceUsd: productData.priceUsd ?? null,
          wholesaleMinCartons: productData.wholesaleMinCartons ?? null,
          wholesalePriceGhs: productData.wholesalePriceGhs ?? null,
          wholesalePriceUsd: productData.wholesalePriceUsd ?? null,
          showPricePublic: productData.showPricePublic ?? false,
          hsCode: productData.hsCode || '',
          publishedBuyer: productData.publishedBuyer ?? true,
          publishedPublic: productData.publishedPublic ?? true,
        };

        set((state) => ({ products: [newProduct, ...state.products] }));

        api.products
          .create(newProduct)
          .then((created) => {
            if (created && created.id) {
              set((state) => ({
                products: state.products.map((p) => (p.id === tempId ? created : p)),
              }));
            }
          })
          .catch((err) => {
            console.warn('Backend product creation failed (using local store):', err);
          });
      },
      deleteProduct: async (productId) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== productId),
        }));
        try {
          await api.products.delete(productId);
        } catch (err) {
          console.warn('Backend product deletion note (removed from local store):', err);
        }
      },
      toggleProductPublish: (productId, field) =>
        set((state) => ({
          products: state.products.map((p) =>
            p.id === productId ? { ...p, [field]: !p[field] } : p
          ),
        })),

      // Buyers
      buyers: [],
      registerBuyer: (data) => {
        const id = 'buy-' + (get().buyers.length + 1);
        const newBuyer: Buyer = {
          ...data,
          id,
          status: 'Pending Admin Approval',
          registeredDate: new Date().toISOString().split('T')[0],
          internalNotes: 'Registered via web onboarding form.',
        };
        set((state) => ({
          buyers: [newBuyer, ...state.buyers],
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'admin',
              title: 'New Buyer Application',
              desc: `${newBuyer.company} (${newBuyer.country}) applied for portal access.`,
              time: 'Just now',
              read: false,
              route: `/admin/buyers/${id}`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `New buyer registration received from ${newBuyer.company}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));
        return id;
      },
      setBuyerStatus: (buyerId, status) => {
        const buyer = get().buyers.find((b) => b.id === buyerId);
        set((state) => ({
          buyers: state.buyers.map((b) => (b.id === buyerId ? { ...b, status } : b)),
          adminActivity: buyer
            ? [
                {
                  text: `Buyer ${buyer.company} status changed to ${status}`,
                  time: 'Just now',
                },
                ...state.adminActivity,
              ]
            : state.adminActivity,
        }));

        api.buyers.updateStatus(buyerId, status, buyer?.internalNotes).catch((err) => {
          console.warn('Backend buyer status update failed (using local store):', err);
        });
      },
      saveBuyerInternalNote: (buyerId, note) => {
        const buyer = get().buyers.find((b) => b.id === buyerId);
        set((state) => ({
          buyers: state.buyers.map((b) =>
            b.id === buyerId ? { ...b, internalNotes: note } : b
          ),
        }));

        if (buyer) {
          api.buyers.updateStatus(buyerId, buyer.status, note).catch((err) => {
            console.warn('Backend buyer note update failed (using local store):', err);
          });
        }
      },
      updateBuyerProfile: async (buyerId, data) => {
        // Optimistic store update
        set((state) => ({
          buyers: state.buyers.map((b) => (b.id === buyerId ? { ...b, ...data } : b)),
          user:
            state.user.buyerId === buyerId
              ? {
                  ...state.user,
                  company: data.company ?? state.user.company,
                  name: data.contact ?? state.user.name,
                }
              : state.user,
        }));

        try {
          const updated = await api.buyers.updateProfile(buyerId, data);
          set((state) => ({
            buyers: state.buyers.map((b) => (b.id === buyerId ? updated : b)),
          }));
          return updated;
        } catch (err) {
          console.warn('Backend buyer profile update failed (using local store):', err);
          const current = get().buyers.find((b) => b.id === buyerId);
          return current as Buyer;
        }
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
        contactName,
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
          marketType: marketType || 'international',
          currency: currency || (marketType === 'domestic' ? 'GHS' : 'USD'),
          region,
          city,
          digitalAddress,
          deliveryMethod,
          paymentMethodUsed,
        };

        const createdOrder = await api.orders.create(orderData);

        set((state) => ({
          orders: [createdOrder, ...state.orders.filter((o) => o.id !== createdOrder.id)],
          cart: [],
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'admin',
              title: 'New Consignment Order',
              desc: `${createdOrder.id} submitted by ${buyerCompany || createdOrder.buyerCompany} (${totalQty}).`,
              time: 'Just now',
              read: false,
              route: `/admin/orders/${createdOrder.id}`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `Order ${createdOrder.id} submitted by ${buyerCompany || createdOrder.buyerCompany}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        return createdOrder;
      },

      updateMilestone: async (orderId, milestoneIndex, location, note, notifyBuyer) => {
        const existingOrder = get().orders.find((o) => o.id === orderId);
        const existingBuyer = get().buyers.find((b) => b.id === existingOrder?.buyerId);
        const profile = resolveOrderFulfillment(existingOrder, existingBuyer);
        const milestones = profile.milestones;
        const lastIndex = milestones.length - 1;
        const clampedIndex = Math.max(0, Math.min(milestoneIndex, lastIndex)) as MilestoneIndex;
        const milestoneName = milestones[clampedIndex] || SHIPMENT_MILESTONES[clampedIndex] || 'Updated';

        let statusLabel: Order['statusLabel'];
        if (clampedIndex === 0) {
          statusLabel = 'Confirmed';
        } else if (clampedIndex >= lastIndex) {
          statusLabel = 'Delivered';
        } else if (lastIndex === 4) {
          // 5-stage domestic / air parcel tracks: 1-2 Processing, 3 Dispatched, 4 Delivered
          statusLabel = clampedIndex <= 2 ? 'Processing' : 'Dispatched';
        } else {
          // 6-stage ocean shipment track: 1-2 Processing, 3 Dispatched, 4 In Transit, 5 Delivered
          statusLabel =
            clampedIndex <= 2 ? 'Processing' : clampedIndex === 3 ? 'Dispatched' : 'In Transit';
        }

        const updatedOrder = await api.orders.updateMilestone(orderId, {
          milestoneIndex: clampedIndex,
          statusLabel,
          location,
          note,
          notifyBuyer,
        });

        const newNotifs = notifyBuyer
          ? [
              {
                id: 'n-' + Date.now(),
                role: 'buyer' as UserRole,
                title: `Order ${orderId}: ${milestoneName}`,
                desc: note,
                time: 'Just now',
                read: false,
                route: `/portal/orders/${orderId}`,
              },
            ]
          : [];

        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
          notifications: [...newNotifs, ...state.notifications],
          adminActivity: [
            {
              text: `Order ${orderId} updated to ${milestoneName}`,
              time: 'Just now',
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
              time: 'Just now',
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
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'buyer',
              title: `${created.type} Uploaded`,
              desc: `${created.name} is now available in your Document Vault.`,
              time: 'Just now',
              read: false,
              route: `/portal/documents`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `${created.type} uploaded for Order ${created.orderId}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        return created;
      },
      removeDocument: (id) => {
        set((state) => ({
          documents: state.documents.filter((d) => d.id !== id),
        }));

        api.documents.delete(id).catch((err) => {
          console.warn('Backend document delete fallback to local store:', err);
        });
      },

      // Notifications (backed by PostgreSQL /api/v1/notifications)
      notifications: [],
      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
        api.notifications.markRead(id).catch(() => {});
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

      // CMS
      cms: defaultCMSState,
      updateCMSHomepage: (heroHeading, heroDesc, heroCta) =>
        set((state) => ({
          cms: { ...state.cms, heroHeading, heroDesc, heroCta },
          adminActivity: [
            { text: 'Homepage marketing copy updated', time: 'Just now' },
            ...state.adminActivity,
          ],
        })),
      toggleSustainabilityStatus: (id) =>
        set((state) => ({
          cms: {
            ...state.cms,
            sustainabilityUpdates: state.cms.sustainabilityUpdates.map((u) =>
              u.id === id
                ? { ...u, status: u.status === 'Published' ? 'Draft' : 'Published' }
                : u
            ),
          },
        })),
      toggleCertificationPublished: (id) =>
        set((state) => ({
          cms: {
            ...state.cms,
            certifications: state.cms.certifications.map((c) =>
              c.id === id ? { ...c, published: !c.published } : c
            ),
          },
        })),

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
        const method = get().deliveryMethods.find((m) => m.id === id);
        if (!method) return;
        const newActive = !method.isActive;
        set((state) => ({
          deliveryMethods: state.deliveryMethods.map((m) =>
            m.id === id ? { ...m, isActive: newActive } : m
          ),
        }));
        await api.deliveryMethods.update(id, { isActive: newActive }).catch(console.warn);
      },
      deleteDeliveryMethod: async (id) => {
        set((state) => ({
          deliveryMethods: state.deliveryMethods.filter((m) => m.id !== id),
        }));
        await api.deliveryMethods.delete(id).catch(console.warn);
      },

      // Landing Page CMS & Site Content
      siteContent: {},
      updateSiteSection: async (key, payload) => {
        // Optimistic store update
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: {
              ...(state.siteContent[key] || {}),
              key,
              title: payload.title ?? state.siteContent[key]?.title ?? '',
              subtitle: payload.subtitle ?? state.siteContent[key]?.subtitle ?? '',
              content_data: payload.content_data,
              is_published: payload.is_published ?? true,
              updated_at: new Date().toISOString(),
            },
          },
        }));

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

      // Reset
      resetPlatformState: () =>
        set({
          user: emptyUser,
          buyerDashboardEmptyPreview: false,
          cart: [],
          products: [],
          buyers: [],
          orders: [],
          documents: [],
          notifications: [],
          adminActivity: [],
          cms: defaultCMSState,
          deliveryMethods: [],
          siteContent: {},
        }),

      // Live Backend Synchronization
      syncFromBackend: async () => {
        try {
          const hasAuthToken =
            typeof window !== 'undefined' &&
            Boolean(
              localStorage.getItem('nyuli_access_token') ||
                document.cookie.split('; ').find((row) => row.startsWith('nyuli_access_token='))
            );

          const [backendProducts, backendMethods, backendContent] = await Promise.allSettled([
            api.products.list(),
            api.deliveryMethods.list(),
            api.content.getAll(),
          ]);

          if (backendProducts.status === 'fulfilled' && Array.isArray(backendProducts.value)) {
            set({ products: backendProducts.value });
          }
          if (backendMethods.status === 'fulfilled' && Array.isArray(backendMethods.value)) {
            set({ deliveryMethods: backendMethods.value });
          }
          if (backendContent.status === 'fulfilled' && backendContent.value) {
            set({ siteContent: backendContent.value });
          }

          if (!hasAuthToken) {
            return;
          }

          const [backendOrders, backendBuyers, backendDocs, backendNotifs] = await Promise.allSettled([
            api.orders.list(),
            api.buyers.list(),
            api.documents.list(),
            api.notifications.list(),
          ]);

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
        } catch {
          // Gracefully continue with local store if backend is not reachable
        }
      },
    }),
    {
      name: 'nyuli-platform-storage',
      version: 9,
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
