import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  /** Nombre del reporte, tal como debe salir en el encabezado del PDF. */
  titulo: string;
  /** Texto de apoyo del encabezado, por ejemplo el ciclo o la persona. */
  detalle?: string;
}

/**
 * Botón "Descargar PDF": abre la impresión del navegador, que ofrece "Guardar como PDF". En pantalla solo se ve el botón;
 * en el papel (o el PDF) desaparecen el menú, la barra superior y los botones, y sale un encabezado con el nombre del
 * reporte y la fecha. Los estilos de impresión están en index.css.
 */
export function ReporteImprimible({ titulo, detalle }: Props) {
  const [generado] = useState(() => new Date().toLocaleDateString("es-MX", { dateStyle: "long" }));
  return (
    <>
      <div className="flex justify-end print:hidden">
        <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> Descargar PDF
        </Button>
      </div>
      <div className="hidden border-b border-border pb-3 print:block">
        <p className="text-xs font-semibold uppercase tracking-wide">DYGSIS · Sistema de Evaluación Docente</p>
        <p className="text-xl font-semibold">{titulo}</p>
        <p className="text-xs text-muted-foreground">{detalle ? `${detalle} · ` : ""}Generado el {generado}</p>
      </div>
    </>
  );
}
