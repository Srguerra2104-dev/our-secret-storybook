import { describe, expect, it } from "vitest";
import { agendaRange, moveAgenda } from "@/lib/agenda";

describe("programação do casal", () => {
  it("o dia inclui somente a data selecionada", () => {
    expect(agendaRange(new Date(2026, 11, 12), "day")).toEqual({ start: "2026-12-12", end: "2026-12-13" });
  });
  it("a semana vai de segunda a domingo, inclusive entre anos", () => {
    expect(agendaRange(new Date(2027, 0, 1), "week")).toEqual({ start: "2026-12-28", end: "2027-01-04" });
  });
  it("o mês inclui todos os dias, inclusive fevereiro bissexto", () => {
    expect(agendaRange(new Date(2028, 1, 15), "month")).toEqual({ start: "2028-02-01", end: "2028-03-01" });
  });
  it("avança uma semana inteira", () => {
    expect(agendaRange(moveAgenda(new Date(2026, 11, 12), "week", 1), "day").start).toBe("2026-12-19");
  });
});