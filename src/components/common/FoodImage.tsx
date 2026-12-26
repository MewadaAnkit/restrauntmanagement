import { useState } from 'react';
import type { FoodType } from '@/types';
import { getFoodFallbackSvg } from '@/data/foodImages';
import { cn } from '@/utils/cn';

export function FoodImage({
  src,
  alt,
  type = 'veg',
  className,
}: {
  src: string;
  alt: string;
  type?: FoodType;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={failed || !src ? getFoodFallbackSvg(alt, type) : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover bg-slate-100', className)}
    />
  );
}
