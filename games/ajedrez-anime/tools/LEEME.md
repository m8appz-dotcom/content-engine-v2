# Conversor de láminas a trazos

Estos scripts se usaron una vez para pasar las láminas de personajes a los módulos de `personajes/`. El juego no los necesita y las láminas no están en el repositorio.

1. `celdas.py` recorta cada personaje de su lámina, quita el fondo y alinea sus tres expresiones (reposo, ataque y golpe).
2. `reparto.py` separa base, cuerpo, cordón y párpados, y escribe un módulo por personaje con coordenadas y colores.
3. `trace2.py` y `trazador.py` detectan regiones de color y líneas de tinta y las ajustan a curvas cúbicas.

Necesitan Python 3 con `numpy`, `opencv-python`, `scipy`, `scikit-image`, `scikit-learn` y `numba`.
