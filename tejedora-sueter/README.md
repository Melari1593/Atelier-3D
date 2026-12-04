# Tejedora para suéter · simulador 3D

Modelo de estudio de una tejedora plana doméstica de una fontura (galga estándar de 4,5 mm). Muestra cómo las levas del carro mueven cada aguja de lengüeta y cómo una pasada del carro teje una fila. Está construido con [teardown](https://github.com/elvarofficial/teardown) (MIT).

Principio del catálogo "507 Mechanical Movements": mecanismo 106, leva ranurada que da un vaivén. El carro alterno mueve cada aguja en vaivén.

## Abrir el simulador

Abre `tejedora.html` en un navegador moderno. Funciona sin internet y sin instalación.

## Piezas en STL

La carpeta `stl/` tiene 33 archivos STL en milímetros, con Z hacia arriba: las piezas sueltas, una aguja completa y el ensamble. Su README explica las convenciones y los límites para imprimir.

## Contenido del código (`codigo/`)

- `codigo/shared/kin.js`: la matemática. Hay dos entradas: el tiempo del programa (`tau`) y el número del dial de puntada. De ellas salen la posición del carro, el perfil de la leva, la fase de cada aguja, la lengüeta y las filas tejidas.
- `codigo/shared/maquina.js`: la geometría en three.js. `update(estado)` coloca el carro, las 200 agujas, el hilo, el tejido y el peine.
- `codigo/shared/stage.js`: el estudio (luces, sombras, cámara).
- `codigo/shared/console.js`: la consola de 1600 × 900 con los paneles 01–08.
- `codigo/shared/film.js`: el guion de la película de 32 s, como función pura del tiempo.
- `codigo/shared/live.js`: la página interactiva, con recorrido automático.
- `codigo/tejedora/main.js`: punto de entrada de la página interactiva.
- `codigo/tejedora-film/main.js` y `timeline.json`: punto de entrada de la película.
- `codigo/test/main.js`: página de prueba con 4 cámaras fijas.
- `codigo/stl/`: exportación de las piezas a STL (`main.js`, `stl-extract.mjs`, `tapar.py`). Los pasos están en `stl/README.md`.

## Cómo reconstruir

1. Clona teardown: `git clone --depth 1 https://github.com/elvarofficial/teardown.git`.
2. Instala: `cd teardown && npm install`.
3. Desde una carpeta de trabajo, construye la página: `node <teardown>/sims/build.mjs <ruta>/codigo/tejedora`.
4. Construye la película: `node <teardown>/sims/build.mjs <ruta>/codigo/tejedora-film`.
5. Los HTML quedan en `teardown-out/dist/`. Funcionan sin internet.
6. Para grabar el video, instala `ffmpeg` y ejecuta: `node <teardown>/sims/capture.mjs tejedora-film --size 1600x900 --dpr 1.2 --out teardown-out/tejedora.mp4`.

## Controles de la página

- Botón ▶ o barra espaciadora: reproducir o pausar.
- Línea de tiempo: ir a cualquier fila.
- Velocidad: de ×0,1 a ×100.
- Vistas: general, frente, carro, agujas, levas, tejido.
- Visualización: etiquetas, rayos X, despiece, órbita.
- Dial de puntada: programa (6) o a mano (0–10). Flechas ↑ ↓: medio número.
- Arrastre: girar. Rueda: acercar.
- Después de 25 s sin tocar nada, vuelve el recorrido automático.

## Medidas

Medida real de las tejedoras domésticas de galga estándar:

- 200 agujas a 4,5 mm, numeradas L100–L1 y R1–R100.

Medidas supuestas, marcadas `(sup)` en el código:

- Trabajo con 100 agujas (L50–R50), ancho de 450 mm.
- Fontura de 1058 × 262 × 105 mm.
- Despeje de la leva central: 12 mm.
- Profundidad de la leva de puntada: 3 + 0,6 × dial mm (6,6 mm con el dial en 6).
- Alto de una fila: 1,2 + 0,22 × dial mm (2,52 mm con el dial en 6).
- 1,5 s por pasada y 160 filas para la espalda (4 min, unos 40 cm).
- Si cambias el dial a mano, el largo tejido se recalcula con el dial nuevo para todas las filas. Es una simplificación.

## Licencias

- Este código: MIT, como el resto del repositorio.
- `tejedora.html` incluye teardown (MIT) y three.js (MIT).

## Límites

Es un modelo para entender el principio de funcionamiento. No es un plano de fabricación. No valida tolerancias ni cargas.
