/* Siembra de datos de demostracion: un grupo de 30 alumnos (DEMO1001 a DEMO1030) inscritos en los grupos 3B que
 * ya terminaron de evaluar a sus 3 docentes, con promedios distintos por docente para que las graficas se vean variadas.
 *
 * Pasa por la API REAL (las mismas reglas que usa el sistema): da de alta a los alumnos como Coordinacion, los inscribe en los
 * grupos 3B y cada alumno responde sus evaluaciones. Escribe en la base compartida. Para borrarlo:
 * database/cleanup_demo_cohorte.sql
 *
 * Uso (desde backend/, con el .env de la base cargado y el backend corriendo):
 *   API_URL=http://localhost:3000 COORD_CUENTA=COORD0001 CUENTAS_PASSWORD=... node -r dotenv/config scripts/sembrar-demo-cohorte.js
 * Las respuestas son pseudoaleatorias alrededor de un promedio objetivo por docente: los resultados son parecidos de una
 * corrida a otra, pero no identicos (la semilla tambien depende de los numeros de evaluacion). */
const { Client } = require("pg");

const API = (process.env.API_URL ?? "http://localhost:3000").replace(/\/$/, "") + "/api";
const { COORD_CUENTA, CUENTAS_PASSWORD } = process.env;

const SECCION = "3B";
// Promedio objetivo por docente (se busca por apellido): da una categoria distinta a cada uno
const OBJETIVO = { Salazar: 9.2, Mendoza: 8.4, "Cortés": 7.1 };
const NOMBRES = [
  ["Sofía", "Ramírez", "Torres"], ["Mateo", "González", "Luna"], ["Valentina", "Hernández", "Cruz"], ["Santiago", "López", "Mora"],
  ["Camila", "Martínez", "Ortega"], ["Diego", "Pérez", "Salinas"], ["Regina", "Sánchez", "Ibarra"], ["Emilio", "Flores", "Rojas"],
  ["Ximena", "Gómez", "Peña"], ["Leonardo", "Díaz", "Aguilar"], ["Renata", "Vázquez", "Soto"], ["Sebastián", "Castillo", "Núñez"],
  ["Daniela", "Jiménez", "Campos"], ["Andrés", "Morales", "Fuentes"], ["Fernanda", "Reyes", "Mendez"], ["Iker", "Ruiz", "Cabrera"],
  ["Paula", "Ortiz", "Vargas"], ["Gael", "Gutiérrez", "Ríos"], ["Mariana", "Chávez", "Delgado"], ["Rodrigo", "Ramos", "Herrera"],
  ["Julieta", "Mendoza", "Silva"], ["Alan", "Cortés", "Medina"], ["Natalia", "Navarro", "Guerrero"], ["Bruno", "Domínguez", "Lara"],
  ["Abril", "Salazar", "Montes"], ["Emiliano", "Vega", "Padilla"], ["Lucía", "Cárdenas", "Bravo"], ["Joaquín", "Estrada", "Ponce"],
  ["Andrea", "Alvarado", "Rangel"], ["Tadeo", "Contreras", "Ávila"],
];

let fallas = 0;
const ok = (t, c, d = "") => {
  console.log(`${c ? "OK   " : "FALLA"} ${t}${c ? "" : " " + d}`);
  if (!c) fallas += 1;
};

/** Generador pseudoaleatorio con semilla (mulberry32): mismos resultados en cada corrida. */
function aleatorio(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (azar) => Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());

async function llamar(metodo, ruta, token, cuerpo) {
  const respuesta = await fetch(API + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json().catch(() => ({})) };
}

const entrar = async (cuenta) => (await llamar("POST", "/auth/login", null, { numeroCuenta: cuenta, password: CUENTAS_PASSWORD })).cuerpo.token;

(async () => {
  const db = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT), database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD, ssl: { rejectUnauthorized: false } });
  await db.connect();
  try {
    const { rows: [ya] } = await db.query(`SELECT count(*)::int AS n FROM "P_EvaluacionDocente_Usuario" WHERE "NumeroCuenta" ~ '^DEMO10[0-9]{2}$'`);
    if (ya.n > 0) throw new Error(`Ya hay ${ya.n} cuentas DEMO10xx: borralas con database/cleanup_demo_cohorte.sql antes de volver a sembrar`);

    const coord = await entrar(COORD_CUENTA);
    const cat = (await llamar("GET", "/catalogos", coord)).cuerpo;
    const periodo = cat.periodosAcademicos.find((p) => p.activo);
    const carreraId = cat.programasEducativos[0].id;
    const grupos = (await llamar("GET", `/grupos?periodoAcademicoId=${periodo.id}`, coord)).cuerpo.filter((g) => g.seccion === SECCION);
    ok(`hay 3 grupos ${SECCION} en el ciclo activo`, grupos.length === 3, JSON.stringify(grupos.map((g) => g.id)));
    const grupoIds = grupos.map((g) => g.id);

    // 1) Alta de los 30 alumnos, ya inscritos en los 3 grupos
    const cuentas = [];
    for (let i = 0; i < 30; i++) {
      const [nombre, apellidoPaterno, apellidoMaterno] = NOMBRES[i];
      const numeroCuenta = `DEMO${1001 + i}`;
      const r = await llamar("POST", "/cuentas", coord, { rol: "Estudiante", numeroCuenta, password: CUENTAS_PASSWORD, nombre, apellidoPaterno, apellidoMaterno, programaEducativoId: carreraId, grupoIds });
      if (r.status !== 201) { ok(`alta de ${numeroCuenta}`, false, JSON.stringify(r)); continue; }
      cuentas.push(numeroCuenta);
    }
    ok("30 alumnos dados de alta e inscritos", cuentas.length === 30, `${cuentas.length}`);
    // Como las cuentas demo anteriores: sin cambio obligatorio de contraseña
    await db.query(`UPDATE "P_EvaluacionDocente_Usuario" SET "DebeCambiarPassword" = false WHERE "NumeroCuenta" = ANY($1)`, [cuentas]);

    // 2) Cada alumno responde sus 3 evaluaciones
    let enviadas = 0;
    for (const [indice, cuenta] of cuentas.entries()) {
      const token = await entrar(cuenta);
      const instrumento = (await llamar("GET", "/estudiante/instrumento", token)).cuerpo;
      const valores = instrumento.escala.map((o) => o.valor);
      const preguntas = instrumento.secciones.flatMap((s) => s.preguntas);
      const asignaciones = (await llamar("GET", "/estudiante/asignaciones", token)).cuerpo;
      const sesgo = normal(aleatorio(5000 + indice)) * 0.5; // algunos alumnos son mas generosos que otros
      for (const asignacion of asignaciones) {
        const apellido = Object.keys(OBJETIVO).find((a) => asignacion.docente.includes(a));
        if (!apellido || asignacion.completada) continue;
        const azar = aleatorio(indice * 100 + asignacion.id);
        const respuestas = Object.fromEntries(
          preguntas.map((p) => {
            const deseado = Math.min(10, Math.max(0, OBJETIVO[apellido] + sesgo + normal(azar) * 1.1));
            // se elige la opcion de la escala mas cercana al valor deseado
            const valor = valores.reduce((mejor, v) => (Math.abs(v - deseado) < Math.abs(mejor - deseado) ? v : mejor), valores[0]);
            return [p.id, valor];
          })
        );
        const r = await llamar("POST", `/estudiante/asignaciones/${asignacion.id}/respuestas`, token, { respuestas });
        if (r.status === 200) enviadas += 1;
        else ok(`evaluacion de ${cuenta} a ${asignacion.docente}`, false, JSON.stringify(r));
      }
    }
    ok("90 evaluaciones enviadas (30 alumnos x 3 docentes)", enviadas === 90, `${enviadas}`);

    // 3) Resultado: lo que veran las pantallas
    const ranking = (await llamar("GET", "/indicadores/docentes", coord)).cuerpo;
    console.log("\nRanking del ciclo activo:");
    for (const d of ranking.docentes) console.log(`  ${d.ranking ?? "-"}°  ${String(d.docente).padEnd(22)} ${d.promedio ?? "  -  "}  ${d.clasificacion ?? "sin evaluaciones"}  (${d.evaluaciones} evaluaciones)`);
    console.log("Distribucion:", JSON.stringify(ranking.resumen.distribucion), "| promedio institucional:", ranking.resumen.promedioInstitucional);
    const est = (await llamar("GET", "/estadisticas/institucional", coord)).cuerpo;
    console.log("Participacion de alumnos:", est.resumen.participacionAlumnos + " %", `(${est.resumen.alumnosParticipantes} de ${est.resumen.alumnos})`, "| evaluaciones enviadas:", est.resumen.avanceEvaluaciones + " %", `(${est.resumen.completadas} de ${est.resumen.inscripciones})`);
  } finally {
    await db.end();
  }
  console.log("\nFALLAS:", fallas);
  process.exit(fallas ? 1 : 0);
})().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
