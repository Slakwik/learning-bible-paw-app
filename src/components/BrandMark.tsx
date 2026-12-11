import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'sm' }) => {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'lg'
      ? 'w-12 h-12 rounded-xl'
      : size === 'md'
        ? 'w-9 h-9 rounded-lg'
        : 'w-7 h-7 rounded-md';

  if (imgError) {
    return (
      <span
        className={`${dims} inline-flex items-center justify-center bg-[#151921] border border-[#D4A553]/30 text-[#D4A553] shrink-0`}
        aria-hidden="true"
      >
        <BookOpen className="w-4 h-4" />
      </span>
    );
  }

  return (
    <img
      src={assetUrl('/src/assets/images/brand_logo_1797019593112.jpg')}
      alt="Логотип Слово"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${dims} object-cover shrink-0 border border-white/10`}
    />
  );
};
