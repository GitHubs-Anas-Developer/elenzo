import Image from "next/image";
import { BRAND_ASSETS, BRAND_NAME } from "@/config/brand";

export default function BrandMark({ className = "h-6 w-6" }) {
  return (
    <Image
      src={BRAND_ASSETS.icon}
      alt={`${BRAND_NAME} icon`}
      width={64}
      height={64}
      className={`object-contain ${className}`}
    />
  );
}
