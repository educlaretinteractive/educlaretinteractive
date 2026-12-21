/** A partir del historial persistido, los errores son las vidas consumidas. */
export function omitidosGuardados(indice: number, aciertos: number, vidas: number) {
  return Math.max(0, indice - aciertos - Math.max(0, 5 - vidas));
}
/** Solo una letra repetida accidentalmente en una palabra larga; nunca confundir palabras diferentes. */
export function letraDuplicada(dada: string, esperada: string) {
  if (dada.length !== esperada.length + 1) return false;
  const a = dada.split(" "), b = esperada.split(" ");
  if (a.length !== b.length) return false;
  let errores = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (b[i].length < 5 || a[i].length !== b[i].length + 1) return false;
    if (![...a[i]].some((letra, j) => j > 0 && letra === a[i][j-1] && a[i].slice(0,j) + a[i].slice(j+1) === b[i])) return false;
    errores++;
  }
  return errores === 1;
}
