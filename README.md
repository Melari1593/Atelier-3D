# Atelier 3D

Prototipo de una página web para explorar conceptos de piezas imprimibles en 3D.

## Funciones

- Vistas conceptuales de figura articulada, llavero, molde negativo, conectores y placa.
- Ajuste de ancho, alto, grosor, color, texto, acabado, conector y orificio.
- Imagen de referencia procesada solamente en el navegador.
- Guardado local de la configuración con `localStorage`.
- Exportación de una **base rectangular STL** con las dimensiones indicadas, como punto de partida para CAD. Los detalles de la vista previa no se incorporan a ese archivo.

## Ejecutar

Abre `dist/index.html` en un navegador moderno. No necesita instalación ni servidor.

## Estado

Este es un prototipo de interfaz. Antes de imprimir una pieza, termina su geometría en CAD y revisa malla, tolerancias y resistencia en el laminador.

Sitio privado de demostración: https://atelier-3d-utilidades.karla-m-r93.chatgpt.site

## Tejedora para suéter

La carpeta [`tejedora-sueter/`](tejedora-sueter/) tiene un simulador 3D de una tejedora plana doméstica de una fontura. Muestra cómo las levas del carro mueven las agujas de lengüeta y cómo una pasada teje una fila.

- `tejedora-sueter/tejedora.html`: el simulador interactivo. Ábrelo en el navegador.
- `tejedora-sueter/stl/`: 33 piezas en STL (mm, Z hacia arriba).
- `tejedora-sueter/codigo/`: el código fuente, hecho con [teardown](https://github.com/elvarofficial/teardown).

