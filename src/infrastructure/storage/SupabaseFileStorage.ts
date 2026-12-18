import "server-only";
import type { FileStorage } from "@/core/application/ports/services";

/**
 * Fotos en Supabase Storage (bucket público) con subida directa desde el navegador.
 * El servidor pide a Supabase una URL de subida firmada para una clave concreta; el navegador
 * envía el archivo con PUT a esa URL sin conocer ninguna credencial.
 * La clave secreta (service role) solo vive en el servidor: nunca debe llevar el prefijo NEXT_PUBLIC_.
 */
export class SupabaseFileStorage implements FileStorage {
  private readonly baseUrl: string;

  constructor(
    projectUrl: string,
    private readonly serviceRoleKey: string,
    private readonly bucket: string,
  ) {
    this.baseUrl = projectUrl.replace(/\/$/, "");
  }

  async createUploadUrl(key: string) {
    const response = await fetch(`${this.baseUrl}/storage/v1/object/upload/sign/${this.bucket}/${key}`, {
      method: "POST",
      headers: this.headers(),
    });
    if (!response.ok) throw new Error(`Supabase Storage no entregó la URL de subida (${response.status}).`);
    const { url } = (await response.json()) as { url: string };
    return { uploadUrl: `${this.baseUrl}/storage/v1${url}`, method: "PUT" as const };
  }

  publicUrl(key: string): string {
    return `${this.baseUrl}/storage/v1/object/public/${this.bucket}/${key}`;
  }

  async delete(key: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/storage/v1/object/${this.bucket}`, {
      method: "DELETE",
      headers: { ...this.headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: [key] }),
    });
    if (!response.ok) throw new Error(`Supabase Storage no pudo borrar la foto (${response.status}).`);
  }

  private headers(): Record<string, string> {
    return { Authorization: `Bearer ${this.serviceRoleKey}`, apikey: this.serviceRoleKey };
  }
}
