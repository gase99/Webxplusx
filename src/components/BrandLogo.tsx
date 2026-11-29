import { useId } from 'react';

/**
 * A-Cut 2Dpro — لوگوی برند (آیکون مربعی)
 * ======================================
 * همان طرح فایل `public/logo.svg` (چهار قطعهٔ ورق + خط‌چین نارنجی برش + حرف A)
 * به‌صورت SVG درون‌خطی تا بدون درخواست شبکه و در هر اندازه‌ای واضح بماند.
 * رنگ‌های برند: سرمه‌ای #0B2545، آبی #1D4E89، آبی روشن #38BDF8، نارنجی #F59E0B.
 */
export default function BrandLogo({ className = 'h-10 w-10', title }: { className?: string; title?: string }) {
  const gradientId = `acut-logo-bg-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0B2545" />
          <stop offset="1" stopColor="#1D4E89" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#${gradientId})`} />
      <rect x="96" y="96" width="154" height="130" rx="14" fill="#FFFFFF" />
      <rect x="96" y="238" width="154" height="178" rx="14" fill="#38BDF8" />
      <rect x="262" y="96" width="154" height="198" rx="14" fill="#7DD3FC" />
      <rect x="262" y="306" width="154" height="110" rx="14" fill="#FFFFFF" />
      <path
        d="M256 84V428M90 232H256M256 300H422"
        stroke="#F59E0B"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="14 10"
        fill="none"
      />
      <path
        d="M305 262L339 152L373 262M318 228H360"
        stroke="#0B2545"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
