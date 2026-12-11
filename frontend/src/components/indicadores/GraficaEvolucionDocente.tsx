import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatoPromedio, type Ciclo } from "@/lib/indicadores-api";

/** "DEMO Evaluacion Docente 2025-2026 Semestre 1" -> "2025-2026 Semestre 1": el prefijo repetido no cabe en el eje. */
const nombreCorto = (nombre: string): string => nombre.replace(/^(DEMO\s+)?Evaluaci[oó]n Docente\s+/i, "");

/** Cómo ha cambiado el promedio de un docente de un ciclo a otro. El histórico de abajo repite las cifras para quien no ve la gráfica. */
export default function GraficaEvolucionDocente({ ciclos }: { ciclos: Ciclo[] }) {
  const datos = ciclos.map((c) => ({ ciclo: nombreCorto(c.periodo), promedio: c.promedio }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cómo ha cambiado tu promedio</CardTitle>
        <CardDescription>Promedio de 0 a 10 en cada ciclo, del más antiguo al más reciente.</CardDescription>
      </CardHeader>
      <CardContent>
        <div aria-hidden className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={datos} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="ciclo" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} interval="preserveStartEnd" minTickGap={12} padding={{ left: 24, right: 24 }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <Tooltip formatter={(valor) => [formatoPromedio(Number(valor)), "Promedio"]} />
              <Line type="monotone" dataKey="promedio" stroke="var(--brand)" strokeWidth={3} dot={{ r: 4, fill: "var(--brand)" }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
