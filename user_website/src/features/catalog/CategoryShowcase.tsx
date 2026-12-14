'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../shared/LanguageContext';
import { CategoryItem, fetchLiveCategories, isCategorySelected, getCachedCategories } from './categoryData';
import { CategoryThumbnail } from './CategoryThumbnail';
import { useSynchronizedEmbla } from './useSteppedAutoScroll';

interface CategoryShowcaseProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onCloseBrowser?: () => void;
}

export const CategoryShowcase: React.FC<CategoryShowcaseProps> = ({
  selectedCategory,
  onSelectCategory,
  onCloseBrowser,
}) => {
  const { language } = useLanguage();
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  useEffect(() => {
    // 1. Client-side cache hydration (prevents SSR hydration mismatch)
    const cached = getCachedCategories();
    if (cached.length > 0) {
      setCategories(cached);
    }

    const loadCategories = async () => {
      const liveCats = await fetchLiveCategories();
      setCategories(liveCats);
    };
    loadCategories();

    const handleCategoriesUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setCategories(e.detail);
      } else {
        loadCategories();
      }
    };

    window.addEventListener('categories_updated', handleCategoriesUpdate);
    window.addEventListener('storage', loadCategories);
    window.addEventListener('focus', loadCategories);
    return () => {
      window.removeEventListener('categories_updated', handleCategoriesUpdate);
      window.removeEventListener('storage', loadCategories);
      window.removeEventListener('focus', loadCategories);
    };
  }, []);

  const { emblaRef, scrollPrev, scrollNext } = useSynchronizedEmbla({
    itemCount: categories.length,
    resetKey: 'all-categories',
  });

  const handleScroll = (direction: 'left' | 'right') => {
    if (direction === 'left') scrollPrev();
    else scrollNext();
  };

  const handleViewAll = () => {
    onSelectCategory('all');
    if (onCloseBrowser) onCloseBrowser();
    
    // Check if products element is on page
    const prodEl = document.getElementById('products');
    if (prodEl) {
      prodEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      router.push('/categories');
    }
  };

  return (
    <section id="category-showcase" className="w-full py-1 sm:py-2 select-none">
      {/* Section Header (Matching Hunter Reference Style) */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div>
          <h2 className="text-base sm:text-lg md:text-xl font-black text-slate-900 tracking-tight">
            {language === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}
          </h2>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-2.5">
          {/* Desktop Left/Right Scroll Arrow Buttons */}
          <div className="hidden sm:flex items-center space-x-1 bg-gray-100/90 p-1 rounded-full border border-gray-200/80">
            <button
              onClick={() => handleScroll('left')}
              className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 text-slate-700 flex items-center justify-center shadow-2xs transition active:scale-95 cursor-pointer border border-gray-200/60"
              title="Scroll Left"
              aria-label="Scroll left categories"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
            <button
              onClick={() => handleScroll('right')}
              className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 text-slate-700 flex items-center justify-center shadow-2xs transition active:scale-95 cursor-pointer border border-gray-200/60"
              title="Scroll Right"
              aria-label="Scroll right categories"
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* View All Button (Matching Hunter Reference Pill) */}
          <button
            onClick={handleViewAll}
            className="text-xs font-bold text-slate-700 hover:text-black bg-gray-100 hover:bg-gray-200 transition-all flex items-center space-x-1 cursor-pointer px-3.5 py-1.5 rounded-full border border-gray-200/80 active:scale-95 shadow-2xs"
          >
            <span>{language === 'bn' ? 'সবগুলো দেখুন' : 'View All'}</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Thumbnail Carousel (Hunter Embla Reference) */}
      <div ref={emblaRef} className="overflow-hidden py-1.5 px-0.5">
        <div className="flex -ml-2.5 sm:-ml-3">
          {categories.length > 0 ? (
            categories.map((cat) => {
              const selected = isCategorySelected(selectedCategory, cat.id);

              return (
                <div
                  key={cat.id}
                  className="pl-2.5 sm:pl-3 shrink-0 grow-0 basis-1/3 sm:basis-1/4 md:basis-1/6 lg:basis-[12.5%]"
                >
                  <CategoryThumbnail
                    category={cat}
                    isSelected={selected}
                    onClick={() => onSelectCategory(cat.id)}
                  />
                </div>
              );
            })
          ) : (
            [...Array(8)].map((_, i) => (
              <div
                key={i}
                className="pl-2.5 sm:pl-3 shrink-0 grow-0 basis-1/3 sm:basis-1/4 md:basis-1/6 lg:basis-[12.5%]"
              >
                <div className="rounded-2xl sm:rounded-3xl p-3 w-full aspect-square bg-gray-100/80 animate-pulse border border-gray-200/60 shadow-2xs flex flex-col items-center justify-between">
                  <div className="w-3/4 h-3/4 rounded-full bg-gray-200/80 mt-1" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
