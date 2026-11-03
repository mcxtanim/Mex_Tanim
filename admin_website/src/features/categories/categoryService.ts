import { Category, CategoryFormData } from "./types";
import { supabase } from "../../lib/supabase";

const STORAGE_KEY = "mex_tanim_admin_categories";

export interface LinkedProduct {
  id: string;
  title: string;
  price: number;
  image: string;
}

let memoryCategoriesCache: Category[] | null = null;
let lastCategoriesFetchTimestamp = 0;
let inFlightCategoriesPromise: Promise<Category[]> | null = null;

export function getStoredCategories(): Category[] {
  if (memoryCategoriesCache && memoryCategoriesCache.length > 0) {
    return memoryCategoriesCache;
  }
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : [];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCategoriesCache = parsed;
    }
    return parsed;
  } catch (error) {
    console.error("Error reading categories from localStorage", error);
    return [];
  }
}

export function saveStoredCategories(categories: Category[]): void {
  memoryCategoriesCache = categories;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch (error) {
    console.warn("localStorage quota exceeded for categories, saving lightweight cache...", error);
    try {
      const lightweight = categories.map((c) => ({
        ...c,
        image: c.image && c.image.startsWith("data:image") ? "" : c.image,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
    } catch (e) {
      console.warn("Could not save categories to localStorage, skipping local cache.", e);
    }
  }
}

export async function fetchLinkedProductsForCategory(
  categorySlug: string,
  categoryId?: string
): Promise<LinkedProduct[]> {
  if (!supabase) return [];
  try {
    const filter = categoryId
      ? `category.eq.${categorySlug},category.eq.${categoryId}`
      : `category.eq.${categorySlug}`;

    const { data, error } = await supabase
      .from("products")
      .select("id, title, price, image_url, category")
      .or(filter);

    if (error || !data) return [];

    return data.map((item: any) => ({
      id: String(item.id),
      title: item.title || item.name || "Product",
      price: Number(item.price) || 0,
      image: item.image_url || item.image || "",
    }));
  } catch (err) {
    console.warn("fetchLinkedProductsForCategory error:", err);
    return [];
  }
}

export async function fetchCategoriesFromSupabase(forceRefresh = false): Promise<Category[]> {
  if (!forceRefresh && memoryCategoriesCache && memoryCategoriesCache.length > 0 && Date.now() - lastCategoriesFetchTimestamp < 60000) {
    return memoryCategoriesCache;
  }

  if (inFlightCategoriesPromise) {
    return inFlightCategoriesPromise;
  }

  inFlightCategoriesPromise = (async () => {
    if (!supabase) return getStoredCategories();
    try {
      const [catRes, prodRes] = await Promise.all([
        supabase.from("categories").select("*").order("name", { ascending: true }),
        supabase.from("products").select("category"),
      ]);

      if (catRes.error) {
        console.warn("Supabase categories fetch error:", catRes.error);
        return getStoredCategories();
      }

      const catData = catRes.data || [];
      const prodData = prodRes.data || [];

      let productMap: Record<string, number> = {};
      if (Array.isArray(prodData)) {
        prodData.forEach((p: any) => {
          const catKey = String(p.category || "").toLowerCase();
          if (catKey) {
            productMap[catKey] = (productMap[catKey] || 0) + 1;
          }
        });
      }

      const mapped: Category[] = catData.map((item: any) => {
        const slug = item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const catId = String(item.id);
        const realCount = (productMap[slug.toLowerCase()] || 0) + (productMap[catId.toLowerCase()] || 0);

        return {
          id: catId,
          name: item.name || "",
          name_bn: item.name_bn || "",
          slug: slug,
          description: item.description || "",
          image: item.image_url || item.image || "",
          productCount: realCount > 0 ? realCount : Number(item.product_count || item.productCount) || 0,
        };
      });

      lastCategoriesFetchTimestamp = Date.now();
      saveStoredCategories(mapped);
      return mapped;
    } catch (err) {
      console.warn("Supabase fetch categories error:", err);
      return getStoredCategories();
    }
  })().finally(() => {
    inFlightCategoriesPromise = null;
  });

  return inFlightCategoriesPromise;
}

export async function fetchCategoryById(id: string): Promise<Category | null> {
  const stored = getStoredCategories();
  const found = stored.find((c) => c.id === id || c.slug === id);
  if (found) {
    return found;
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .or(`id.eq.${id},slug.eq.${id}`)
        .maybeSingle();

      if (!error && data) {
        const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const mapped: Category = {
          id: String(data.id),
          name: data.name || "",
          name_bn: data.name_bn || "",
          slug,
          description: data.description || "",
          image: data.image_url || data.image || "",
          productCount: Number(data.product_count) || 0,
        };
        if (memoryCategoriesCache) {
          memoryCategoriesCache = [mapped, ...memoryCategoriesCache.filter((c) => c.id !== mapped.id)];
        } else {
          memoryCategoriesCache = [mapped];
        }
        return mapped;
      }
    } catch (err) {
      console.warn("fetchCategoryById exception:", err);
    }
  }

  return null;
}

function notifyCategoriesUpdated(categories: Category[]) {
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("categories_updated", { detail: categories }));
    } catch {}
    if ("BroadcastChannel" in window) {
      try {
        const bc = new BroadcastChannel("mex_tanim_store_sync");
        bc.postMessage({ type: "CATEGORIES_UPDATED" });
        bc.close();
      } catch {}
    }
    if (supabase) {
      try {
        const channel = supabase.channel("mex_tanim_cross_tab_sync");
        channel.subscribe((status) => {
          if (status === "SUBSCRIBED") {
            channel.send({
              type: "broadcast",
              event: "CATEGORIES_UPDATED",
              payload: { timestamp: Date.now() },
            });
          }
        });
      } catch (err) {
        console.warn("Realtime category sync notification error:", err);
      }
    }
  }
}

export async function createCategory(
  formData: CategoryFormData,
  existingCategories: Category[]
): Promise<Category[]> {
  const rawSlug = formData.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const baseSlug = rawSlug || `cat-${Date.now().toString(36)}`;
  let finalSlug = baseSlug;
  if (existingCategories.some((c) => c.slug === finalSlug)) {
    finalSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  const newId = `cat-${Date.now()}`;
  const newCat: Category = {
    id: newId,
    name: formData.name,
    name_bn: formData.name_bn,
    slug: finalSlug,
    description: formData.description,
    image: formData.image,
    productCount: 0,
  };

  if (supabase) {
    try {
      const { error } = await supabase.from("categories").insert({
        id: newId,
        name: formData.name,
        name_bn: formData.name_bn || null,
        slug: finalSlug,
        description: formData.description || null,
        image_url: formData.image || null,
        product_count: 0,
      });
      if (error) {
        console.error("Supabase category insert error:", error);
        throw new Error(error.message || "Failed to save category to database");
      }
    } catch (err: any) {
      console.error("Supabase category insert exception:", err);
      throw err;
    }
  }

  const seenIds = new Set<string>();
  const updated = [newCat, ...existingCategories].filter((c) => {
    const id = String(c.id);
    if (seenIds.has(id)) return false;
    seenIds.add(id);
    return true;
  });

  saveStoredCategories(updated);
  notifyCategoriesUpdated(updated);
  return updated;
}

export async function updateCategory(
  id: string,
  formData: CategoryFormData,
  existingCategories: Category[]
): Promise<Category[]> {
  const rawSlug = formData.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const slug = rawSlug || id;

  if (supabase) {
    try {
      const { error } = await supabase
        .from("categories")
        .update({
          name: formData.name,
          name_bn: formData.name_bn || null,
          slug,
          description: formData.description || null,
          image_url: formData.image || null,
        })
        .eq("id", id);
      if (error) {
        console.error("Supabase category update error:", error);
        throw new Error(error.message || "Failed to update category in database");
      }
    } catch (err: any) {
      console.error("Supabase category update exception:", err);
      throw err;
    }
  }

  const updated = existingCategories.map((cat) =>
    cat.id === id
      ? { ...cat, name: formData.name, name_bn: formData.name_bn, description: formData.description, image: formData.image, slug }
      : cat
  );
  saveStoredCategories(updated);
  notifyCategoriesUpdated(updated);
  return updated;
}

export async function deleteCategory(
  id: string,
  existingCategories: Category[]
): Promise<Category[]> {
  const updated = existingCategories.filter((c) => c.id !== id);
  saveStoredCategories(updated);
  notifyCategoriesUpdated(updated);

  if (supabase) {
    try {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) console.error("Supabase category delete error:", error);
    } catch (err) {
      console.error("Supabase category delete exception:", err);
    }
  }

  return updated;
}
