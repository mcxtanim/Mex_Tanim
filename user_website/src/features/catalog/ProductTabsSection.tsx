'use client';

import React, { useState, useEffect } from 'react';
import { ProductCard } from './ProductCard';
import { fetchLiveProducts, getCachedProducts } from './productService';
import { Product } from './types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSynchronizedEmbla } from './useSteppedAutoScroll';

type TabType = 'featured' | 'bestsellers' | 'newarrivals';

export const ProductTabsSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('featured');
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    // 1. Client-side cache hydration
    const cachedProds = getCachedProducts();
    if (cachedProds.length > 0) {
      setAllProducts(cachedProds);
    }

    const loadData = async () => {
      const prods = await fetchLiveProducts();
      setAllProducts(prods);
    };
    loadData();

    const handleProductsUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setAllProducts(e.detail);
      } else {
        loadData();
      }
    };

    window.addEventListener('products_updated', handleProductsUpdate);
    window.addEventListener('storage', loadData);
    window.addEventListener('focus', loadData);
    return () => {
      window.removeEventListener('products_updated', handleProductsUpdate);
      window.removeEventListener('storage', loadData);
      window.removeEventListener('focus', loadData);
    };
  }, []);

  // Use only real products added in admin/Supabase, deduplicated by ID
  const mergedProducts = React.useMemo(() => {
    const seen = new Set<string>();
    return allProducts.filter((p) => {
      const id = String(p.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [allProducts]);

  const activeTabProducts = React.useMemo(() => {
    return mergedProducts.filter((p) => {
      if (activeTab === 'featured') return p.isFeatured === true || (!p.isFeatured && !p.isBestSeller && !p.isNewArrival);
      if (activeTab === 'bestsellers') return p.isBestSeller === true;
      if (activeTab === 'newarrivals') return p.isNewArrival === true;
      return true;
    });
  }, [mergedProducts, activeTab]);

  const { emblaRef, scrollPrev, scrollNext } = useSynchronizedEmbla({
    itemCount: activeTabProducts.length,
    resetKey: activeTab,
  });

  const handleManualScroll = (direction: 'left' | 'right') => {
    if (direction === 'left') scrollPrev();
    else scrollNext();
  };

  return (
    <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Section Header: Bengali Title, Subtitle, and Clean Underlined Tabs (Matching Reference Image) */}
      <div className="text-center space-y-1.5 sm:space-y-2 relative">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
          ফিচার্ড পণ্য
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          আপনার পছন্দের পণ্য দেখে নিন!
        </p>

        {/* Centered Minimalist Underlined Tabs with Arrow Controls */}
        <div className="relative flex items-center justify-center pt-2 sm:pt-3 border-b border-gray-200/80">
          <div className="flex items-center space-x-6 sm:space-x-10">
            <button
              onClick={() => setActiveTab('featured')}
              className={`text-xs sm:text-sm md:text-base transition-all pb-2 cursor-pointer ${
                activeTab === 'featured'
                  ? 'font-black text-slate-900 border-b-2 border-slate-900 -mb-px'
                  : 'font-semibold text-slate-400 hover:text-slate-700'
              }`}
            >
              ফিচার্ড
            </button>

            <button
              onClick={() => setActiveTab('bestsellers')}
              className={`text-xs sm:text-sm md:text-base transition-all pb-2 cursor-pointer ${
                activeTab === 'bestsellers'
                  ? 'font-black text-slate-900 border-b-2 border-slate-900 -mb-px'
                  : 'font-semibold text-slate-400 hover:text-slate-700'
              }`}
            >
              বেস্টসেলার
            </button>

            <button
              onClick={() => setActiveTab('newarrivals')}
              className={`text-xs sm:text-sm md:text-base transition-all pb-2 cursor-pointer ${
                activeTab === 'newarrivals'
                  ? 'font-black text-slate-900 border-b-2 border-slate-900 -mb-px'
                  : 'font-semibold text-slate-400 hover:text-slate-700'
              }`}
            >
              নতুন এসেছে
            </button>
          </div>

          {/* Desktop Manual Carousel Arrow Buttons */}
          <div className="hidden sm:flex items-center space-x-1.5 absolute right-0 bottom-2">
            <button
              onClick={() => handleManualScroll('left')}
              className="w-7 h-7 rounded-full bg-gray-100 hover:bg-black hover:text-white text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer border border-gray-200/60 active:scale-95"
              title="Previous"
              aria-label="Scroll left products"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
            <button
              onClick={() => handleManualScroll('right')}
              className="w-7 h-7 rounded-full bg-gray-100 hover:bg-black hover:text-white text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer border border-gray-200/60 active:scale-95"
              title="Next"
              aria-label="Scroll right products"
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>

      {/* Stepped Horizontal Carousel Rail ("থেমে থেমে স্ক্রল" - 2 Cards Visible on Mobile) */}
      {activeTabProducts.length > 0 ? (
        <div ref={emblaRef} className="overflow-hidden py-2 px-0.5">
          <div className="flex -ml-3 sm:-ml-4">
            {activeTabProducts.map((product) => (
              <div
                key={product.id}
                className="pl-3 sm:pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 shrink-0 grow-0"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center bg-white rounded-3xl border border-gray-100 p-6 text-gray-500 text-sm font-bold shadow-2xs">
          এই ট্যাবে কোনো পণ্য পাওয়া যায়নি
        </div>
      )}
    </section>
  );
};

