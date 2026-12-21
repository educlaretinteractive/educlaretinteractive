# Salida con resortera

- Modelo: `slingshot_new.xgm` (data_envobjects) con textura `ABK_Slingstart_Basic`, en `assets/sling/`. La goma la dibujamos nosotros: el modelo no la trae.
- En cada pista `sling.gd` mide el suelo y apoya las cuatro rampas sobre él, en el tramo más liso y ancho de los primeros metros. En pistas estrechas las rampas se estrechan.
- theme004_run003 empieza 26 m más adelante: la salida original queda bajo un techo sin colisión.
- Cuenta 3, 2, 1, ¡YA! (1 s cada número). Los rivales salen en «¡YA!».
- Tirar: arrastrar hacia abajo y soltar, o mantener ESPACIO / S / flecha abajo. La goma se estira y al soltar rebota. La madera queda siempre fija: al apuntar solo se mueven el kart y la goma.
- Apuntar (hasta 20° por lado): A/D, flechas en pantalla o arrastrar de lado.
- Todos vuelan la misma distancia (16 m) en un solo salto medido sobre la carretera y caen en la pista.
- Tras caer, `kart.gd` mantiene el kart pegado al suelo 3 s (`LAUNCH_HOLD`) para que no vuelva a despegar en las bajadas fuertes. Los huecos reales no cuentan.
- A tiempo: 30-50 m/s según cuánto se tiró (valor del original).
- Antes de tiempo: mismo vuelo, más lento y tambaleando; cae mareado, a 14 m/s y con la velocidad reducida 2,5 s.
- Valores propios (no salen de los archivos): cuenta, ángulo, distancia y altura del vuelo, penalización.

## Presentación y cámara

Antes de la cuenta, una cinemática muestra a los corredores de frente y por detrás con sus CC (los de la carrera de campaña para los rivales; en carrera libre, los del kart base de cada uno). Un clic, ESPACIO o ENTER la salta. Luego la cámara queda fija detrás del jugador. Tiempos y planos son propios.

## Aterrizaje

Al caer de un salto (más de 0,15 s en el aire) `kart.gd` mantiene el kart en la pista 0,6 s: se alinea con el suelo, quita la velocidad que se aleja de él y no lo vuelve a despegar en ese tiempo (`LAND_SETTLE`, `LAND_SNAP`). Son valores propios.
