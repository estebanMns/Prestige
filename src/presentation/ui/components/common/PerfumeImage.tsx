/**
 * Muestra la foto del perfume. Si aún no tiene, no pinta nada: el recuadro conserva su fondo de color.
 * (Antes dibujaba un frasco ilustrado en SVG; con miles de perfumes sin foto recargaba la página.)
 * `illustrationClass` se mantiene en la firma por compatibilidad con quienes lo pasan.
 */
export function PerfumeImage({ imageUrl, alt }: { imageUrl: string | null; color: string; alt: string; illustrationClass?: string }) {
  if (!imageUrl) return null;
  // eslint-disable-next-line @next/next/no-img-element -- las fotos vienen de S3/CDN con su propio caché
  return <img src={imageUrl} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />;
}

export function glowFor(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return "rgba(var(--accent-rgb), .2)";
  const n = parseInt(match[1]!, 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, .32)`;
}
