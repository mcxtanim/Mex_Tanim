'use client';

import React from 'react';
import { CategoryItem, getCategoryName, getSvgImageForSlug } from './categoryData';
import { useLanguage } from '../shared/LanguageContext';

export interface CategoryThumbnailProps {
  category: CategoryItem;
  isSelected?: boolean;
  onClick?: () => void;
  variant?: 'card' | 'icon';
  className?: string;
  count?: number;
}

export const CategoryThumbnail: React.FC<CategoryThumbnailProps> = ({
  category,
  isSelected = false,
  onClick,
  variant = 'card',
  className = '',
  count,
}) => {
  const { language } = useLanguage();
  const catName = language === 'bn'
    ? (category.nameBn || getCategoryName(category.id, 'bn'))
    : (category.nameEn || getCategoryName(category.id, 'en'));

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const fallback = getSvgImageForSlug(category.id);
    if (!e.currentTarget.src.includes(fallback)) {
      e.currentTarget.src = fallback;
    }
  };

  if (variant === 'icon') {
    return (
      <div
        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center p-1.5 aspect-square transition-transform duration-300 group-hover:scale-110 ${
          isSelected
            ? 'bg-black text-white shadow-md'
            : category.colorClass
        } ${className}`}
      >
        <img
          src={category.image}
          alt={category.nameEn}
          onError={handleImageError}
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain group-hover:scale-110 transition-transform"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full text-center flex flex-col items-center justify-start group cursor-pointer transition-all duration-200 ${className}`}
    >
      {/* Light Gray Gradient Rounded Square Box for Category Icon (Matching Hunter Reference Style) */}
      <div
        className={`w-full aspect-square rounded-2xl sm:rounded-3xl flex items-center justify-center p-2.5 sm:p-3 transition-all duration-300 ${
          isSelected
            ? 'bg-white border-2 border-slate-900 shadow-md ring-2 ring-slate-900/10 scale-102'
            : 'bg-gradient-to-b from-[#E4E6EB] via-[#F1F3F5] to-[#FAFAFA] hover:from-[#DCDFE6] hover:to-white border border-gray-200/60 shadow-2xs active:scale-95'
        }`}
      >
        <img
          src={category.image}
          alt={category.nameEn}
          onError={handleImageError}
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow-xs"
        />
      </div>

      {/* Category Name in Bold Uppercase Below the Square Box */}
      <span className="text-[10px] sm:text-xs font-black uppercase text-slate-800 group-hover:text-black tracking-tight text-center mt-2 sm:mt-2.5 truncate w-full transition-colors block">
        {catName}
      </span>
    </button>
  );
};

export default CategoryThumbnail;
