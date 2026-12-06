'use client';

import type { ImageProps } from 'next/image';
import Image from 'next/image';
import { useState } from 'react';

const FALLBACK = '/placeholder_location.png';

// A trip or place photo that falls back to the placeholder when it is
// missing or fails to load (deleted file, rate limit, offline).
export function SafeImage({ src, alt, ...props }: ImageProps) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      {...props}
      alt={alt}
      src={failed || !src ? FALLBACK : src}
      onError={() => setFailed(true)}
    />
  );
}
