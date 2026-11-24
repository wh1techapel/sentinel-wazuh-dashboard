import Image from "next/image";

type Props = { className?: string; alt?: string; eager?: boolean };

/**
 * SENTINEL wordmark, resized from the owner's master used in the dashboard.
 * Replace /brand/sentinel-wordmark.png with a vector master when available.
 */
export function Wordmark({ className = "w-[118px]", alt = "SENTINEL", eager = false }: Props) {
  return (
    <Image
      src="/brand/sentinel-wordmark.png"
      alt={alt}
      width={840}
      height={107}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className={`h-auto ${className}`}
    />
  );
}
