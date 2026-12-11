/* Borra el grupo de 30 alumnos demo de backend/scripts/sembrar-demo-cohorte.js (DEMO1001 a DEMO1030) y todo lo que cuelga de ellos:
   sus evaluaciones, respuestas, inscripciones, sesiones y cuentas. No toca a DEMO0001 a DEMO0005 ni a ninguna otra cuenta. */

BEGIN;

DELETE FROM "P_EvaluacionDocente_RespuestaEvaluacion"
WHERE "EvaluacionId" IN (
    SELECT ev."Id" FROM "P_EvaluacionDocente_Evaluacion" ev
    JOIN "P_EvaluacionDocente_Estudiante" e ON e."Id" = ev."EstudianteId"
    WHERE e."Matricula" ~ '^DEMO10[0-9]{2}$');

DELETE FROM "P_EvaluacionDocente_Evaluacion"
WHERE "EstudianteId" IN (SELECT "Id" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$');

DELETE FROM "P_EvaluacionDocente_Inscripcion"
WHERE "EstudianteId" IN (SELECT "Id" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$');

DELETE FROM "P_EvaluacionDocente_Sesion"
WHERE "UsuarioId" IN (SELECT "UsuarioId" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$');

DELETE FROM "P_EvaluacionDocente_UsuarioRol"
WHERE "UsuarioId" IN (SELECT "UsuarioId" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$');

DELETE FROM "P_EvaluacionDocente_SolicitudCambioPassword"
WHERE "UsuarioId" IN (SELECT "UsuarioId" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$');

-- Se guarda el UsuarioId antes de borrar el perfil
CREATE TEMP TABLE _usuarios_cohorte ON COMMIT DROP AS
SELECT "UsuarioId" FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$';

DELETE FROM "P_EvaluacionDocente_Estudiante" WHERE "Matricula" ~ '^DEMO10[0-9]{2}$';
DELETE FROM "P_EvaluacionDocente_Usuario" WHERE "Id" IN (SELECT "UsuarioId" FROM _usuarios_cohorte);

COMMIT;
