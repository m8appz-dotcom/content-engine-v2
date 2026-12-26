# Conversor de láminas a trazos

Estos scripts se usaron una vez para pasar las láminas de personajes a los módulos de `personajes/`. El juego no los necesita y las láminas no están en el repositorio.

1. `trazador.py` y `trace2.py` detectan regiones de color y líneas de tinta y las ajustan a curvas cúbicas.
2. `recolor.py` aprende el paso de colores del ejército blanco al negro para las vistas negras que no tenían lámina propia.
3. `build.py` separa cada vista en capas articuladas (cabeza, torso, brazo, arma, piernas, capa…) y escribe un módulo con coordenadas y colores.

Necesitan Python 3 con `numpy`, `opencv-python`, `scipy`, `scikit-image`, `scikit-learn` y `numba`.
