import React from 'react';

interface InfoBannerProps {
  children: React.ReactNode;
  className?: string;
}

export function InfoBanner({ children, className = '' }: InfoBannerProps) {
  return (
    <div
      className={`rounded-[14px] bg-lavender px-4 py-3.5 text-sm font-semibold leading-snug text-ink ${className}`}
    >
      {children}
    </div>
  );
}
