# Calificación de práctica y tareas

El navegador envía únicamente la respuesta, la referencia del ejercicio y su identificador de envío. La función verifica la identidad usando Supabase Auth y aplica la misma rúbrica de corrección que la interfaz. Los envíos confirmados se registran mediante un RPC restringido al rol del servidor. Las transcripciones se evalúan como texto; no constituyen prueba de que una persona haya hablado.

Después de modificar el catálogo o la rúbrica (`src/lib/practicaHabilidades.ts` o `contenidoExtendido.ts`), regenerar el módulo con `node scripts/build-practice-grader.cjs` (esbuild 0.25.0) y desplegar nuevamente esta función junto al frontend. `grader.js` es un artefacto generado reproducible; no editar manualmente. No se requieren nuevas claves: la función utiliza los secretos de runtime que Supabase administra.
