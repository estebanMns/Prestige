import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Permission } from "@/core/domain/user/Role";
import { container } from "@/infrastructure/di/Container";
import { loadAdminOrders, loadAdminPerfumes } from "@/presentation/server/adminData";
import { requireActor } from "@/presentation/server/session";
import { AdminSidebar, type AdminNavGroup } from "@/presentation/ui/components/admin/AdminSidebar";
import { AdminTopbar } from "@/presentation/ui/components/admin/AdminTopbar";
import { Toast } from "@/presentation/ui/components/common/Toast";
import { perfumeStatus } from "@/presentation/ui/lib/adminDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

/**
 * Marco del panel (plantilla de Figma «Panel administrativo»): barra lateral oscura + área de trabajo.
 * El middleware ya exigió un JWT válido; aquí se vuelve a verificar (defensa en profundidad)
 * y se cargan los datos del usuario para mostrar su rol.
 */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  const user = await container().currentUser.execute({ actor }).catch(() => null);
  if (!user) redirect("/admin/login");

  const [perfumes, orders] = await Promise.all([loadAdminPerfumes(), loadAdminOrders()]);
  const pendingOrders = orders?.filter((o) => o.status === "NUEVO").length ?? 0;
  const alerts = perfumes.filter((p) => perfumeStatus(p).health !== "DISPONIBLE").length;

  const groups: AdminNavGroup[] = [
    {
      title: "Operación",
      links: [
        { href: "/admin", label: "Resumen", icon: "nav-grid" },
        ...(orders ? [{ href: "/admin/pedidos", label: "Pedidos", icon: "nav-file" as const, badge: pendingOrders }] : []),
        { href: "/admin/perfumes", label: "Perfumes", icon: "nav-box" },
        { href: "/admin/perfumes?alertas=1", label: "Inventario", icon: "nav-layers", badge: alerts },
        { href: "/admin/perfumes/nuevo", label: "Nuevo perfume", icon: "nav-tag" },
      ],
    },
    {
      title: "Gestión",
      links: [
        ...(user.permissions.includes(Permission.SettingsUpdate) ? [{ href: "/admin/ajustes", label: "Datos de la tienda", icon: "nav-settings" as const }] : []),
        { href: "/admin/seguridad", label: "Seguridad", icon: "nav-users" },
      ],
    },
  ];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      {/* useSearchParams en el menú y la barra superior: Suspense evita que toda la página espere por ellos. */}
      <Suspense fallback={<aside className="bg-[var(--adm-side)] md:h-dvh" />}>
        <AdminSidebar groups={groups} />
      </Suspense>
      <div className="flex min-w-0 flex-col">
        <Suspense fallback={<div className="h-[63px] border-b border-line bg-ink-2" />}>
          <AdminTopbar roleLabel={user.roleLabel} email={user.email} alerts={alerts} totpEnabled={user.totpEnabled} />
        </Suspense>
        <main className="min-w-0 px-5 pb-5 pt-7 md:px-8">{children}</main>
      </div>
      <Toast />
    </div>
  );
}
