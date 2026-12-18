import { describe, expect, it } from "vitest";
import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";
import { buildDashboard, perfumeStatus } from "@/presentation/ui/lib/adminDashboard";

const NOW = new Date("2026-12-17T15:00:00Z");
const DAY = 86_400_000;

function perfume(id: string, over: { category?: PerfumeDTO["category"]; stock?: boolean[]; photo?: boolean; daysAgo?: number } = {}): PerfumeDTO {
  const { category = "NICHO", stock = [true], photo = true, daysAgo = 1 } = over;
  return {
    id,
    name: `Perfume ${id}`,
    house: "Casa",
    category,
    imageUrl: photo ? `https://cdn/${id}.jpg` : null,
    presentations: stock.map((inStock, i) => ({ ml: 50 + i, inStock })),
    updatedAt: new Date(NOW.getTime() - daysAgo * DAY).toISOString(),
  } as unknown as PerfumeDTO;
}

describe("perfumeStatus", () => {
  it("prioriza agotado sobre sin foto", () => {
    expect(perfumeStatus(perfume("a", { stock: [false, false], photo: false })).health).toBe("AGOTADO");
  });
  it("marca agotado en parte con el conteo", () => {
    expect(perfumeStatus(perfume("a", { stock: [true, false, false] }))).toEqual({ health: "PARCIAL", label: "2 de 3 agotadas", tone: "amber" });
  });
  it("detecta perfumes sin foto y disponibles", () => {
    expect(perfumeStatus(perfume("a", { photo: false })).health).toBe("SIN_FOTO");
    expect(perfumeStatus(perfume("a")).health).toBe("DISPONIBLE");
  });
});

describe("buildDashboard", () => {
  const list = [
    perfume("1", { category: "NICHO", daysAgo: 1 }),
    perfume("2", { category: "ARABE", stock: [false], daysAgo: 3 }),
    perfume("3", { category: "ARABE", stock: [true, false], photo: false, daysAgo: 10 }),
    perfume("4", { category: "DISENADOR", photo: false, daysAgo: 40 }),
  ];
  const d = buildDashboard(list, NOW);

  it("cuenta familias, presentaciones, fotos y agotados", () => {
    expect(d.total).toBe(4);
    expect(d.byFamily.map((f) => [f.key, f.count])).toEqual([["NICHO", 1], ["DISENADOR", 1], ["ARABE", 2]]);
    expect(d.byFamily[2]?.share).toBe(0.5);
    expect(d.presentations).toEqual({ total: 5, inStock: 3 });
    expect(d.withoutPhoto).toBe(2);
    expect(d.soldOut).toBe(1);
    expect(d.partial).toBe(1);
  });

  it("ordena las alertas por gravedad", () => {
    expect(d.alerts.map((p) => p.id)).toEqual(["2", "3", "4"]);
  });

  it("agrupa por semana las últimas 5 semanas (lo más viejo queda fuera)", () => {
    expect(d.weekly).toHaveLength(5);
    expect(d.weekly.map((w) => w.count)).toEqual([0, 0, 0, 1, 2]);
  });

  it("muestra primero lo editado más recientemente", () => {
    expect(d.recent.map((p) => p.id)).toEqual(["1", "2", "3", "4"]);
  });
});
