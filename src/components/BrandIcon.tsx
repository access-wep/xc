import Image from 'next/image'

export function BrandIcon({ size, className }: { size: number; className: string }) {
  return <Image src="/nezami-icon.png" alt="" width={size} height={size} unoptimized className={`block shrink-0 object-contain ${className}`} />
}
