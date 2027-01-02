# Revisión técnica — julio 2026

> **Nota de esta ronda (fusión con contenido nuevo):** el usuario subió una
> versión más nueva del proyecto con contenido real agregado en otras
> sesiones — la herramienta 13 **Biofeedback Vocal en Tiempo Real** (nueva) y
> una **Biblioteca Educativa** ampliada a 23 temas con buscador. Esta ronda
> combina ese contenido nuevo con **todas** las mejoras de la revisión
> original (ver el resto de este documento), reaplicadas donde correspondía,
> más una auditoría fresca de seguridad/accesibilidad específicamente sobre
> el contenido nuevo (que no había sido revisado antes). Cambios de esta
> ronda puntual:
> - **Bug real encontrado y corregido:** el buscador de la Biblioteca
>   Educativa era sensible a tildes — buscar "nodulos" no encontraba
>   "nódulos". Se normalizan tildes/diacríticos en ambos lados de la
>   comparación antes de buscar.
> - Dos bugs de `aria-label` fijo en español que nunca se traducían (mismo
>   patrón encontrado antes en el lector de accesibilidad): el filtro de
>   categorías de la Biblioteca Educativa, y los campos mínimo/máximo Hz de
>   Biofeedback Vocal. Corregidos con el mecanismo `data-i18n-aria` que la
>   propia plataforma ya tenía (solo faltaba usarlo ahí).
> - Se aplicaron a ambas herramientas nuevas/actualizadas todas las
>   convenciones ya establecidas: Open Graph/Twitter Cards, ícono
>   `apple-touch-icon`, protección anti-flash de tema **e idioma**, y
>   versión de caché (`?v=2`) en los archivos compartidos.
> - `sitemap.xml` actualizado con la 13ª herramienta.
> - Verificado con Playwright: búsqueda de la biblioteca, cambio de idioma
>   en Biofeedback Vocal, y el tour guiado ampliado del portal (ahora 19
>   pasos en vez de 8, uno por cada herramienta) — sin errores de consola
>   en ninguna de las 14 páginas.
> - Paridad ES/PT/EN verificada en ambos `i18n-dict.js` nuevos/actualizados
>   (68/68/68 claves en Biblioteca Educativa, 66/66/66 en Biofeedback
>   Vocal, sin diferencias).
>
> **Pase final de verificación (antes de esta entrega):** sintaxis de
> absolutamente todo el JS del proyecto (archivos sueltos + cada bloque
> `<script>` inline de las 14 páginas) revisada con `node --check`, cero
> errores; cada referencia local a un archivo (íconos, hojas de estilo,
> scripts, imágenes) verificada contra el disco, todas resuelven; sin IDs
> duplicados en ninguna página; los 13 `apple-touch-icon.png` + la imagen
> Open Graph son PNGs válidos y no están corruptos; barrido de
> accesibilidad (inputs sin nombre accesible) en las 14 páginas — los 2
> únicos casos encontrados son inputs de archivo ocultos (`display:none`)
> disparados por un botón visible que sí tiene su propio texto/label, así
> que no son un problema real; prueba de la denegación de micrófono en
> Biofeedback Vocal en un navegador sin micrófono real — muestra el mensaje
> de error amigable esperado, sin errores no controlados.

---


Este documento resume la revisión técnica y el pase de refinamiento hecho sobre
la plataforma. El objetivo no fue reescribir nada, sino auditar el código ya
funcional y corregir/elevar lo que un ingeniero senior detectaría en una
revisión profesional. Todo lo listado abajo fue **verificado con pruebas
automatizadas en navegador (Playwright/Chromium headless)**, no solo revisado
a simple vista.

## 🔴 Seguridad

- **XSS corregido en Bitácora de Sesiones.** El botón "Ver historial" de la
  tabla de pacientes armaba su `onclick` interpolando el nombre del paciente
  con un escapado manual de comillas que no alcanza a proteger contra
  inyección HTML/JS. Era explotable en la práctica a través de la función de
  "importar backup" (un archivo JSON con un nombre de paciente diseñado a
  propósito, abierto por la propia clínica). Se reemplazó por un atributo
  `data-patient-id` (escapado con `escapeHtml`) + un listener delegado, que no
  tiene ese punto de fuga. Probado con un payload real de prueba: ya no se
  ejecuta ningún script y la función de filtrado sigue andando igual que
  antes para nombres normales.
- **Protección contra inyección de fórmulas en CSV** (a veces llamada "CSV
  injection"): si un campo exportado a CSV empieza con `=`, `+`, `-` o `@`,
  Excel/Sheets puede interpretarlo como una fórmula al abrirlo. Se detectó un
  caso concreto explotable: en *Sesión diaria*, el nombre de una grabación de
  audio subida por archivo (`file.name`) se volcaba al CSV sin ningún resguardo.
  Se creó una utilidad compartida (`csvField`/`toCsv`/`downloadCsv` en
  `assets/shared.js`) que neutraliza esto, aplica comillas RFC 4180
  correctamente y agrega BOM UTF-8 (para que tildes/ñ se vean bien en Excel).
  Se aplicó en los 5 archivos que generan CSV.
- Los `<script>` externos (jsPDF/JSZip) ahora se cargan con
  `crossorigin="anonymous"` / `referrerPolicy="no-referrer"` al inyectarse.
  **Pendiente:** agregar hash SRI (`integrity="sha..."`) verificado — ver
  sección "Pendientes".

## 🟠 Fidelidad a lo que promete el propio README

- Se agregó `.nojekyll` (el README decía que ya estaba incluido en el
  repositorio; no estaba en el .zip).
- Se corrigió el Service Worker de *Ejercicios Vocales* (`vocalizador/sw.js`):
  no precacheaba su propio `i18n-dict.js` ni los 5 archivos compartidos del
  portal (`i18n-engine.js`, `theme-switcher.js`, `a11y-reader.js`,
  `shared.js`, `shared.css`), pese a que la página los necesita para
  funcionar. Esto significaba que, en el peor caso (primera visita y luego
  sin conexión), el idioma, el tema y el lector de accesibilidad podían
  quedar rotos en modo offline — justo lo que el modo PWA promete evitar. Se
  agregaron a la lista de precache y se hizo el `install` más resiliente
  (si un archivo puntual falla al precachear, no aborta todo el proceso).

## 🟡 Accesibilidad

- El botón del lector de voz (accesibilidad) bajaba su opacidad al 55%
  cuando estaba desactivado — es decir, se volvía más difícil de ver
  justo para las personas con baja visión que más lo necesitan. Se
  reemplazó por un color apagado sin perder opacidad.
- El control deslizante de velocidad de lectura tenía un `aria-label` fijo
  en español que nunca se traducía al cambiar de idioma. Corregido.
- Los 3 widgets flotantes (tema 🎨, idioma 🌐, accesibilidad 🔊) ahora
  exponen `aria-expanded`/`aria-haspopup` correctamente, se cierran con
  `Escape` y devuelven el foco al botón — antes ninguno lo hacía.
- El lector de voz ya no intenta "pronunciar" los emojis (algunos motores de
  síntesis de voz los leen como palabras sueltas tipo "paleta de artista");
  el texto visual/subtítulo sigue mostrando los emojis normalmente.

## 🟢 Rendimiento

- **jsPDF/JSZip ahora se cargan bajo demanda.** Antes, 8 herramientas
  cargaban jsPDF (y una además JSZip) en el `<head>`, en cada visita,
  aunque la mayoría de las personas nunca hace clic en "Exportar PDF". Ahora
  se cargan recién al primer clic en exportar, con manejo de error idéntico
  al que ya existía (mensaje amigable si no hay conexión). Verificado con
  clics reales simulados: sin errores no controlados.
- `theme-color` ahora existe y es consistente en las 13 páginas (antes solo
  2 de 13 lo tenían) y se actualiza dinámicamente según el tema pastel
  elegido, en vez de quedar fijo.

## 🔵 SEO técnico

- Open Graph + Twitter Cards agregados en las 13 páginas (antes no existían
  en ninguna: al compartir un link en WhatsApp/redes, no se veía nada).
- Se creó una imagen de marca (`assets/og-image.png`, 1200×630) usando los
  colores/tipografía reales del sitio, y se agregó como `og:image`/
  `twitter:image` en las 13 páginas (con `twitter:card` actualizado a
  `summary_large_image`). Antes de esto, compartir un link mostraba solo
  texto; ahora también muestra una imagen de marca.
- `canonical` y `og:url` ahora se completan dinámicamente en tiempo de
  ejecución (a partir de `location.href`), porque el dominio real de
  despliegue no se puede conocer de antemano (el proyecto está pensado para
  funcionar en GitHub Pages, un dominio propio o una subcarpeta).
- Se agregó `robots.txt`.
- Se agregó `sitemap.xml` — **requiere una edición manual antes de usarlo**:
  reemplazar `TU-DOMINIO-AQUI` por el dominio real una vez publicado (está
  documentado dentro del propio archivo).

## ⚪ Consistencia

- Se agregó `apple-touch-icon` a las 13 páginas (antes solo lo tenía
  *Ejercicios Vocales*, la única marcada como PWA instalable). Se generaron
  a partir del mismo ícono de color que cada herramienta ya usaba como
  favicon, así que alguien que agregue cualquier herramienta a su pantalla
  de inicio en iPhone/iPad ahora ve un ícono a color en vez del genérico.

- Se corrigió el `lang` de *Plataforma de Análisis Acústico* (`es-CL` →
  `es`, igual que las otras 12 páginas).
- Se extendió el pequeño script anti-parpadeo que ya existía para el tema
  pastel (evita ver el tema equivocado por una fracción de segundo al
  cargar) para que además aplique el idioma guardado al `<html lang>` antes
  del primer pintado — antes solo el tema tenía esta protección.
- Los 5 archivos compartidos modificados (`shared.js`, `shared.css`,
  `i18n-engine.js`, `theme-switcher.js`, `a11y-reader.js`) ahora se cargan
  con `?v=2` en las 13 páginas, para que los navegadores de quienes ya
  visitaron el sitio no sigan usando una copia vieja en caché.

## Archivos nuevos
`/.nojekyll`, `/robots.txt`, `/sitemap.xml`, `/docs/`,
(documentación)

## Cómo se verificó
Cada cambio se probó cargando las 13 páginas en Chromium headless
(Playwright) y revisando la consola en busca de errores; los cambios de
mayor riesgo (el fix de XSS, los widgets, el cambio de tema/idioma, la carga
diferida de PDF) se probaron además con interacciones reales simuladas
(clics, teclado) y no solo lectura de código.

---

## Revisión de diciembre 2026 — integración de Lectura afirmativa y orden del repo

**Nueva herramienta (14ª): `lectura-afirmativa/`** (antes proyecto aparte «Voz Afirmativa»), incluida **tal cual la versión original** (su propio tema claro/oscuro, interfaz en español, sin cambios de código). Se integra al portal con su tarjeta, el paso del tour, README, sitemap y scripts QA. Es autónoma: sus ajustes usan `va2`, `va2c` y `vat` en localStorage. No usa los temas pastel, el idioma PT/EN ni el botón 🎧 del resto.

**Optimización de herramientas existentes**: `biofeedback-vocal` y `rango-tonal-afirmativo` (YIN con salida temprana y buffer reutilizado; estadísticas incrementales y escrituras DOM condicionales en biofeedback), `sesion-diaria` (buffer de audio reutilizado).

**Orden del repo**: eliminada la copia antigua `consultorio-vocal-platform-pastel_actualizado_4/` (8,8 MB, versión previa sin biofeedback) y `bitacora-sesiones_index.html` (copia suelta desactualizada de `bitacora-sesiones/index.html`). Los documentos `.md` de historial pasaron a `docs/` (`contexto-traduccion-i18n_7.md` → `docs/contexto-traduccion-i18n.md`).

## Fuente de audio compartida (Meet / Zoom / Teams)
`assets/audio-source.js` envuelve `navigator.mediaDevices.getUserMedia`: con la fuente «audio de la llamada» las peticiones de solo audio reciben un clon de la pista capturada con `getDisplayMedia` (una sola captura reutilizable, sin eco/AGC/supresión de ruido). Se carga en `<head>` de biofeedback, rango tonal, praat-web, vocalizador, sesión diaria y bitácora; botón 🎧 con ayuda trilingüe (textos en `i18n-engine.js`). Limitaciones del navegador: solo Chrome/Edge de escritorio; en Mac no hay audio del sistema (usar la llamada en el navegador o un cable virtual como BlackHole). Se añadió a la precaché de los SW de vocalizador (v5) .

## Pantalla de acceso (dic 2026)
- `login.html` + `assets/auth-gate.js`: el guardián es el primer `<script>` del `<head>` de las 16 páginas; sin sesión redirige a `login.html`. `piano-en-vivo/sala.html` queda abierta a propósito (pacientes).
- Credenciales verificadas con PBKDF2-SHA256 (150.000 iteraciones); no hay texto plano en el código. Para cambiarlas: recalcular el hash con la misma sal y reemplazar `HASH` en `assets/auth-gate.js` y `SALT`/`ITER` en `login.html` si cambian.
- Limitación: es un control en el navegador (sitio estático). Disuade, pero no reemplaza un acceso protegido por servidor.

## Resonancia en vivo y Protocolo de evaluación (dic 2026)
- `assets/formant-engine.js`: motor compartido (YIN + LPC por raíces para F1–F3, CPP aproximado, LTAS/α-ratio/pendiente, acumulador de capturas). Verificado con vocales sintéticas (error ≈ 5 %, ~1 ms por cuadro).
- `resonancia-formantes/`: biofeedback de formantes con metas relativas a la línea base de cada paciente, espectro LPC, espacio vocálico y captura de vocales; acepta la fuente 🎧 (audio de llamada).
- `protocolo-evaluacion/`: CAPE-V, GRBAS, acústica en vivo, MPT y s/z, VHI-10, puntajes TWVQ/GENDER-Q (solo total; no se reproducen ítems con licencia), comparación entre evaluaciones e informe imprimible.
- `assets/lab.css`: estilos comunes de ambas herramientas.

- `ruta-afirmativa/`: ruta de 12 sesiones + 3 refuerzos (1, 3 y 6 meses) para voz femenina, masculina y neutra, con agenda, tareas, registro por sesión, criterios de avance, cuidados, carga a la bitácora y gráfico de evolución (`cv-ruta-v1`). Basada en literatura hasta dic. 2026; el punto de control de la sesión 4 es una heurística propuesta.
- `resonancia-formantes/`: barra fija inferior «Analizar» con avance automático a la siguiente vocal.
- `banco-frases/`: frases y textos originales por contexto, nivel y foco; modo de práctica con cronómetro y palabras por minuto; favoritas y frases propias (`cv-frases-v1`).
- `lectura-afirmativa/`: con audio de llamada (🎧) el reconocimiento de palabras usa siempre la pista de la llamada (antes, sin micrófono elegido, escuchaba el micrófono local y avanzaba con cualquier cosa), ignora resultados cuando la llamada está en silencio, activa Silero/SwiftF0 automáticamente y exige tono para contar sílabas. Lectura corrida: ventana de 5 palabras, avance por estabilidad del reconocimiento (sin quedar una palabra atrás) y desplazamiento de pantalla sin animación por sílaba. Cache `va-v15`.
- `piano-en-vivo/`: salas rehechas. PeerJS y QR incluidos en el repositorio (sin depender del CDN), reconexión automática del servidor de señal, varios STUN más TURN de respaldo, latido y reconexión del paciente, PIN opcional, cierre de entrada, lista de conectados con expulsar, permiso para tocar por paciente o para todos, mensajes a la sala, QR, diagnóstico de red.
- `sesion-nube/` + `assets/cloud.js`, `cloud-badge.js`, `voice-analysis.js`: historial en la nube con Supabase (login real + RLS), cifrado AES-GCM en el navegador (clave PBKDF2 de una clave que solo conoce la usuaria), sincronización de las claves de localStorage de bitácora, protocolo, resonancia, ruta y frases con detección de conflictos, y grabación de una /a/ al inicio y al final de cada sesión (mic o audio de Meet/Zoom) con análisis F0, F1–F3, CPP, HNR, jitter y shimmer aproximados, espectrograma y comparación por sesión.

## Nube transversal
- `cv-core.js`: nube + paciente activo en 12 herramientas; `DEFAULT_KEYS` ampliado (evaluación, esfuerzo, anamnesis, higiene, rango tonal, biofeedback).
- Dashboard longitudinal: +7 fuentes (`sources.js`) y tabla de tendencias.

## Estudio de canto en vivo
- `canto-tecnologico/`: laboratorio de afinación con patrones (puntaje por nota), vibrato (tasa y amplitud), messa di voce, brillo 2–4 kHz y pasaje/sirena con detección de quiebres; 5 programas de sesión; historial `cv-canto-v1` (nube) y fuente en el Dashboard longitudinal. Medidas orientativas.
- Estudio de canto: +4 ejercicios (eco de melodías, intervalos, ataque limpio, aguante) y 3 patrones (escala rápida, octavas, terceras); programa «Juegos de oído y control».

## Calibración de la nota cómoda
- `assets/cv-core.js`: `CVPatient.cal.get/set/hz` guarda el perfil `{midi, f0, ts}` por persona en `cv-voice-cal-v1` (sincronizado en la nube).
- Estudio de canto: botón «🎯 Detectar mi nota cómoda» (4 s de «aaa», mediana de F0, exige estabilidad ≤3 st); al elegir a la persona los ejercicios parten de su nota; el programa automático calibra primero si falta.

## Aplicación del documento de hallazgos (dic 2026)
- Ruta afirmativa: el puntaje TWVQ/TVQ registra el instrumento y valida 30–120 solo para TWVQ.
- Protocolo de evaluación: escalas separadas de feminidad y masculinidad (persona, ideal y evaluador/a, sin promediar), tarea de origen del juicio, naturalidad; F0 mín/máx e intensidad relativa por tarea.
- Anamnesis: sección opcional «Voz afirmativa y contexto» (pronombres, hormonas, binder con aviso, cirugías, síntomas, demandas, compensación, adaptaciones).
- Nueva herramienta 22 `mi-voz-meta/` («Mi voz, mi meta»): meta propia, voz actual vs ideal en dos escalas, situaciones con evitación, avance, cuestionarios (solo puntaje, sin ítems), plazos orientativos, hitos propios, historial sin tratar el cambio de meta como retroceso; clave `cv-meta-v1` sincronizada y fuente del dashboard.
- Herramientas 23 y 24: `seguimiento-testosterona/` (línea base, hitos 3–24 meses, F0 lectura/espontánea medida con `assets/cv-capture.js`, avisos para la profesional) y `transferencia-vida-real/` (escalera propia, registros sin puntaje de fallo, guiones de teléfono). Claves `cv-testo-v1` y `cv-transf-v1` sincronizadas y en el dashboard.
- Biofeedback: botones ±5 Hz para la banda y aviso de que el brillo es el centroide espectral.
- Herramientas 25–27: `seguimiento-glotoplastia/` (`cv-glot-v1`), `voz-binder/` (`cv-binder-v1`, ejercicios suaves en borrador para revisión de la clínica) y `bienestar-derivacion/` (`cv-deriv-v1`, protocolo y registro de derivaciones; no alimenta el dashboard ni calcula riesgo).
- Portal: `assets/portal-organizer.js` agrupa las herramientas en 5 categorías con orden (categoría, flujo de sesión, A–Z, más usadas, novedades), filtro por categoría y búsqueda; insignia «Nuevo».
- Dashboard: «Respaldo y borrado por persona» (`dashboard-longitudinal/backup.js`): respaldo por persona o completo, restauración/fusión y borrado con doble confirmación en este equipo.
- Grabadora universal `assets/cv-recorder.js` (botón ⏺ en las 28 herramientas): graba el micrófono elegido o el audio 🎧, escucha y exporta cada toma en WAV; el audio no se guarda ni se sube.
- Herramienta 28 `laboratorio-entonacion/`: frases propias en español por tipo, contorno de F0 en semitonos, rango, variación y dirección del final, WAV, CSV; clave `cv-entona-v1`.
- Herramienta 29 `registro-competencias/` (`cv-comp-v1`): autoevaluación por áreas, formación/supervisión y conteos de casos; sin datos de pacientes ni dashboard.

## Lectura afirmativa: rendimiento y audio de videollamada
- El análisis ya no usa `requestAnimationFrame` (se pausaba si la pestaña quedaba en segundo plano, p. ej. junto a Meet/Zoom): ahora lo mueve un temporizador en un Worker.
- Detección de tono (YIN) decimada a ≤24 kHz y 1024 muestras: ~8 veces menos CPU.
- Motor avanzado (SwiftF0 + Silero): lotes de 1024 muestras, máx. 2 inferencias pendientes (antes 256 y 6), hilos extra si hay aislamiento.
- Whisper: búfer circular Float32Array en vez de arreglo JS que crecía por muestra.
- Audio de llamada: detector de sílabas más tolerante (audio comprimido por Meet/Zoom) y avance por ritmo estimado dentro de una palabra si hay voz sostenida.
- Service worker `va-v16`.
