# Lectura afirmativa

Herramienta de práctica para el acompañamiento vocal afirmativo (personas trans y de género diverso), pensada desde la mirada fonoaudiológica. Integrada en Consultorio Vocal; también funciona sola (`/lectura-afirmativa/`, instalable como PWA y sin conexión).

## Qué hace
- 4 niveles (palabras → frases → intención → textos) editables en `data/ejercicios.json`, más «Mis textos». Separar con guiones define las sílabas (`ma-ña-na`).
- Nota guía de piano (Do3–Si4) y rango en semitonos elegido por la persona, o bandas de referencia editables.
- Tono en vivo y nivel de voz con umbral; cada sílaba queda marcada dentro del rango (liso), más grave (punteado) o más agudo (rayado).
- Seguimiento automático por sílaba (energía de voz) corregido por reconocimiento de palabras: **Navegador** (Web Speech) o **Whisper local** (Transformers.js; el audio no sale del equipo).
- Calibración, prueba previa con autoajuste, motor avanzado opcional (SwiftF0 + Silero VAD), exportación CSV.
- Interfaz en español, portugués e inglés (`i18n-dict.js`); los textos de práctica y el silabeo son del español.

## Estructura
```
lectura-afirmativa/
├── index.html · i18n-dict.js · manifest.webmanifest · sw.js · apple-touch-icon.png
├── css/lectura.css          estilos (temas pastel del portal)
├── js/app.js                interfaz, bucle de lectura, calibración, exportación
├── js/text.js · pitch.js    silabeo/normalización y detector YIN (funciones puras)
├── js/capture.js · pcm-worklet.js   captura de audio compartida (un solo AudioWorklet)
├── js/advanced.js + advanced-worker.js   motor avanzado en Web Worker
├── js/whisper.js  + whisper-worker.js    Whisper local en Web Worker
├── data/ejercicios.json · models/*.onnx · icons/
```

## Rendimiento (por qué ya no se «pega»)
- Whisper y los modelos ONNX corren en **Web Workers**; antes bloqueaban el hilo principal con cada transcripción.
- YIN diezmado a ~16 kHz con salida temprana: ~36× más rápido (diferencia máxima medida: 11 centésimas de tono).
- Un único AudioWorklet con bloques de 1024 muestras (antes dos nodos, mensajes cada 128).
- CSS sin `backdrop-filter`, sin fondo fijo ni capa de ruido a pantalla completa; barras de nivel con `transform`.
- DOM en caché y escritura solo cuando cambia; pintado de sílabas a ~10 Hz; ajustes guardados solo si cambian.
- Service Worker: modelos con cache-first, resto stale-while-revalidate.

## Datos locales
`localStorage`: `va2` (ajustes) y `va2c` (Mis textos). El audio no se guarda.

## Créditos y licencias
SwiftF0 (Nieradzik, 2025, MIT), Silero VAD (Silero Team, MIT), ONNX Runtime Web 1.22.0 (Microsoft, MIT), Transformers.js y Whisper. Ver `models/LICENCIAS.txt`. Sílabas: de Jong & Wempe (2009). Tono: YIN (de Cheveigné & Kawahara, 2002).

Herramienta de apoyo; no reemplaza la evaluación ni el acompañamiento de un/a fonoaudiólogo/a.
