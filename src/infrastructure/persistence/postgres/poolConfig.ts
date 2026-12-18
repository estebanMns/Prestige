import { readFileSync } from "node:fs";
import type { PoolConfig } from "pg";

/**
 * Configuración de la conexión a PostgreSQL a partir de DATABASE_URL.
 * Si la URL pide SSL (sslmode distinto de "disable"), el certificado del servidor se verifica.
 * Para Supabase, descarga su certificado (Project Settings → Database → SSL Configuration) y pásalo en
 * DATABASE_SSL_CA (contenido del .pem, para hosting sin archivo en disco, como Vercel) o en
 * DATABASE_SSL_CA_FILE (ruta al archivo).
 * Los parámetros de la URL se quitan y el SSL se pasa explícito, para que el comportamiento sea el mismo
 * en desarrollo y en producción.
 *
 * No importa "server-only": la usan también los scripts de migración y de seed, que corren fuera de Next.js.
 */
export function createPoolConfig(
  databaseUrl: string,
  caFile = process.env.DATABASE_SSL_CA_FILE,
  caPem = process.env.DATABASE_SSL_CA,
): PoolConfig {
  const url = new URL(databaseUrl);
  const sslmode = url.searchParams.get("sslmode");
  url.search = "";

  // En las variables de hosting el PEM suele llegar con los saltos de línea escapados como "\n".
  const ca = caPem ? toPem(caPem) : caFile ? readFileSync(caFile, "utf8") : undefined;
  const usesSsl = sslmode !== null && sslmode !== "disable";
  return {
    connectionString: url.toString(),
    ssl: usesSsl ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : undefined,
    max: 10,
    connectionTimeoutMillis: 10_000,
  };
}

/**
 * Normaliza el certificado pegado en una variable de entorno: acepta saltos de línea reales o escritos
 * como "\n", y también solo el bloque base64 sin las líneas BEGIN/END (se las agrega).
 */
function toPem(value: string): string {
  const text = value.replace(/\\n/g, "\n").trim();
  if (text.includes("-----BEGIN CERTIFICATE-----")) return text;
  const body = text.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n") ?? "";
  return `-----BEGIN CERTIFICATE-----\n${body}\n-----END CERTIFICATE-----\n`;
}
