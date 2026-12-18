import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad aplicadas a todas las respuestas.
 * La CSP permite los scripts propios de Next.js, las fotos de Supabase Storage (img-src),
 * la subida directa a Supabase con URL firmada (connect-src) y la API de la propia aplicación.
 * SUPABASE_URL debe estar definida al compilar (en Vercel: Environment Variables).
 */
const supabaseHost = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  // wasm-unsafe-eval: solo permite compilar WebAssembly (decodificador del modelo 3D), no eval de JavaScript.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHost}`.trim(),
  "font-src 'self' data:",
  // blob: lo usa three.js para leer las texturas embebidas del modelo 3D (el archivo ya viene del mismo origen).
  `connect-src 'self' blob: ${supabaseHost}`.trim(),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["argon2", "pg"],
  images: {
    remotePatterns: supabaseHost ? [new URL(`${supabaseHost}/storage/v1/object/public/**`)] : [],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // El modelo 3D pesa ~18 MB: que el navegador lo guarde un día evita descargarlo en cada visita.
      { source: "/perfume.glb", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
