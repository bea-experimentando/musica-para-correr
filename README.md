# Música para correr al ritmo de tus pasos

Generador de playlists para correr o caminar en el que el tempo de cada canción (BPM) encaja con tu cadencia (pasos por minuto). Calentamiento, bloque principal y vuelta a la calma, cuadrados al minuto con canciones enteras.

**Úsalo aquí:** https://beatrizlizana.com/musica-para-correr-cadencia-bpm/

Si te sirve, dale una ⭐ al repositorio.

## Qué hace

- Eliges la sesión (caminata, test de Cooper, rodaje, tirada larga o minutos a mano) y tu cadencia, de 95 a 185 pasos por minuto.
- Eliges la música por estilos y época, o subes tu propia lista de Spotify exportada con [Exportify](https://exportify.net) (CSV) o tu `YourLibrary.json`.
- La herramienta arma la lista con canciones enteras cuya suma de duraciones se acerca a los minutos que pides, y te la deja lista para pasar a Spotify con [Tune My Music](https://www.tunemymusic.com/).
- Todo ocurre en el navegador: no hay servidor que reciba tu lista ni cuenta que crear.

## Cómo funciona por dentro

Todo el algoritmo está en [`app.js`](app.js), en la función `build()`:

1. **Objetivo de tempo por canción.** Cada fase tiene una curva de pasos por minuto: el calentamiento sube hacia tu cadencia, la carrera puede ser constante o progresiva (de cadencia − 6 a cadencia + 8) y la vuelta a la calma baja hacia el paso de caminar.
2. **Coste de cada canción.** Es la distancia entre sus pasos por minuto y el objetivo, con penalización si es de otro estilo, si ya salió en una mezcla anterior o si la quitaste a mano, y algo de ruido para que cada mezcla sea distinta. Las canciones lentas cuentan al doble: 78 BPM sirven para 156 pasos.
3. **Cuadrar tiempos.** Para cada fase prueba con `n − 1`, `n` y `n + 1` canciones, elige de forma voraz y hace dos pasadas de mejora local para acercar la suma de duraciones al tiempo pedido. En el test de Cooper la carrera nunca baja de 12 minutos.
4. **Otra mezcla.** Las canciones que ya salieron se apartan, para ir rotando por toda tu lista en lugar de repetir siempre las mismas.

## Probarlo en local

La base de canciones real no está en el repositorio (ver más abajo). Para probarlo con canciones inventadas:

```sh
cp canciones-bpm.ejemplo.js canciones-bpm.js
python -m http.server 8000
```

Y abre http://localhost:8000. El logo y el favicon se cargan desde rutas de beatrizlizana.com, así que en local no se ven.

## La base de canciones

La página publicada usa una base de unas 4.000 canciones del Billboard Hot 100 (1965-2021) con su tempo y duración. Esos datos vienen del análisis de audio de Spotify, y sus condiciones de uso limitan redistribuirlos, así que **no se incluyen aquí**.

El formato está documentado en [`canciones-bpm.ejemplo.js`](canciones-bpm.ejemplo.js): un array `window.CANCIONES` con filas `[título, artista, BPM, pasos por minuto, sirve para correr, duración en segundos, id de Spotify, máscara de estilos, año]`. Puedes construir la tuya con cualquier fuente de tempos que tengas derecho a usar.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página: textos, estilos propios, el cuaderno de «La ciencia detrás» y la cinta de compartir |
| `app.js` | El generador: estado, algoritmo, lectura de tu lista, gráfico, buscador y velocidad aproximada de cinta |
| `comun.css` | Estilos del generador |
| `canciones-bpm.ejemplo.js` | Base de ejemplo con canciones inventadas |
| `api/ia-log.php` | Registro anónimo del «Atajo con IA» (sin IP ni cookies) |
| `fuentes/` | Bodoni Moda, alojada en el propio servidor |
| `cabecera.*`, `cabecera-movil.*` | Vídeo de la cabecera (WebM y MP4) y su fotograma fijo; en móvil se carga la versión recortada |

## Créditos y licencias

- Código: [GPL-3.0](LICENSE), © Beatriz Lizana ([Experimentando](https://beatrizlizana.com)).
- Tipografía Bodoni Moda: SIL Open Font License 1.1 ([`fuentes/OFL.txt`](fuentes/OFL.txt)).
- Iconos de WhatsApp, Telegram, LinkedIn y X: [Simple Icons](https://simpleicons.org) (CC0). Las marcas pertenecen a sus dueños.
- Foto de cabecera: [StockSnap](https://stocksnap.io/photo/people-running-2USDVKPSWS), CC0.
- Vídeo de cabecera: collage propio sobre esa foto. La letra que se lee es original.
- Cadencia e intensidad al caminar: estudio CADENCE-Adults (2020).
