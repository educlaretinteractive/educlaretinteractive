# Sonidos de Wingwreck

El pack recibido no trae archivos de audio, así que de momento todo suena con el sintetizador del juego.
Para usar sonidos reales: copia aquí los archivos (`.ogg`, `.mp3`, `.wav` o `.m4a`) y ejecuta

    node scripts/indexar-sonidos.mjs

El script asigna cada archivo a su sonido por el nombre (`motor.ogg`, o cualquier nombre que contenga `engine`, `skid`,
`boost`, `crash`, `coin`, `click`…) y escribe `sonidos.json`. Los sonidos que falten siguen sintetizados.

| Cue | Cuándo suena |
|---|---|
| motor | bucle continuo; el tono sube con la velocidad |
| derrape | bucle mientras se derrapa |
| turbo | aletazo, placa de turbo, poder del águila |
| choque / rotura | golpe contra un obstáculo / obstáculo que revienta |
| aterrizaje | el kart vuelve a tocar el suelo tras un salto |
| moneda | diamanticos y clavos |
| ui_click / ui_ok / ui_error | menús: pulsar, comprar o mejorar, rechazo |
| acierto / fallo | resultado de la pregunta |
| salida / meta | cuenta atrás terminada / cruzar la meta |
