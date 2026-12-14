import { Product } from './types';
import { supabase } from '../../lib/supabase';
import { getCategoryName } from './categoryData';
// Only real live products from Supabase/cache are used (no hardcoded dummy products)

const ADMIN_STORAGE_KEY = 'mex_tanim_admin_products';

const LIVE_PRODUCTS_CACHE_KEY = 'mex_tanim_cached_live_products_v2';
const CACHE_TTL_MS = 60 * 1000; // 60 seconds fresh cache

let memoryProductsCache: Product[] | null = null;
let lastFetchTimestamp = 0;
let inFlightPromise: Promise<Product[]> | null = null;

export const getBrandName = (product?: Partial<Product> | null, language: string = 'en'): string => {
  if (!product) return 'Mex Tanim';
  if (language === 'bn' && product.brandBn) return product.brandBn;
  if (product.brand) return product.brand;
  if (product.name) {
    const firstWord = product.name.trim().split(' ')[0];
    if (firstWord && firstWord.length > 1) return firstWord;
  }
  return 'Mex Tanim';
};

export function cleanProductTitle(title?: string | null): string {
  if (!title) return '';
  return title
    .replace(/\s*\(\s*cloudinary\s*verified\s*\)/gi, '')
    .replace(/\s*\[\s*cloudinary\s*verified\s*\]/gi, '')
    .replace(/\s*-\s*cloudinary\s*verified/gi, '')
    .replace(/\s*cloudinary\s*verified/gi, '')
    .trim();
}

function mapRawProduct(item: any): Product {
  const catSlug = item.category ? String(item.category).toLowerCase().trim().replace(/\s+/g, '-') : 'gaming-cooler';
  const catBn = (item.category_bn && /[\u0980-\u09FF]/.test(item.category_bn))
    ? item.category_bn
    : getCategoryName(catSlug, 'bn');

  const cleanName = cleanProductTitle(item.title || item.name || '');
  const cleanNameBn = cleanProductTitle(item.title_bn || item.titleBn || item.nameBn || item.title || item.name || '');

  const rawSpecs: string[] = Array.isArray(item.specs)
    ? item.specs
    : typeof item.specs === 'string'
    ? item.specs.split(/,|\n/).map((s: string) => s.trim()).filter(Boolean)
    : [];

  let videoUrl = item.video_url || item.videoUrl || '';
  let highlightSubtitle = item.highlight_subtitle || item.highlightSubtitle || '';
  let shortDescription = item.short_description || item.shortDescription || '';
  const comboImagesSet = new Set<string>();
  const rawCombo = item.combo_images || item.comboImages;
  if (Array.isArray(rawCombo)) {
    rawCombo.forEach((s) => {
      if (s && typeof s === 'string' && s.trim()) comboImagesSet.add(s.trim());
    });
  } else if (typeof rawCombo === 'string') {
    rawCombo.split(/,|\n/).forEach((s) => {
      if (s && s.trim()) comboImagesSet.add(s.trim());
    });
  }

  const whyChoosePoints: string[] = Array.isArray(item.why_choose || item.whyChoosePoints)
    ? (item.why_choose || item.whyChoosePoints)
    : typeof (item.why_choose || item.whyChoosePoints) === 'string'
    ? (item.why_choose || item.whyChoosePoints).split(/,|\n/).map((s: string) => s.trim()).filter(Boolean)
    : [];
  const perfectForGames: string[] = Array.isArray(item.perfect_for || item.perfectForGames)
    ? (item.perfect_for || item.perfectForGames)
    : typeof (item.perfect_for || item.perfectForGames) === 'string'
    ? (item.perfect_for || item.perfectForGames).split(/,|\n/).map((s: string) => s.trim()).filter(Boolean)
    : [];
  const relatedProductIds: string[] = Array.isArray(item.related_product_ids || item.relatedProductIds)
    ? (item.related_product_ids || item.relatedProductIds).map(String).map((s: string) => s.trim()).filter(Boolean)
    : [];
  const cleanSpecs: string[] = [];

  for (const s of rawSpecs) {
    const trimmed = String(s).trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('VIDEO:')) {
      if (!videoUrl) videoUrl = trimmed.substring(6).trim();
    } else if (trimmed.startsWith('SUBTITLE:')) {
      if (!highlightSubtitle) highlightSubtitle = trimmed.substring(9).trim();
    } else if (trimmed.startsWith('SHORT:')) {
      if (!shortDescription) shortDescription = trimmed.substring(6).trim();
    } else if (trimmed.startsWith('POINT:')) {
      const p = trimmed.substring(6).trim();
      if (p && !whyChoosePoints.includes(p)) whyChoosePoints.push(p);
    } else if (trimmed.startsWith('GAME:')) {
      const g = trimmed.substring(5).trim();
      if (g && !perfectForGames.includes(g)) perfectForGames.push(g);
    } else if (trimmed.startsWith('IMAGE:')) {
      const img = trimmed.substring(6).trim();
      if (img) comboImagesSet.add(img);
    } else if (trimmed.startsWith('RELATED:')) {
      const ids = trimmed
        .substring(8)
        .split(/,|\s+/)
        .map((id) => id.trim())
        .filter(Boolean);
      ids.forEach((id) => {
        if (!relatedProductIds.includes(id)) relatedProductIds.push(id);
      });
    } else {
      if (!cleanSpecs.includes(trimmed)) cleanSpecs.push(trimmed);
    }
  }

  const comboImages = Array.from(comboImagesSet);

  return {
    id: String(item.id),
    name: cleanName,
    nameBn: cleanNameBn,
    category: catSlug,
    categoryBn: catBn,
    brand: item.brand || 'Mex Tanim',
    brandBn: item.brand || 'মেক্স তানিম',
    price: Number(item.price) || 0,
    originalPrice: Number(item.original_price || item.originalPrice) || Number(item.price) || 0,
    discountBadge: item.discount ? `-${item.discount}%` : '',
    rating: 4.9,
    reviewCount: 42,
    image: item.image_url || item.imageUrl || item.image || '',
    comboImages,
    videoUrl,
    stock: item.stock !== undefined && item.stock !== null && item.stock !== '' && !Number.isNaN(Number(item.stock)) ? Number(item.stock) : 20,
    inStock: Number(item.stock ?? 10) > 0,
    isPopular: Boolean(item.is_popular ?? true),
    isFeatured: Boolean(item.is_featured ?? true),
    isBestSeller: Boolean(item.is_bestseller ?? true),
    isNewArrival: Boolean(item.is_new_arrival ?? true),
    isComboOffer: Boolean(item.is_combo ?? false),
    description: item.description || '',
    descriptionBn: item.description_bn || item.descriptionBn || item.description || '',
    specs: cleanSpecs,
    relatedProductIds,
    highlightSubtitle,
    whyChoosePoints,
    perfectForGames,
    shortDescription,
  };
}

/**
 * Synchronously returns cached products (0ms) from memory or localStorage.
 * Ensures the UI never shows empty loading skeletons if data was previously fetched.
 */
export function getCachedProducts(): Product[] {
  let list: Product[] = [];
  if (memoryProductsCache && memoryProductsCache.length > 0) {
    list = [...memoryProductsCache];
  } else if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(LIVE_PRODUCTS_CACHE_KEY) || localStorage.getItem(ADMIN_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed.map(mapRawProduct);
        }
      }
    } catch (e) {
      console.warn('Error reading cached products:', e);
    }
  }

  // Deduplicate products by id
  const seenIds = new Set<string>();
  const uniqueList = list.filter((p) => {
    const id = String(p.id);
    if (seenIds.has(id)) return false;
    seenIds.add(id);
    return true;
  });

  if (uniqueList.length > 0) {
    memoryProductsCache = uniqueList;
  }
  return uniqueList;
}

/**
 * Fast SWR (Stale-While-Revalidate) products fetcher with request deduplication.
 * Returns cached products instantly (0ms) if available, and revalidates in the background.
 */
export async function fetchLiveProducts(forceRefresh = false): Promise<Product[]> {
  // Return memory cache immediately if fresh and not forced
  if (!forceRefresh && memoryProductsCache && memoryProductsCache.length > 0 && Date.now() - lastFetchTimestamp < CACHE_TTL_MS) {
    return memoryProductsCache;
  }

  // Deduplicate concurrent requests (e.g. 5 components mounting simultaneously)
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped = data.map(mapRawProduct);
          const seenIds = new Set<string>();
          const uniqueList = mapped.filter((p) => {
            const id = String(p.id);
            if (seenIds.has(id)) return false;
            seenIds.add(id);
            return true;
          });

          memoryProductsCache = uniqueList;
          lastFetchTimestamp = Date.now();

          // Persist to localStorage for 0ms initial load on next page visit
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(LIVE_PRODUCTS_CACHE_KEY, JSON.stringify(uniqueList));
            } catch (e) {
              console.warn('Could not cache live products to localStorage:', e);
            }
          }

          return uniqueList;
        }
      }
    } catch (e) {
      console.warn('Supabase products fetch failed in user_website:', e);
    }

    // Fallback to local storage if network is offline or slow
    const fallback = getCachedProducts();
    if (fallback.length > 0) {
      memoryProductsCache = fallback;
      return fallback;
    }

    return [];
  })().finally(() => {
    inFlightPromise = null;
  });

  // Initialize Realtime subscription in browser once
  if (supabase && typeof window !== 'undefined' && !productsRealtimeInitialized) {
    initProductsRealtime();
  }

  return inFlightPromise;
}

let productsRealtimeInitialized = false;

export function initProductsRealtime(): void {
  if (typeof window === 'undefined' || productsRealtimeInitialized) {
    return;
  }
  productsRealtimeInitialized = true;

  // 1. Supabase Cross-App Realtime Broadcast & Postgres Changes
  if (supabase) {
    try {
      supabase
        .channel('mex_tanim_cross_tab_sync')
        .on('broadcast', { event: 'PRODUCTS_UPDATED' }, async () => {
          memoryProductsCache = null;
          lastFetchTimestamp = 0;
          const fresh = await fetchLiveProducts(true);
          window.dispatchEvent(new CustomEvent('products_updated', { detail: fresh }));
        })
        .subscribe();

      supabase
        .channel('public:products_live_sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'products' },
          async () => {
            memoryProductsCache = null;
            lastFetchTimestamp = 0;
            const fresh = await fetchLiveProducts(true);
            window.dispatchEvent(new CustomEvent('products_updated', { detail: fresh }));
          }
        )
        .subscribe();
    } catch (err) {
      console.warn('Realtime products subscription notice:', err);
    }
  }

  // 2. Cross-Tab BroadcastChannel
  if ('BroadcastChannel' in window) {
    try {
      const bc = new BroadcastChannel('mex_tanim_store_sync');
      bc.onmessage = async (event) => {
        if (event.data?.type === 'PRODUCTS_UPDATED') {
          memoryProductsCache = null;
          lastFetchTimestamp = 0;
          const fresh = await fetchLiveProducts(true);
          window.dispatchEvent(new CustomEvent('products_updated', { detail: fresh }));
        }
      };
    } catch {}
  }

  // 3. Window Focus / Visibility Change Auto-Revalidate (instant sync when switching tabs)
  const revalidate = async () => {
    memoryProductsCache = null;
    lastFetchTimestamp = 0;
    const fresh = await fetchLiveProducts(true);
    window.dispatchEvent(new CustomEvent('products_updated', { detail: fresh }));
  };

  window.addEventListener('focus', revalidate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revalidate();
  });

  // 4. Background Heartbeat Polling every 3.5 seconds
  setInterval(() => {
    if (!document.hidden) {
      fetchLiveProducts(true).then((fresh) => {
        window.dispatchEvent(new CustomEvent('products_updated', { detail: fresh }));
      }).catch(() => {});
    }
  }, 3500);
}

/**
 * Fast single-product lookup with 0ms cache-hit return.
 */
export async function fetchProductById(id: string): Promise<Product | null> {
  const cached = getCachedProducts();
  const found = cached.find((p) => String(p.id) === String(id));
  if (found) {
    return found;
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) {
        const mapped = mapRawProduct(data);
        if (memoryProductsCache) {
          memoryProductsCache = [mapped, ...memoryProductsCache.filter((p) => p.id !== mapped.id)];
        } else {
          memoryProductsCache = [mapped];
        }
        return mapped;
      }
    } catch (e) {
      console.warn('fetchProductById exception:', e);
    }
  }

  return null;
}
