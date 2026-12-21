import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = await mkdtemp(join(tmpdir(), 'educlaret-test-'));
try {
  for (const name of ['contenidoExtendido','contextosLeccion','calidadLeccion','rutaDuolingoClaret']) {
    const source = await readFile(new URL('../src/lib/'+name+'.ts', import.meta.url),'utf8');
    await writeFile(join(dir,name+'.ts'), source.replace(/from "(\.\/[^"]+)"/g,'from "$1.ts"'));
  }
  const c = await import(pathToFileURL(join(dir,'contenidoExtendido.ts')));
  const q = await import(pathToFileURL(join(dir,'calidadLeccion.ts')));
  await test('400 secciones, 12 semillas: 16 actividades válidas y reproducibles', () => {
    for (let etapa=1; etapa<=8; etapa++) for (const s of c.obtenerSecciones(etapa)) for(let i=0;i<12;i++) {
      const seed=c.SEMILLA_LECCION_V3+i*4321;
      const lista=c.ejerciciosDeIntento(s,seed);
      assert.equal(lista.length,16,s.id);
      assert.deepEqual(lista,c.ejerciciosDeIntento(s,seed));
      for (const e of lista) {
        assert.ok(e.enunciado && e.respuestaCorrecta,s.id);
        if(e.opciones) assert.ok(e.opciones.includes(e.respuestaCorrecta),s.id);
      }
    }
  });
  await test('reconstruye omitidos y admite una letra duplicada sin aceptar otra palabra', () => {
    assert.equal(q.omitidosGuardados(10,6,3),2);
    assert.equal(q.omitidosGuardados(4,3,4),0);
    assert.equal(q.letraDuplicada('i am goinng','i am going'),true);
    assert.equal(q.letraDuplicada('i am gone','i am going'),false);
    assert.equal(q.letraDuplicada('he iss','he is'),false);
  });
} finally { await rm(dir,{recursive:true,force:true}); }
