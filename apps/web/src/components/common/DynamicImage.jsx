import Image from "next/image";

const OPTIMIZED_REMOTE_HOSTS = new Set([
  "images.unsplash.com",
  "res.cloudinary.com",
]);

function requiresUnoptimizedSource(src) {
  if (typeof src !== "string") return true;

  // Keep temporary upload previews and unknown external hosts on direct URLs.
  if (src.startsWith("blob:") || src.startsWith("data:")) return true;
  if (src.startsWith("/") && !src.startsWith("//")) return false;

  try {
    const url = new URL(src);
    return (
      url.protocol !== "https:" || !OPTIMIZED_REMOTE_HOSTS.has(url.hostname)
    );
  } catch {
    return true;
  }
}

export default function DynamicImage({
  src,
  alt = "",
  width = 1200,
  height = 1200,
  unoptimized,
  ...props
}) {
  if (typeof src !== "string" || !src.trim()) return null;

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      width={width}
      height={height}
      unoptimized={unoptimized ?? requiresUnoptimizedSource(src)}
    />
  );
}
