import { ReporteImprimible } from "@/components/ReporteImprimible";
import { lazy, Suspense } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { HistoricoDocente } from "@/components/indicadores/HistoricoDocente";
import { PerfilDocente } from "@/components/indicadores/PerfilDocente";
import { Cargando } from "@/components/indicadores/Cargando";
import { useHistorico } from "@/components/indicadores/useHistorico";
import { cicloActual, getMiHistorico } from "@/lib/indicadores-api";

const GraficaEvolucionDocente = lazy(() => import("@/components/indicadores/GraficaEvolucionDocente"));

/** SCRUM-49: perfil del docente (promedio, categoría, lugar) con su histórico de ciclos. Solo ve lo suyo. */
export function DocenteDashboardPage() {
  const { historico, error } = useHistorico(getMiHistorico, "mio");

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <ReporteImprimible titulo="Mi perfil docente" detalle={historico?.docente.nombre} />
      <div className="print:hidden">
        <h1 className="text-2xl font-semibold tracking-tight">Mi perfil docente</h1>
        <p className="text-sm text-muted-foreground">
          {historico ? `${historico.docente.nombre} · ${historico.docente.numeroEmpleado}` : "Tus indicadores de evaluación por ciclo."}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {!historico && !error && <Cargando />}

      {historico && (
        <>
          <PerfilDocente ciclo={cicloActual(historico.ciclos)} />
          {historico.ciclos.filter((c) => c.promedio !== null).length >= 2 && (
            <ErrorBoundary nombre="la gráfica">
              <Suspense fallback={<div role="status" aria-busy className="h-72 animate-pulse rounded-xl bg-card"><span className="sr-only">Cargando…</span></div>}>
                <GraficaEvolucionDocente ciclos={historico.ciclos} />
              </Suspense>
            </ErrorBoundary>
          )}
          <HistoricoDocente ciclos={historico.ciclos} />
        </>
      )}
    </div>
  );
}
