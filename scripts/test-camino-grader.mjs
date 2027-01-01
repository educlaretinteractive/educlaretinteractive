import assert from 'node:assert/strict';
import {obtenerSeccion,prepararIntento,esRespuestaCorrecta} from '../supabase/functions/calificar-camino/grader.js';
let count=0;
for(let e=1;e<=8;e++)for(let s=1;s<=50;s++)for(const seed of [10000000123,11000002345,10000000999,123,4294968000]){
 const sec=obtenerSeccion('e'+e+'-s'+String(s).padStart(2,'0'));
 const preguntas=prepararIntento(sec,seed);assert.equal(preguntas.length,16);
 for(const p of preguntas){assert(esRespuestaCorrecta(p,p.respuestaCorrecta));assert(!esRespuestaCorrecta(p,'xxxxxx invalid 12345'));count++;}
}
console.log('Camino: '+count+' exercises passed');
