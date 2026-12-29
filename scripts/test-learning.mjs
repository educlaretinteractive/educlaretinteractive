import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = await mkdtemp(join(tmpdir(), 'educlaret-test-'));
try {
  for (const name of ['contenidoExtendido','contextosLeccion','calidadLeccion','rutaDuolingoClaret','versionCurso','misionesCamino','cursoPublicado']) {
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
  const v=await import(pathToFileURL(join(dir,'versionCurso.ts')));
  await test('versiones de contenido reproducibles y bancos válidos',()=>{
    for(const revision of [1,52,1000000]) for(const semilla of [0,1234,2147483647,4294967296]) {
      const valor=v.semillaVersion(revision,semilla);
      assert.ok(Number.isSafeInteger(valor));
      assert.equal(v.versionDeSemilla(valor),revision);
    }
    assert.equal(v.versionDeSemilla(c.SEMILLA_LECCION_V3+2147483647),null);
    for(let etapa=1;etapa<=8;etapa++) for(const s of c.obtenerSecciones(etapa)) {
      assert.equal(v.validarBanco(s.ejercicios),null,s.id+': '+v.validarBanco(s.ejercicios));
    }
    const e=c.obtenerSecciones(1)[0].ejercicios;
    assert.ok(v.validarBanco(e.slice(0,15)));
    assert.ok(v.validarBanco([{...e[0],respuestaCorrecta:""},...e.slice(1)]));
  });
  await test('inicio de lección: límite de espera, banco local y versión guardada', async () => {
    // No account or backend is needed. Simulate a pending request (including
    // an auth/network promise that ignores abort), and immutable saved banks.
    await writeFile(join(dir,'supabase.ts'), `export const supabase = {
      from() {
        const q = { select:()=>q, eq:()=>q, order:()=>q, limit:()=>q,
          abortSignal:()=>q, maybeSingle:()=>globalThis.__lessonTestResponse() };
        return q;
      }
    };`);
    const prevNavigator = Object.getOwnPropertyDescriptor(globalThis,'navigator');
    const prevStorage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
    const storage = new Map();
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),
      removeItem:key=>storage.delete(key)
    }});
    try {
      const {buscarBancoParaLeccion,ESPERA_BANCO_LECCION_MS}=await import(pathToFileURL(join(dir,'cursoPublicado.ts')));
      const seccion=c.obtenerSecciones(1)[0];
      const banco={id:42,seccion_id:seccion.id,ejercicios:seccion.ejercicios,publicado_en:'2026-12-29T00:00:00Z'};
      globalThis.__lessonTestResponse=async()=>({data:banco,error:null});
      assert.deepEqual(await buscarBancoParaLeccion(seccion.id),banco);
      globalThis.__lessonTestResponse=()=>new Promise(()=>{});
      assert.deepEqual(await buscarBancoParaLeccion(seccion.id,42),banco);
      assert.deepEqual(await buscarBancoParaLeccion(seccion.id),banco);
      const inicio=Date.now();
      assert.equal(await buscarBancoParaLeccion('e1-s02'),null);
      assert.ok(Date.now()-inicio<ESPERA_BANCO_LECCION_MS+1500);
      await assert.rejects(buscarBancoParaLeccion(seccion.id,43),/versión/);
      globalThis.__lessonTestResponse=async()=>({data:null,error:{message:'permission denied'}});
      await assert.rejects(buscarBancoParaLeccion(seccion.id));
      globalThis.__lessonTestResponse=async()=>({data:null,error:null});
      assert.equal(await buscarBancoParaLeccion(seccion.id),null);
    } finally {
      delete globalThis.__lessonTestResponse;
      if(prevNavigator)Object.defineProperty(globalThis,'navigator',prevNavigator);else delete globalThis.navigator;
      if(prevStorage)Object.defineProperty(globalThis,'localStorage',prevStorage);else delete globalThis.localStorage;
    }
  });
  await test('acepta traducciones equivalentes sin confundir significados',()=>{
    const e=respuestaCorrecta=>({tipo:'escribir',formato:'traduccion',respuestaCorrecta});
    assert.ok(c.esRespuestaCorrecta(e('Hello'),'Hi'));
    assert.ok(c.esRespuestaCorrecta(e('Thank you'),'Thanks'));
    assert.ok(c.esRespuestaCorrecta(e('She is tired'),"She's tired"));
    assert.ok(!c.esRespuestaCorrecta(e('Good evening'),'Good night'));
    assert.ok(!c.esRespuestaCorrecta(e('I am ready'),'She is ready'));
  });
  await test('reconstruye omitidos y admite una letra duplicada sin aceptar otra palabra', () => {
    assert.equal(q.omitidosGuardados(10,6,3),2);
    assert.equal(q.omitidosGuardados(4,3,4),0);
    assert.equal(q.letraDuplicada('i am goinng','i am going'),true);
    assert.equal(q.letraDuplicada('i am gone','i am going'),false);
    assert.equal(q.letraDuplicada('he iss','he is'),false);
  });
} finally { await rm(dir,{recursive:true,force:true}); }
