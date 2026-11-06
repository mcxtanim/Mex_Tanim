'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ProductCard } from './ProductCard';
import { fetchLiveProducts, getCachedProducts } from './productService';
import { Product } from './types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type TabType = 'featured' | 'bestsellers' | 'newarrivals';

export const ProductTabsSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('featured');
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const railRef = useRef<HTMLDivElement>(null);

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

  // Stepped Interval Auto-Scroll ("থেমে থেমে স্ক্রল" - scrolls forward by 1 card step, pauses for 2.8s, then scrolls again)
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || activeTabProducts.length === 0) return;

    let isPaused = false;
    let resumeTimeout: NodeJS.Timeout;

    const pause = () => {
      isPaused = true;
      clearTimeout(resumeTimeout);
    };

    const resumeWithDelay = (delayMs = 2500) => {
      clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        isPaused = false;
      }, delayMs);
    };

    const onMouseEnter = () => pause();
    const onMouseLeave = () => resumeWithDelay(1200);
    const onTouchStart = () => pause();
    const onTouchEnd = () => resumeWithDelay(3000);

    rail.addEventListener('mouseenter', onMouseEnter);
    rail.addEventListener('mouseleave', onMouseLeave);
    rail.addEventListener('touchstart', onTouchStart, { passive: true });
    rail.addEventListener('touchend', onTouchEnd, { passive: true });

    // Step every 2.8 seconds: smoothly glide forward by 1 card, pause, repeat
    const interval = setInterval(() => {
      if (isPaused || document.hidden || !railRef.current) return;

      const el = railRef.current;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const cardWidth = firstCard?.offsetWidth || 250;
      const scrollStep = cardWidth + 16; // card width + gap
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft >= maxScroll - 15) {
        // Reached the end: loop back smoothly to start
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        // Scroll forward from right to left
        el.scrollBy({ left: scrollStep, behavior: 'smooth' });
      }
    }, 2800);

    return () => {
      clearInterval(interval);
      clearTimeout(resumeTimeout);
      rail.removeEventListener('mouseenter', onMouseEnter);
      rail.removeEventListener('mouseleave', onMouseLeave);
      rail.removeEventListener('touchstart', onTouchStart);
      rail.removeEventListener('touchend', onTouchEnd);
    };
  }, [activeTab, activeTabProducts.length]);

  const handleManualScroll = (direction: 'left' | 'right') => {
    if (railRef.current) {
      const firstCard = railRef.current.firstElementChild as HTMLElement | null;
      const cardWidth = firstCard?.offsetWidth || 250;
      const scrollStep = (cardWidth + 16) * 2;
      railRef.current.scrollBy({
        left: direction === 'left' ? -scrollStep : scrollStep,
        behavior: 'smooth',
      });
    }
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
        <div
          ref={railRef}
          className="flex space-x-3 sm:space-x-4 lg:space-x-4.5 overflow-x-auto scrollbar-none py-2 px-0.5 snap-x overscroll-x-contain scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {activeTabProducts.map((product) => (
            <div
              key={product.id}
              className="w-[calc(50%-6px)] min-w-[150px] sm:w-[220px] sm:min-w-[220px] md:w-[235px] md:min-w-[235px] lg:w-[250px] lg:min-w-[250px] shrink-0 snap-start"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center bg-white rounded-3xl border border-gray-100 p-6 text-gray-500 text-sm font-bold shadow-2xs">
          এই ট্যাবে কোনো পণ্য পাওয়া যায়নি
        </div>
      )}
    </section>
  );
};

