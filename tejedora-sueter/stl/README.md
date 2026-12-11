# Tejedora para suéter · piezas en STL

Archivos STL binarios de las piezas del simulador 3D de la tejedora.

## Convenciones

- Unidad: milímetros.
- Eje Z hacia arriba. Es la convención de los programas de impresión 3D y de CAD.
- Origen: en el piso, bajo el centro de la fontura.
- Cada archivo conserva la posición de la pieza en el ensamble. Si abres varios archivos juntos, las piezas quedan en su lugar.
- El carro está en reposo en el extremo izquierdo. Todas las agujas están en la posición B, con la lengüeta cerrada.
- Todos los cuerpos son cerrados (sin huecos). La revisión se hizo con trimesh: 1234 de 1234 cuerpos cerrados.
- No incluye el tejido, el hilo ni el visor del cuentafilas. Son superficies sin espesor, no piezas sólidas.

## Piezas

| Archivo | Pieza | Cuerpos | Triángulos | Tamaño X × Y × Z (mm) |
|---|---|---|---|---|
| `mesa_tablero.stl` | Tablero de la mesa | 1 | 300 | 1500 × 700 × 40 |
| `mesa_pata.stl` | 4 patas de la mesa | 4 | 1.200 | 1410 × 650 × 680 |
| `fontura_cuerpo.stl` | Cuerpo de la fontura | 1 | 300 | 1058 × 262 × 101 |
| `fontura_placa.stl` | Placa metálica superior de la fontura | 1 | 300 | 1038 × 242 × 4 |
| `fontura_ranuras.stl` | 200 ranuras de las agujas (relieve de 0.6 mm) | 200 | 2.400 | 897,1 × 170 × 0,6 |
| `riel_trasero.stl` | Riel trasero por donde corre el carro | 1 | 300 | 1048 × 18 × 12 |
| `postes.stl` | 201 postes del borde (sostienen el bucle viejo) | 201 | 2.412 | 902,2 × 6 × 9 |
| `regla.stl` | Regla de numeración de agujas | 1 | 300 | 1018 × 16 × 3 |
| `prensa_mesa.stl` | 2 prensas que fijan la fontura a la mesa | 2 | 600 | 920 × 60 × 50 |
| `cuentafilas.stl` | Caja del cuentafilas | 1 | 300 | 70 × 35 × 30 |
| `aguja_vastago.stl` | 200 vástagos de aguja | 200 | 2.400 | 896,6 × 128 × 0,9 |
| `aguja_gancho.stl` | 200 ganchos de aguja | 200 | 26.400 | 896,1 × 30,1 × 3,3 |
| `aguja_lengueta.stl` | 200 lengüetas, cerradas | 200 | 2.400 | 896,2 × 35,5 × 0,5 |
| `aguja_talon.stl` | 200 talones de aguja | 200 | 2.400 | 896,7 × 32 × 7,5 |
| `carro_cuerpo.stl` | Cuerpo del carro | 1 | 300 | 300 × 200 × 50 |
| `carro_manija_izq.stl` | Manija izquierda del carro | 1 | 300 | 12 × 14 × 70 |
| `carro_manija_der.stl` | Manija derecha del carro | 1 | 300 | 12 × 14 × 70 |
| `carro_barra.stl` | Barra de la manija | 1 | 300 | 200 × 22 × 16 |
| `dial_puntada.stl` | Perilla del dial de puntada, con su marca | 2 | 172 | 55,9 × 55,9 × 15 |
| `dial_aro.stl` | Aro del dial de puntada | 1 | 768 | 67 × 67 × 3 |
| `brazo_guiahilo.stl` | Brazo que lleva el guiahilo | 1 | 300 | 240 × 22 × 5 |
| `placa_levas.stl` | Placa de levas (debajo del carro) | 1 | 300 | 300 × 120 × 3 |
| `leva_ranura.stl` | Las 2 paredes de la ranura de la leva, en la posición del dial 6 | 2 | 2.184 | 160 × 26 × 1,9 |
| `guiahilo.stl` | Guiahilo | 1 | 64 | 5 × 5 × 30 |
| `guiahilo_ojal.stl` | Ojal del guiahilo | 1 | 256 | 5,8 × 1,4 × 5,8 |
| `mastil_tensor.stl` | Mástil tensor | 1 | 48 | 10 × 10 × 500 |
| `brazo_tensor.stl` | Brazo tensor | 1 | 32 | 5 × 180 × 5 |
| `cono_hilo.stl` | Cono de hilo | 1 | 128 | 130 × 130 × 150 |
| `peine.stl` | Peine que cuelga del tejido | 1 | 300 | 470 × 6 × 10 |
| `gancho_pesa.stl` | 2 ganchos de las pesas | 2 | 64 | 243 × 3 × 40 |
| `pesa.stl` | 2 pesas | 2 | 192 | 276 × 36 × 60 |
| `aguja_completa.stl` | Una aguja sola (vástago, gancho, lengüeta y talón), centrada en x = 0 | 4 | 168 | 1,2 × 104,5 × 8,3 |
| `ensamble_completo.stl` | Todas las piezas juntas, menos aguja_completa | 1234 | 48.020 | 1500 × 700 × 1222,5 |

## Antes de imprimir o fabricar

- Es un modelo de estudio. Las medidas, salvo la galga de 4,5 mm, son supuestas. No tiene tolerancias de ajuste ni holguras.
- Las agujas, las lengüetas y los ganchos son muy finos (0,35 a 1,1 mm). Una impresora FDM no los reproduce bien. Para verlas impresas, escala la aguja completa (por ejemplo, ×5) o usa resina.
- Las piezas no tienen agujeros, ejes ni uniones de ensamble. El carro no corre sobre el riel ni la leva mueve los talones si imprimes las piezas tal cual.
- Para imprimir una pieza sola, centra la pieza en la cama de tu programa de impresión. Las coordenadas de ensamble la ponen lejos del origen.

## Cómo regenerar

En la carpeta `codigo/stl/`:

1. Construye la página: `node <teardown>/sims/build.mjs <ruta>/codigo/stl`.
2. Extrae los archivos: `TEARDOWN=<teardown> CHROMIUM=<chrome> node codigo/stl/stl-extract.mjs teardown-out/dist/stl.html <carpeta-salida>`.
3. Cierra los bordes abiertos: `python3 codigo/stl/tapar.py aguja_gancho.stl leva_ranura.stl aguja_completa.stl` (requiere `pip install trimesh`).
4. Rehaz `ensamble_completo.stl` uniendo los demás archivos con trimesh, o usa el que viene aquí.
