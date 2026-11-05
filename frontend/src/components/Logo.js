import React from 'react';

/* Logo SENTINEL (wordmark dari pemilik, latar dihapus → PNG transparan yang
   dibungkus SVG teks di public/sentinel-wordmark.svg, agar bisa ikut patch). Untuk ruang sempit (sidebar ciut, favicon)
   dipakai monogram "S" vektor dengan gaya garis kapsul yang sama. */
export function Wordmark({ height = 22, className = '' }) {
  return (
    <img
      className={`sn-wordmark ${className}`}
      src={`${process.env.PUBLIC_URL}/sentinel-wordmark.svg`}
      alt="SENTINEL"
      height={height}
      style={{ height, width: 'auto' }}
      draggable="false"
    />
  );
}

export function MonogramS({ size = 28, className = '' }) {
  return (
    <svg className={`sn-monogram ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M54 13 H24 A9.5 9.5 0 0 0 24 32 H40 A9.5 9.5 0 0 1 40 51 H8"
        fill="none"
        stroke="#EEF3FA"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
