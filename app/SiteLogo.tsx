import Image from "next/image";

// Preserve the existing logo artwork and CSS sizing; serve responsive WebP variants.
export default function SiteLogo({ alt = "NEWSBLOOM BD" }: { alt?: string }) {
  return <Image src="/newsbloom-bd-logo.png" alt={alt} width={340} height={113}
    sizes="(max-width: 760px) 235px, 340px" quality={75} loading="eager" />;
}
