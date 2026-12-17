import React, { useState } from 'react';
import { siteConfig } from '../config/siteConfig';

interface BrandLogoProps {
  variant?: 'dark-surface' | 'light-surface' | 'hero';
  className?: string;
}

export function BrandLogo({ variant = 'dark-surface', className = 'h-12 w-12' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const shadowClass =
    variant === 'hero' ? 'emblem-3d-hero' : 'emblem-3d-mounted';

  return (
    <span className={`emblem-medallion inline-block shrink-0 ${shadowClass} ${className}`}>
      <span className="emblem-medallion-inner w-full h-full flex items-center justify-center">
        {imgFailed ? (
          <span className="font-display font-bold text-[#F3D98B] text-base tracking-widest select-none">
            {siteConfig.brand.monogram}
          </span>
        ) : (
          <img
            src={siteConfig.brand.logoUrl}
            alt={`${siteConfig.brand.fullName} 3D Gold Medallion Seal`}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        )}
      </span>
    </span>
  );
}

export default BrandLogo;
