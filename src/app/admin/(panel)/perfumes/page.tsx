import Link from "next/link";
import { Permission, RolePolicy } from "@/core/domain/user/Role";
import { loadAdminPerfumes } from "@/presentation/server/adminData";
import { formatCount } from "@/presentation/ui/lib/adminDashboard";
import { AdminIcon } from "@/presentation/ui/components/admin/AdminIcon";
import { PerfumeTable, type FamilyFilter } from "@/presentation/ui/components/admin/PerfumeTable";
import { requireActor } from "@/presentation/server/session";

const FAMILIES = new Set(["NICHO", "DISENADOR", "ARABE"]);

/** Lista completa de perfumes. Con ?alertas=1 muestra el inventario por revisar; con ?familia=NICHO filtra por familia. */
export default async function PerfumesPage({ searchParams }: { searchParams: Promise<{ alertas?: string; familia?: string }> }) {
  const { alertas, familia } = await searchParams;
  const actor = await requireActor();
  const perfumes = await loadAdminPerfumes();
  const onlyAlerts = alertas === "1";
  const initialFamily = (familia && FAMILIES.has(familia) ? familia : "TODAS") as FamilyFilter;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="eyebrow m-0 whitespace-pre text-accent">{onlyAlerts ? "//  INVENTARIO" : "//  CATÁLOGO"}</p>
          <h1 className="m-0 text-[30px] leading-[40px] tracking-[-1.6px] text-fg md:text-4xl md:leading-[48px]">
            {onlyAlerts ? "Alertas de inventario" : "Perfumes publicados"}
          </h1>
          <p className="m-0 text-sm leading-[19px] text-muted">
            {onlyAlerts
              ? "Perfumes agotados, con presentaciones agotadas o sin foto."
              : `${formatCount(perfumes.length)} perfumes en el catálogo. Busca, edita o elimina.`}
          </p>
        </div>
        <Link href="/admin/perfumes/nuevo" className="btn">
          <AdminIcon name="plus" size={16} />
          Nuevo perfume
        </Link>
      </div>
      <PerfumeTable
        key={`${onlyAlerts}-${initialFamily}`}
        perfumes={perfumes}
        canDelete={RolePolicy.allows(actor.role, Permission.PerfumeDelete)}
        initialAlertsOnly={onlyAlerts}
        initialFamily={initialFamily}
      />
    </div>
  );
}
