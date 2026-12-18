import { describe, expect, it } from "vitest";
import type { OrderDTO } from "@/core/application/dto/OrderDTO";
import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";
import { buildDashboard, buildOrderStats, formatChange, perfumeStatus } from "@/presentation/ui/lib/adminDashboard";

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
  const d = buildDashboard(list);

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
});

function order(id: string, status: OrderDTO["status"], createdAt: string, totalCop = 100000): OrderDTO {
  return { id, status, createdAt, totalCop, paid: ["PAGO_CONFIRMADO", "ENVIADO", "ENTREGADO"].includes(status) } as unknown as OrderDTO;
}

describe("buildOrderStats", () => {
  // NOW = 17 dic 2026, 10:00 en Bogotá. Más recientes primero, como los entrega el repositorio.
  const orders = [
    order("a", "NUEVO", "2026-12-17T12:00:00Z"),
    order("b", "NUEVO", "2026-12-10T12:00:00Z"),
    order("c", "PAGO_CONFIRMADO", "2026-12-09T12:00:00Z", 250000),
    order("d", "ENTREGADO", "2026-12-02T12:00:00Z", 300000),
    order("e", "CANCELADO", "2026-12-01T12:00:00Z"),
    order("f", "ENTREGADO", "2026-11-20T12:00:00Z"),
    order("g", "ENTREGADO", "2026-11-05T12:00:00Z"),
    // 1 de diciembre a las 00:30 UTC sigue siendo 30 de noviembre en Colombia.
    order("h", "ENTREGADO", "2026-12-01T00:30:00Z"),
  ];
  const s = buildOrderStats(orders, NOW);

  it("cuenta los pedidos del mes en hora de Colombia, sin los cancelados", () => {
    expect(s.thisMonth).toBe(4);
    expect(s.lastMonth).toBe(3);
    expect(formatChange(s.change!)).toBe("+33,3 %");
  });

  it("separa los pedidos por confirmar y los que llevan más de 48 h", () => {
    expect(s.pending).toBe(2);
    expect(s.pendingOld).toBe(1);
  });

  it("suma como ventas solo los pedidos pagados del mes", () => {
    expect(s.paidThisMonthCop).toBe(550000);
    expect(s.paidThisMonthCount).toBe(2);
  });

  it("agrupa por semana y muestra los 4 más recientes", () => {
    expect(s.weekly.map((w) => w.count)).toEqual([0, 1, 2, 2, 1]);
    expect(s.recent.map((o) => o.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("sin pedidos el mes anterior no inventa una variación", () => {
    expect(buildOrderStats([order("a", "NUEVO", "2026-12-17T12:00:00Z")], NOW).change).toBeNull();
  });
});
