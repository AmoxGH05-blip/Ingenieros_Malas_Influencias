import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, GraduationCap, Layers, ShieldCheck, UserCog } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCatalogos, getCuentas, type CuentaListada } from "@/lib/cuentas-api";
import { getGrupos } from "@/lib/grupos-api";
import { CoordinadorDashboardPage } from "@/pages/dashboards/CoordinadorDashboardPage";

const ACCESOS = [
  { to: "/administrador/usuarios", texto: "Dar de alta una cuenta" },
  { to: "/coordinador/grupos", texto: "Grupos e inscripciones" },
  { to: "/coordinador/talleres", texto: "Talleres y laboratorios" },
  { to: "/coordinador/solicitudes", texto: "Solicitudes de contraseña" },
  { to: "/coordinador/estadisticas", texto: "Estadísticas" },
] as const;

interface Resumen {
  alumnos: number;
  docentes: number;
  coordinadores: number;
  administradores: number;
  grupos: number;
}

const contarRol = (cuentas: CuentaListada[], rol: string): number => cuentas.filter((c) => c.activo && c.roles.includes(rol)).length;

/** Inicio del Administrador: cuántas cuentas y grupos hay, accesos rápidos y, debajo, el avance de las evaluaciones. */
export function AdministradorDashboardPage() {
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vigente = true;
    // Los grupos que se cuentan son los del ciclo académico activo, no los de los ciclos históricos de demostración.
    const gruposDelCicloActivo = async () => {
      const activo = (await getCatalogos()).periodosAcademicos.find((p) => p.activo);
      return activo ? getGrupos(activo.id) : [];
    };
    Promise.all([getCuentas(), gruposDelCicloActivo()])
      .then(([cuentas, grupos]) => {
        if (!vigente) return;
        setResumen({
          alumnos: contarRol(cuentas, "Estudiante"),
          docentes: contarRol(cuentas, "Docente"),
          coordinadores: contarRol(cuentas, "Coordinador"),
          administradores: contarRol(cuentas, "Administrador"),
          grupos: grupos.length,
        });
      })
      .catch(() => vigente && setError(true));
    return () => {
      vigente = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section aria-labelledby="titulo-panel" className="space-y-4">
        <div>
          <h1 id="titulo-panel" className="text-2xl font-semibold tracking-tight">Panel de administración</h1>
          <p className="text-sm text-muted-foreground">Las cuentas y los grupos del sistema, y el avance de las evaluaciones.</p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            No se pudo cargar el resumen de cuentas.
          </p>
        )}
        {!resumen && !error && <div role="status" aria-busy className="h-28 animate-pulse rounded-xl bg-card"><span className="sr-only">Cargando…</span></div>}

        {resumen && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <MetricCard label="Alumnos" value={resumen.alumnos} icon={GraduationCap} to="/administrador/usuarios" />
            <MetricCard label="Docentes" value={resumen.docentes} icon={BookOpen} to="/administrador/usuarios" />
            <MetricCard label="Coordinadores" value={resumen.coordinadores} icon={UserCog} to="/administrador/usuarios" />
            <MetricCard label="Administradores" value={resumen.administradores} icon={ShieldCheck} to="/administrador/usuarios" />
            <MetricCard label="Grupos del ciclo" value={resumen.grupos} icon={Layers} to="/coordinador/grupos" />
          </div>
        )}

        <Card className="flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm font-medium">Accesos rápidos</span>
          {ACCESOS.map((acceso) => (
            <Button key={acceso.to} asChild variant="outline" size="sm">
              <Link to={acceso.to}>{acceso.texto}</Link>
            </Button>
          ))}
        </Card>
      </section>

      <CoordinadorDashboardPage incrustado />
    </div>
  );
}
