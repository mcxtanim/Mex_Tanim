'use client';

import React, { useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { Product } from './types';
import { fetchLiveProducts, getCachedProducts } from './productService';

interface ComboOfferSectionProps {
  onSelectCategory?: (category: string) => void;
}

export const ComboOfferSection: React.FC<ComboOfferSectionProps> = ({ onSelectCategory }) => {
  const router = useRouter();
  const railRef = useRef<HTMLDivElement>(null);
  const [comboProducts, setComboProducts] = useState<Product[]>([]);

  useEffect(() => {
    const isCombo = (p: Product) =>
      p.isComboOffer === true ||
      p.category === 'combo-offers' ||
      p.category === 'combo' ||
      p.category === 'combos';

    const cached = getCachedProducts();
    const cachedCombos = cached.filter(isCombo);
    if (cachedCombos.length > 0) {
      setComboProducts(cachedCombos);
    }

    const loadCombos = async () => {
      const allProds = await fetchLiveProducts();
      const liveCombos = allProds.filter(isCombo);
      setComboProducts(liveCombos);
    };
    loadCombos();

    const handleProductsUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        const liveCombos = e.detail.filter(isCombo);
        setComboProducts(liveCombos);
      } else {
        loadCombos();
      }
    };

    window.addEventListener('products_updated', handleProductsUpdate);
    window.addEventListener('storage', loadCombos);
    window.addEventListener('focus', loadCombos);
    return () => {
      window.removeEventListener('products_updated', handleProductsUpdate);
      window.removeEventListener('storage', loadCombos);
      window.removeEventListener('focus', loadCombos);
    };
  }, []);

  const handleScroll = (direction: 'left' | 'right') => {
    const rail = railRef.current;
    if (!rail || comboProducts.length === 0) return;
    const scrollAmount = rail.clientWidth * 0.75;
    rail.scrollBy({
      left: direction === 'right' ? scrollAmount : -scrollAmount,
      behavior: 'smooth',
    });
  };

  const handleViewAll = () => {
    if (onSelectCategory) {
      onSelectCategory('combo-offers');
    } else {
      router.push('/categories?cat=combo-offers');
    }
  };

  const uniqueCombos = React.useMemo(() => {
    const seen = new Set<string>();
    return comboProducts.filter((p) => {
      const id = String(p.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [comboProducts]);

  if (uniqueCombos.length === 0) return null;

  return (
    <section className="space-y-3 sm:space-y-4">
      {/* Category Row Header */}
      <div className="flex items-center justify-between pb-1">
        <h3 className="text-lg sm:text-xl md:text-2xl font-black text-[#0B1A30] tracking-tight uppercase">
          COMBO OFFER
        </h3>

        <div className="flex items-center space-x-2">
          {/* Desktop Left/Right Scroll Arrows */}
          {uniqueCombos.length > 2 && (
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

          {/* View All Pill Button */}
          <button
            onClick={handleViewAll}
            className="text-xs font-bold text-slate-800 hover:text-black bg-[#E5E7EB] hover:bg-gray-300 transition-all flex items-center space-x-1 cursor-pointer px-3.5 py-1 rounded-full border border-gray-300/60 active:scale-95 shadow-2xs"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Horizontal Product Rail (Real products only, exactly once) */}
      <div
        ref={railRef}
        className="flex space-x-3 sm:space-x-4 lg:space-x-4.5 overflow-x-auto scrollbar-none py-1.5 px-0.5 overscroll-x-contain scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {uniqueCombos.map((product) => (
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

export default ComboOfferSection;
