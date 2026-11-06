'use client';

import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { Product } from './types';
import { fetchLiveProducts, getCachedProducts } from './productService';
import { isCategorySelected, fetchLiveCategories, getCachedCategories, CategoryItem } from './categoryData';

interface CategorySectionDef {
  id: string;
  titleEn: string;
  titleBn: string;
}

interface CategoryRowItemProps {
  section: CategorySectionDef;
  liveProducts: Product[];
  onSelectCategory?: (category: string) => void;
}

const CategoryRowItem: React.FC<CategoryRowItemProps> = ({
  section,
  liveProducts,
  onSelectCategory,
}) => {
  const router = useRouter();
  const railRef = useRef<HTMLDivElement>(null);

  // Filter live products belonging to this category (only real products, strictly unique by ID)
  const products = React.useMemo(() => {
    const seen = new Set<string>();
    return liveProducts.filter((p) => {
      if (!isCategorySelected(p.category, section.id)) return false;
      const id = String(p.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [liveProducts, section.id]);
  if (products.length === 0) {
    return null;
  }

  const handleScroll = (direction: 'left' | 'right') => {
    const rail = railRef.current;
    if (!rail) return;
    const scrollAmount = rail.clientWidth * 0.75;
    rail.scrollBy({ left: direction === 'right' ? scrollAmount : -scrollAmount, behavior: 'smooth' });
  };

  const handleViewAll = () => {
    if (onSelectCategory) {
      onSelectCategory(section.id);
    } else {
      router.push(`/categories?cat=${section.id}`);
    }
  };

  return (
    <section className="space-y-3 sm:space-y-4">
      {/* Category Row Header (Matching Hunter Reference Screenshot) */}
      <div className="flex items-center justify-between pb-1">
        <h3 className="text-lg sm:text-xl md:text-2xl font-black text-[#0B1A30] tracking-tight uppercase">
          {section.titleEn}
        </h3>

        <div className="flex items-center space-x-2">
          {/* Desktop Left/Right Scroll Arrows */}
          {products.length > 2 && (
            <div className="hidden sm:flex items-center space-x-1">
              <button
                onClick={() => handleScroll('left')}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-black hover:text-white text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer border border-gray-200/60 active:scale-95"
                title="Previous"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <button
                onClick={() => handleScroll('right')}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-black hover:text-white text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer border border-gray-200/60 active:scale-95"
                title="Next"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          )}

          {/* View All Pill Button (Matching Reference) */}
          <button
            onClick={handleViewAll}
            className="text-xs font-bold text-slate-800 hover:text-black bg-[#E5E7EB] hover:bg-gray-300 transition-all flex items-center space-x-1 cursor-pointer px-3.5 py-1 rounded-full border border-gray-300/60 active:scale-95 shadow-2xs"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Horizontal Product Rail (ONLY Real Products, Exactly Once, No Duplicates) */}
      <div
        ref={railRef}
        className="flex space-x-3 sm:space-x-4 lg:space-x-4.5 overflow-x-auto scrollbar-none py-1.5 px-0.5 overscroll-x-contain scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[calc(50%-6px)] min-w-[150px] sm:w-[220px] sm:min-w-[220px] md:w-[235px] md:min-w-[235px] lg:w-[250px] lg:min-w-[250px] shrink-0"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};

interface CategoryProductsSectionProps {
  onSelectCategory?: (category: string) => void;
}

export const CategoryProductsSection: React.FC<CategoryProductsSectionProps> = ({
  onSelectCategory,
}) => {
  const [liveProducts, setLiveProducts] = React.useState<Product[]>([]);
  const [categories, setCategories] = React.useState<CategoryItem[]>([]);

  React.useEffect(() => {
    // 1. Client-side cache hydration
    const cachedProds = getCachedProducts();
    const cachedCats = getCachedCategories();
    if (cachedProds.length > 0) setLiveProducts(cachedProds);
    if (cachedCats.length > 0) setCategories(cachedCats);

    const loadData = async () => {
      const [prods, cats] = await Promise.all([
        fetchLiveProducts(),
        fetchLiveCategories(),
      ]);
      setLiveProducts(prods);
      setCategories(cats);
    };
    loadData();

    const handleProductsUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setLiveProducts(e.detail);
      } else {
        loadData();
      }
    };

    const handleCategoriesUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setCategories(e.detail);
      } else {
        loadData();
      }
    };

    window.addEventListener('products_updated', handleProductsUpdate);
    window.addEventListener('categories_updated', handleCategoriesUpdate);
    window.addEventListener('storage', loadData);
    window.addEventListener('focus', loadData);

    return () => {
      window.removeEventListener('products_updated', handleProductsUpdate);
      window.removeEventListener('categories_updated', handleCategoriesUpdate);
      window.removeEventListener('storage', loadData);
      window.removeEventListener('focus', loadData);
    };
  }, []);

  // Compute sections to display: only categories that have real products in liveProducts
  const displaySections = React.useMemo(() => {
    const sections: CategorySectionDef[] = [];
    const seenCatIds = new Set<string>();

    for (const cat of categories) {
      if (isCategorySelected(cat.id, 'all') || isCategorySelected(cat.id, 'combo-offers')) continue;
      const matchingLive = liveProducts.filter((p) => isCategorySelected(p.category, cat.id));
      if (matchingLive.length > 0 && !seenCatIds.has(cat.id)) {
        seenCatIds.add(cat.id);
        sections.push({
          id: cat.id,
          titleEn: cat.nameEn,
          titleBn: cat.nameBn,
        });
      }
    }

    return sections;
  }, [categories, liveProducts]);

  return (
    <div className="space-y-8 sm:space-y-10 pt-2 pb-6">
      {displaySections.map((section) => (
        <CategoryRowItem
          key={section.id}
          section={section}
          liveProducts={liveProducts}
          onSelectCategory={onSelectCategory}
        />
      ))}
    </div>
  );
};

export default CategoryProductsSection;

