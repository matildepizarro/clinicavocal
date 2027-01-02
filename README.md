<div align="center">

# 🎙️ Consultorio Vocal

### La suite digital gratuita y de código abierto para fonoaudiólogos de voz
### The free, open-source digital suite for voice speech-language pathologists
### O conjunto digital gratuito e open source para fonoaudiólogos de voz

**Creado por Matilde Pizarro Toro · Fonoaudióloga**

[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-4fb894?style=flat-square)](#-licencia--license--licença)
[![Sin backend](https://img.shields.io/badge/backend-cero%20servidores-5bb3e0?style=flat-square)](#-arquitectura-técnica--tech-stack--arquitetura-técnica)
[![14 herramientas](https://img.shields.io/badge/herramientas-21-e0a5c8?style=flat-square)](#-las-21-herramientas)
[![3 idiomas](https://img.shields.io/badge/idiomas-ES%20%C2%B7%20PT%20%C2%B7%20EN-e0a5c8?style=flat-square)](#-idioma--language--idioma)
[![Accesible](https://img.shields.io/badge/accesibilidad-lector%20por%20voz-9b8bd4?style=flat-square)](#-accesibilidad--accessibility--acessibilidade)
[![PWA offline](https://img.shields.io/badge/PWA-funciona%20sin%20internet-f5b98a?style=flat-square)](#-arquitectura-técnica--tech-stack--arquitetura-técnica)

**[🇪🇸 Español](#-español)** · **[🇧🇷 Português](#-português)** · **[🇬🇧 English](#-english)**

</div>

---

## 🇪🇸 Español

### Tu consultorio de fonoaudiología vocal, en una pestaña del navegador

¿Cuántas veces armaste una rutina de ejercicios vocales a mano, cronómetro en una
ventana y planilla en otra? ¿Cuántas veces quisiste **medir** el rango vocal de tu
paciente, su vibrato, su esfuerzo fonatorio o su afinación, y terminaste haciendo
cálculos a ojo? **Consultorio Vocal** es una plataforma clínica completa —veintinueve
herramientas profesionales bajo un mismo portal— pensada por una fonoaudióloga,
para fonoaudiólogos, para que tu tiempo de sesión sea para tu paciente y no para
pelear con planillas.

Es **gratis**, es **de código abierto**, no necesita instalación, no pide una
tarjeta de crédito, no manda tus datos a ningún servidor, y la publicás en internet
en menos de cinco minutos con GitHub Pages.

> 💗 *No es un mockup ni una demo. Es la herramienta que Matilde Pizarro Toro usa
> en su propio consultorio, ahora disponible para toda la comunidad
> fonoaudiológica hispanohablante, lusófona y anglófona.*

### 🧰 Las 29 herramientas

| Herramienta | Qué resuelve en tu día a día clínico |
|---|---|
| 🩺 **Evaluación Clínica de Voz** | Batería de evaluación vocal: IDV-Cl (adaptación chilena oficial del VHI), IDV-Cl-10, GRBAS, tiempo máximo de fonación y relación s/z, con historial por paciente y exportación a PDF. |
| 🎵 **Ejercicios Vocales** | Entrenador vocal con escalas, arpegios y glissandos guiados por sintetizador de audio, detección de tu rango vocal cantando (clasifica automáticamente entre bajo, barítono, tenor, contralto, mezzosoprano y soprano), grabación y evaluación de afinación nota por nota, análisis de vibrato, afinador en tiempo real y rutinas personalizadas. Funciona **sin conexión** como app instalable (PWA). |
| 📊 **Plataforma de Análisis Acústico** | Tu Praat de bolsillo en el navegador: sube o graba audio y obtené F0, jitter, shimmer, HNR, espectrograma y mapa de vocales F1-F2 al instante, sin instalar software ni depender de un laboratorio. |
| 📋 **Bitácora de Sesiones** | Registro clínico de cada sesión —foco de trabajo, ejercicios realizados, sensaciones del paciente, notas clínicas, nivel y nota detectados— con exportación a PDF prolijo y con membrete, listo para la ficha del paciente. |
| ☀️ **Sesión Diaria** | Acompañamiento vocal afirmativo día a día, para pacientes que necesitan práctica constante y guiada entre sesiones presenciales. |
| 💪 **Medición del Esfuerzo Vocal** | Cuantificá el esfuerzo fonatorio percibido de tu paciente con la escala Borg CR-10 y síntomas asociados, útil para seguimiento de disfonías y fatiga vocal, con exportación a PDF. |
| 🌬️ **Respiración Cuadrada** | Temporizador visual de respiración cuadrada (4-4-4-4) para trabajar el soporte respiratorio antes o durante la sesión. |
| 🧴 **Higiene Vocal** | Checklist diario de hábitos de higiene vocal: hidratación, reflujo, descanso vocal y factores de riesgo, para que el paciente lo complete entre sesiones. |
| 📝 **Anamnesis Vocal** | Ficha estructurada de ingreso: antecedentes, hábitos y factores de riesgo vocal, con exportación a PDF lista para la ficha clínica. |
| 📚 **Biblioteca Educativa** | Referencia clínica ampliada en 23 temas con acordeón expandible y buscador de texto completo, en lenguaje cálido y sin jerga diagnóstica ("qué suele ayudar" en vez de "tratamiento"): desde fisiología de la producción vocal, nódulos, pólipos, reflujo laringofaríngeo, DTM, edema de Reinke, parálisis/paresia de pliegue vocal y presbifonía, hasta voz y comunicación afirmativa de género, masculinización vocal conductual, cirugía de modificación vocal, parámetros acústicos, técnicas de tracto vocal semiocluido, lesiones estructurales mínimas, higiene vocal profesional, videoestroboscopia, disfonía infantil, trastornos neurológicos de la voz, lesiones premalignas, fonomicrocirugía laríngea, tratamiento farmacológico, voz cantada y criterios de derivación. Cada tema con disclaimer de que no reemplaza una evaluación profesional. |
| 🏳️‍⚧️ **Rango Tonal Afirmativo** | Entrenamiento de tono habitual y rango objetivo para voz afirmativa de género, con glides guiados y seguimiento de progreso. |
| 🗣️ **Lectura Afirmativa** | Lectura guiada en voz alta con nota de piano de referencia y rango propio: el cursor sigue cada palabra y sílaba en vivo y las marca dentro del rango, más graves o más agudas. Motor avanzado opcional (SwiftF0 + Silero VAD) y Whisper local, ambos en Web Workers para no congelar la pantalla. Exporta CSV y funciona sin conexión (PWA). |
| 🎹 **Piano en vivo** | Piano virtual con acordes, escalas, metrónomo, grabación y exportación (MIDI/audio/JSON). «Sala en vivo»: los pacientes oyen lo que tocas en tiempo real desde el móvil con un enlace (WebRTC vía PeerJS; no se transmite voz ni datos clínicos). |
| 🌈 **Resonancia en vivo** | Formantes F1–F3, tono, espectro LPC y espacio vocálico en tiempo real, con metas individuales sobre la línea base de cada paciente y captura de vocales. Acepta el audio de Meet/Zoom (🎧). |
| ☁️ **Historial en la nube y /a/ de sesión** | /a/ al inicio y al final de cada sesión (presencial o Meet/Zoom) con análisis tipo Praat; pacientes, historial y audios cifrados en tu navegador y guardados en tu propio proyecto Supabase; sincroniza también las demás herramientas. Guía: `docs/NUBE_SUPABASE.md`. |
| 📈 **Seguimiento con testosterona** | Línea base, registros mensuales e hitos (3–24 meses): F0 en lectura y habla espontánea medida con el micrófono, rango, síntomas y avisos para la profesional. |
| 🪜 **Transferencia a la vida real** | Escalera propia de situaciones, esfuerzo y ansiedad sin puntaje de fallo, guiones de teléfono. |
| 🎼 **Laboratorio de entonación** | Contorno de F0, rango y variación por tipo de frase con frases propias en español, dirección del final, exporta WAV; sin puntaje de género. |
| 🎓 **Registro de competencias** | Autoevaluación por áreas, formación, supervisión y conteo de casos (sin datos de pacientes); imprime o exporta CSV. |
| 🩺 **Seguimiento de glotoplastia** | Antes de decidir, preoperatorio, 1 semana, 1 mes, 6 meses y control tardío; sin grabaciones con esfuerzo en el posoperatorio temprano. |
| 🎶 **Voz cantada y binder** | Registro de dolor, respiración, resistencia y rango con o sin binder, con ejercicios suaves; nunca pide dejarlo. |
| 🤝 **Bienestar y derivación** | Protocolo escrito de la clínica y registro de derivaciones con consentimiento; no calcula riesgo. |
| 🧭 **Mi voz, mi meta** | La persona define su meta con sus palabras, compara su voz actual con la ideal en dos escalas separadas (feminidad y masculinidad) y registra situaciones, avance y plazos. |
| 🎤 **Estudio de canto en vivo** | Laboratorio para cantantes con retroalimentación visual en tiempo real (afinación con patrones, eco de melodías, intervalos, ataque limpio, aguante, vibrato, messa di voce, brillo y pasaje) y 6 programas de sesión (calentamiento, técnica, SOVT, teleconsulta, juegos de oído y cierre); funciona con micrófono o con el audio de Meet/Zoom. |
| 📝 **Banco de frases y textos** | Frases y textos por contexto y nivel, modo de práctica con cronómetro y palabras por minuto, favoritas y frases propias. |
| 🧭 **Ruta de acompañamiento afirmativo** | 12 sesiones y 3 refuerzos con qué hacer y qué registrar en cada sesión (voz femenina, masculina y neutra), carga de ejercicios en la bitácora y gráfico de evolución. |
| 📋 **Protocolo de evaluación** | CAPE-V, GRBAS, medidas acústicas en vivo (F0, formantes, CPP, LTAS, rango), tiempos máximos de fonación y razón s/z, VHI-10 y puntajes de TWVQ/GENDER-Q, con comparación entre evaluaciones e informe imprimible. |
| 📶 **Biofeedback Vocal en Tiempo Real** | Visualiza tu tono en vivo (como una "montaña rusa" de puntos que se desplaza) contra una banda objetivo, con 5 ejercicios guiados (vocal sostenida, lectura de frase, glide ascendente, glide descendente, habla espontánea), indicador aproximado de brillo/resonancia e historial de sesiones. Inspirada en la misma idea que [TruVox](https://ceas5.uc.edu/transvoice) (Universidad de Cincinnati / BITS Lab) — cita incluida dentro de la herramienta. |
| 📈 **Dashboard de Evolución Longitudinal** | Cruza automáticamente los datos de Evaluación Vocal, Esfuerzo Vocal y Anamnesis por paciente a lo largo del tiempo (leídos desde el localStorage de esas herramientas), con línea de tiempo, gráfico y exportación a CSV. |

Cada herramienta funciona **de forma completamente independiente** —podés
compartir el link de una sola, por ejemplo para que tu paciente practique en
casa— y también integrada en el portal principal.

### ✨ Por qué esta plataforma es distinta

- 🌍 **Trilingüe de verdad, no traducción automática**: español, portugués y
  inglés cuidadosamente revisados, con terminología clínica correcta en cada
  idioma. Pensada desde el día uno para fonoaudiólogos de toda Latinoamérica,
  Brasil, España y el mundo angloparlante — cambiás de idioma con un clic y toda
  la interfaz, incluidos los mensajes dinámicos, responde al instante.
- 🎧 **Audio directo de Meet, Zoom o Teams**: un botón 🎧 en las herramientas que analizan voz permite tomar el audio de la videollamada (pestaña del navegador o audio del sistema) en lugar del micrófono, para analizar en vivo la voz del paciente sin eco ni ruido de sala. Todo se procesa en el navegador.
- ♿ **Accesibilidad real**: lector de pantalla por voz integrado — cualquier
  persona puede activar un modo en el que, con solo pasar el mouse o moverse con
  Tab por la pantalla, escucha en voz alta cada botón, campo y texto. Pensado
  para pacientes y colegas con baja visión o dificultades de lectura.
- 🎨 **5 temas de color pastel** para que la interfaz se sienta cálida y propia
  del consultorio, no clínica y fría.
- 📴 **Funciona sin internet**: Ejercicios Vocales es una PWA instalable que
  guarda todo localmente (IndexedDB) y sigue funcionando sin conexión una vez
  cargada.
- 🔒 **Privacidad primero**: no hay backend, no hay base de datos en la nube, no
  hay analytics de terceros rastreando a tus pacientes. Todo vive en el
  navegador de quien lo usa.
- 💸 **100% gratis, hoy y siempre**: sin planes pagos, sin límites de uso, sin
  letra chica. Es software libre, para que la tecnología no sea una barrera
  para ejercer la fonoaudiología con las mejores herramientas.

### 🚀 Publicalo en 5 minutos con GitHub Pages

1. Creá un repositorio nuevo en GitHub y subí **todo el contenido de esta
   carpeta** (los archivos y subcarpetas de adentro, no la carpeta contenedora).
2. Andá a **Settings → Pages → Source**, elegí la rama `main` y la carpeta
   `/ (root)`.
3. Guardá. GitHub te va a dar una URL como
   `https://tu-usuario.github.io/tu-repo/` — ese es tu portal, ya público y
   listo para compartir con tus pacientes.
4. El archivo `.nojekyll` ya está incluido para que GitHub Pages sirva todos
   los archivos (incluidos los de `assets/`) sin que el procesador Jekyll los
   ignore o transforme.

No hace falta build, backend, base de datos ni configuración adicional: es
HTML, CSS y JavaScript estático, funciona en cualquier hosting estático
(GitHub Pages, Netlify, Vercel, un servidor propio) o incluso abriendo el
`index.html` directamente en el navegador.

### 🗂️ Estructura del repositorio

```
/
├── index.html                  ← portal principal (elige herramienta)
├── docs/                       ← historial técnico, convenciones y roadmap (no se despliega nada de aquí)
├── _qa-scripts/                ← pruebas Playwright de desarrollo
├── assets/                     ← motor compartido: idiomas, temas, accesibilidad
│   ├── i18n-engine.js
│   ├── theme-switcher.js
│   ├── a11y-reader.js
│   └── shared.css / shared.js
├── evaluacion-vocal/              ← Evaluación Clínica de Voz (IDV-Cl, GRBAS, TMF/s-z)
├── vocalizador/                    ← Ejercicios Vocales (entrenador vocal, PWA offline)
├── praat-web/                      ← Plataforma de Análisis Acústico de la Voz
├── bitacora-sesiones/               ← Bitácora de sesiones clínicas
├── sesion-diaria/                   ← Sesión diaria / acompañamiento vocal
├── esfuerzo-vocal/                   ← Medición del esfuerzo vocal
├── respiracion-cuadrada/              ← Respiración Cuadrada (temporizador de respiración)
├── higiene-vocal/                      ← Higiene Vocal (checklist diario)
├── anamnesis-vocal/                     ← Anamnesis Vocal (ficha de ingreso)
├── biblioteca-educativa/                 ← Biblioteca Educativa para pacientes
├── rango-tonal-afirmativo/                ← Rango tonal afirmativo (voz afirmativa de género)
├── lectura-afirmativa/                    ← Lectura afirmativa (lectura guiada con seguimiento por sílaba)
├── piano-en-vivo/                          ← Piano en vivo (index.html + sala.html)
├── resonancia-formantes/                   ← Resonancia en vivo (formantes F1–F3)
├── sesion-nube/                            ← Historial en la nube y /a/ de sesión (Supabase, cifrado)
├── seguimiento-testosterona/               ← Seguimiento con testosterona
├── transferencia-vida-real/                ← Transferencia a la vida real
├── laboratorio-entonacion/                 ← Laboratorio de entonación
├── registro-competencias/                  ← Registro de competencias
├── seguimiento-glotoplastia/               ← Seguimiento de glotoplastia
├── voz-binder/                             ← Voz cantada y binder
├── bienestar-derivacion/                   ← Bienestar y derivación
├── mi-voz-meta/                            ← Mi voz, mi meta
├── canto-tecnologico/                      ← Estudio de canto en vivo
├── banco-frases/                           ← Banco de frases y textos
├── ruta-afirmativa/                        ← Ruta de acompañamiento vocal afirmativo (12 sesiones)
├── protocolo-evaluacion/                   ← Protocolo de evaluación vocal
├── biofeedback-vocal/                      ← Biofeedback Vocal en Tiempo Real (inspirado en TruVox, ref. citada)
└── dashboard-longitudinal/                 ← Dashboard de evolución longitudinal
```

Cada carpeta funciona también de forma independiente si se abre directamente
(por ejemplo `tu-usuario.github.io/tu-repo/vocalizador/`).

### 🧑‍⚕️ Ideal para

- Fonoaudiólogos/as clínicos que trabajan con voz cantada y hablada.
- Consultorios que quieren dar a sus pacientes una herramienta de práctica
  entre sesiones, sin costo extra.
- Docentes y estudiantes de fonoaudiología que necesitan una plataforma
  didáctica de análisis acústico.
- Cualquier profesional que quiera una alternativa gratuita y sin fricciones a
  software de escritorio pago para análisis de voz.

### 🛠️ Arquitectura técnica / tech stack

- **100% estático**: HTML5, CSS3 y JavaScript vanilla (sin frameworks pesados,
  sin build step).
- **Sin colisión de datos entre apps**: cada herramienta usa `localStorage`
  con claves con prefijo propio (`chain_mode_v1`, `afimart_panel_state`,
  `rf_presets`, `va2` / `va2c` / `vat` en Lectura afirmativa, etc.) y Ejercicios Vocales usa su propia base IndexedDB
  (`vocalizer2026`). Todas viven bajo el mismo dominio de GitHub Pages pero
  no comparten claves entre sí.
- **Rutas 100% relativas**: el sitio funciona igual en local, en una
  subcarpeta de GitHub Pages o en un dominio propio.
- **Service Worker con scope acotado**: el de Ejercicios Vocales controla solo
  su propia carpeta y no interfiere con el resto del portal.
- **Dependencias externas mínimas**: Google Fonts y, solo para exportar
  PDF/ZIP en algunas herramientas, `jspdf` y `jszip` desde CDN (requieren
  conexión la primera vez que se usan esas funciones puntuales; el resto de
  cada app funciona sin conexión).

### 🤝 Contribuir

¿Sos fonoaudiólogo/a, desarrollador/a o ambas cosas y querés sumar una
herramienta, corregir algo o traducir a otro idioma? Los *pull requests* son
bienvenidos. Abrí un *issue* primero si querés proponer un cambio grande.

### 📜 Licencia / License / Licença

Este proyecto se publica bajo licencia **MIT**: podés usarlo, copiarlo,
modificarlo y distribuirlo libremente, incluso con fines comerciales, siempre
manteniendo el aviso de copyright y autoría original.

### 👩‍⚕️ Autoría

Todas las herramientas fueron creadas originalmente por **Matilde Pizarro
Toro**, Fonoaudióloga. Este repositorio organiza y presenta ese trabajo para
que llegue a más colegas y pacientes en todo el mundo.

<div align="right">

[⬆️ Volver arriba](#-consultorio-vocal)

</div>

---

## 🇧🇷 Português

### Seu consultório de fonoaudiologia vocal, em uma aba do navegador

Quantas vezes você montou uma rotina de exercícios vocais na mão, cronômetro
em uma janela e planilha em outra? Quantas vezes quis **medir** a extensão
vocal do seu paciente, o vibrato, o esforço fonatório ou a afinação, e acabou
fazendo cálculos no olho? **Consultorio Vocal** é uma plataforma clínica
completa — vinte e nove ferramentas profissionais em um único portal — pensada por
uma fonoaudióloga, para fonoaudiólogos, para que seu tempo de sessão seja
para o seu paciente, e não para brigar com planilhas.

É **gratuito**, é **de código aberto**, não precisa de instalação, não pede
cartão de crédito, não envia seus dados para nenhum servidor, e você publica
na internet em menos de cinco minutos com o GitHub Pages.

> 💗 *Não é um mockup nem uma demo. É a ferramenta que Matilde Pizarro Toro
> usa no próprio consultório, agora disponível para toda a comunidade
> fonoaudiológica de língua portuguesa, espanhola e inglesa.*

### 🧰 As 29 ferramentas

| Ferramenta | O que resolve no seu dia a dia clínico |
|---|---|
| 🩺 **Avaliação Clínica de Voz** | Bateria de avaliação vocal: IDV-Cl (adaptação chilena oficial do VHI), IDV-Cl-10, GRBAS, tempo máximo de fonação e relação s/z, com histórico por paciente e exportação em PDF. |
| 🎵 **Exercícios Vocais** | Treinador vocal com escalas, arpejos e glissandos guiados por sintetizador de áudio, detecção da extensão vocal cantando (classifica automaticamente entre baixo, barítono, tenor, contralto, mezzosoprano e soprano), gravação e avaliação de afinação nota por nota, análise de vibrato, afinador em tempo real e rotinas personalizadas. Funciona **sem conexão** como app instalável (PWA). |
| 📊 **Plataforma de Análise Acústica** | Seu Praat de bolso no navegador: envie ou grave áudio e obtenha F0, jitter, shimmer, HNR, espectrograma e mapa de vogais F1-F2 na hora, sem instalar software nem depender de um laboratório. |
| 📋 **Diário de Sessões** | Registro clínico de cada sessão — foco de trabalho, exercícios realizados, sensações do paciente, notas clínicas, nível e nota detectados — com exportação em PDF organizado e com timbre, pronto para o prontuário. |
| ☀️ **Sessão Diária** | Acompanhamento vocal afirmativo dia a dia, para pacientes que precisam de prática constante e guiada entre sessões presenciais. |
| 💪 **Medição do Esforço Vocal** | Quantifique o esforço fonatório percebido do seu paciente com a escala Borg CR-10 e sintomas associados, útil para acompanhamento de disfonias e fadiga vocal, com exportação em PDF. |
| 🌬️ **Respiração Quadrada** | Temporizador visual de respiração quadrada (4-4-4-4) para trabalhar o suporte respiratório antes ou durante a sessão. |
| 🧴 **Higiene Vocal** | Checklist diário de hábitos de higiene vocal: hidratação, refluxo, descanso vocal e fatores de risco, para o paciente preencher entre sessões. |
| 📝 **Anamnese Vocal** | Ficha estruturada de admissão: antecedentes, hábitos e fatores de risco vocal, com exportação em PDF pronta para o prontuário. |
| 📚 **Biblioteca Educativa** | Referência clínica ampliada em 23 temas com acordeão expansível e busca por texto completo, em linguagem acolhedora e sem jargão diagnóstico ("o que costuma ajudar" em vez de "tratamento"): da fisiologia da produção vocal, nódulos, pólipos, refluxo laringofaríngeo, DTM, edema de Reinke, paralisia/paresia de prega vocal e presbifonia, até voz e comunicação afirmativa de gênero, masculinização vocal comportamental, cirurgia de modificação vocal, parâmetros acústicos, técnicas de trato vocal semiocluído, lesões estruturais mínimas, higiene vocal profissional, videoestroboscopia, disfonia infantil, transtornos neurológicos da voz, lesões pré-malignas, fonomicrocirurgia laríngea, tratamento farmacológico, voz cantada e critérios de encaminhamento. Cada tema com aviso de que não substitui uma avaliação profissional. |
| 🏳️‍⚧️ **Faixa Tonal Afirmativa** | Treinamento de tom habitual e faixa-alvo para voz afirmativa de gênero, com glides guiados e acompanhamento de progresso. |
| 🗣️ **Leitura Afirmativa** | Leitura guiada em voz alta com nota de piano de referência e faixa própria: o cursor acompanha cada palavra e sílaba ao vivo e as marca dentro da faixa, mais graves ou mais agudas. Motor avançado opcional (SwiftF0 + Silero VAD) e Whisper local, ambos em Web Workers para não travar a tela. Exporta CSV e funciona sem conexão (PWA). |
| 🎹 **Piano ao vivo** | Piano virtual com acordes, escalas, metrônomo, gravação e exportação (MIDI/áudio/JSON). «Sala ao vivo»: os pacientes ouvem o que você toca em tempo real pelo celular com um link (WebRTC via PeerJS; sem voz nem dados clínicos). |
| 🌈 **Ressonância ao vivo** | Formantes F1–F3, tom, espectro LPC e espaço vocálico em tempo real, com metas individuais sobre a linha de base de cada paciente. Aceita áudio do Meet/Zoom (🎧). |
| ☁️ **Histórico na nuvem e /a/ da sessão** | /a/ no início e no fim de cada sessão (presencial ou Meet/Zoom) com análise tipo Praat; pacientes, histórico e áudios cifrados no navegador e guardados no seu próprio projeto Supabase. Guia: `docs/NUBE_SUPABASE.md`. |
| 📈 **Acompanhamento com testosterona** | Linha de base, registros mensais e marcos (3–24 meses): F0 em leitura e fala espontânea, faixa, sintomas e avisos para a profissional. |
| 🪜 **Transferência para a vida real** | Escada própria de situações, esforço e ansiedade sem nota de falha, roteiros de telefone. |
| 🎼 **Laboratório de entonação** | Contorno de F0, faixa e variação por tipo de frase, direção do final, exporta WAV; sem nota de gênero. |
| 🎓 **Registro de competências** | Autoavaliação por áreas, formação, supervisão e contagem de casos (sem dados de pacientes). |
| 🩺 **Acompanhamento de glotoplastia** | Antes de decidir, pré-operatório, 1 semana, 1 mês, 6 meses e controle tardio. |
| 🎶 **Voz cantada e binder** | Registro de dor, respiração, resistência e faixa com ou sem binder, com exercícios suaves. |
| 🤝 **Bem-estar e encaminhamento** | Protocolo escrito e registro de encaminhamentos com consentimento; não calcula risco. |
| 🧭 **Minha voz, minha meta** | A pessoa define sua meta com suas palavras, compara a voz atual com a ideal em duas escalas separadas e registra situações, avanço e prazos. |
| 🎤 **Estúdio de canto ao vivo** | Laboratório para cantores com retorno visual em tempo real (afinação com padrões, vibrato, messa di voce, brilho e passagem) e 5 programas de sessão; funciona com microfone ou com o áudio do Meet/Zoom. |
| 📝 **Banco de frases e textos** | Frases e textos por contexto e nível, modo de prática com cronômetro e palavras por minuto, favoritas e frases próprias. |
| 🧭 **Rota de acompanhamento afirmativo** | 12 sessões e 3 reforços com o que fazer e registrar em cada sessão (voz feminina, masculina e neutra), carga de exercícios no diário e gráfico de evolução. |
| 📋 **Protocolo de avaliação** | CAPE-V, GRBAS, medidas acústicas ao vivo, tempos máximos de fonação, razão s/z, VHI-10 e pontuações de TWVQ/GENDER-Q, com comparação entre avaliações e relatório imprimível. |
| 📶 **Biofeedback Vocal em Tempo Real** | Visualize seu tom ao vivo (como uma "montanha-russa" de pontos deslizando) em relação a uma faixa-alvo, com 5 exercícios guiados (vogal sustentada, leitura de frase, glide ascendente, glide descendente, fala espontânea), indicador aproximado de brilho/ressonância e histórico de sessões. Inspirada na mesma ideia do [TruVox](https://ceas5.uc.edu/transvoice) (Universidade de Cincinnati / BITS Lab) — citação incluída dentro da ferramenta. |
| 📈 **Painel de Evolução Longitudinal** | Cruza automaticamente os dados de Avaliação Vocal, Esforço Vocal e Anamnese por paciente ao longo do tempo (lidos do localStorage dessas ferramentas), com linha do tempo, gráfico e exportação em CSV. |

Cada ferramenta funciona **de forma totalmente independiente** — você pode
compartilhar o link de apenas uma, por exemplo para o paciente praticar em
casa — e também integrada no portal principal.

### ✨ Por que esta plataforma é diferente

- 🌍 **Trilíngue de verdade, não tradução automática**: espanhol, português e
  inglês cuidadosamente revisados, com terminologia clínica correta em cada
  idioma. Pensada desde o início para fonoaudiólogos de toda a América Latina,
  Brasil, Espanha e do mundo anglófono — você troca de idioma com um clique e
  toda a interface, incluindo as mensagens dinâmicas, responde na hora.
- ♿ **Acessibilidade real**: leitor de tela por voz integrado — qualquer
  pessoa pode ativar um modo em que, apenas passando o mouse ou navegando com
  Tab pela tela, ouve em voz alta cada botão, campo e texto. Pensado para
  pacientes e colegas com baixa visão ou dificuldades de leitura.
- 🎨 **5 temas de cor pastel** para que a interface seja acolhedora e com
  identidade própria do consultório, não clínica e fria.
- 📴 **Funciona sem internet**: Exercícios Vocais é um PWA instalável que
  guarda tudo localmente (IndexedDB) e continua funcionando sem conexão depois
  de carregado.
- 🔒 **Privacidade em primeiro lugar**: não há backend, não há banco de dados
  na nuvem, não há analytics de terceiros rastreando seus pacientes. Tudo vive
  no navegador de quem usa.
- 💸 **100% gratuito, hoje e sempre**: sem planos pagos, sem limites de uso,
  sem letras miúdas. É software livre, para que a tecnologia não seja uma
  barreira para exercer a fonoaudiologia com as melhores ferramentas.

### 🚀 Publique em 5 minutos com GitHub Pages

1. Crie um repositório novo no GitHub e envie **todo o conteúdo desta pasta**
   (os arquivos e subpastas de dentro, não a pasta que os contém).
2. Vá em **Settings → Pages → Source**, escolha a branch `main` e a pasta
   `/ (root)`.
3. Salve. O GitHub vai gerar uma URL como
   `https://seu-usuario.github.io/seu-repo/` — esse é o seu portal, já público
   e pronto para compartilhar com seus pacientes.
4. O arquivo `.nojekyll` já está incluído para que o GitHub Pages sirva todos
   os arquivos (inclusive os de `assets/`) sem que o processador Jekyll os
   ignore ou transforme.

Não precisa de build, backend, banco de dados nem configuração adicional: é
HTML, CSS e JavaScript estático, funciona em qualquer hospedagem estática
(GitHub Pages, Netlify, Vercel, servidor próprio) ou até abrindo o
`index.html` diretamente no navegador.

### 🗂️ Estrutura do repositório

```
/
├── index.html                  ← portal principal (escolha da ferramenta)
├── assets/                     ← motor compartilhado: idiomas, temas, acessibilidade
│   ├── i18n-engine.js
│   ├── theme-switcher.js
│   ├── a11y-reader.js
│   └── shared.css / shared.js
├── evaluacion-vocal/              ← Avaliação Clínica de Voz (IDV-Cl, GRBAS, TMF/s-z)
├── vocalizador/                    ← Exercícios Vocais (treinador vocal, PWA offline)
├── praat-web/                      ← Plataforma de Análise Acústica da Voz
├── bitacora-sesiones/               ← Diário de sessões clínicas
├── sesion-diaria/                    ← Sessão diária / acompanhamento vocal
├── esfuerzo-vocal/                    ← Medição do esforço vocal
├── respiracion-cuadrada/               ← Respiração Quadrada (temporizador de respiração)
├── higiene-vocal/                       ← Higiene Vocal (checklist diário)
├── anamnesis-vocal/                      ← Anamnese Vocal (ficha de admissão)
├── biblioteca-educativa/                  ← Biblioteca Educativa para pacientes
├── rango-tonal-afirmativo/                 ← Faixa tonal afirmativa (voz afirmativa de gênero)
├── lectura-afirmativa/                     ← Leitura afirmativa (leitura guiada com acompanhamento por sílaba)
├── piano-en-vivo/                          ← Piano en vivo (index.html + sala.html)
├── resonancia-formantes/                   ← Resonancia en vivo (formantes F1–F3)
├── sesion-nube/                            ← Historial en la nube y /a/ de sesión (Supabase, cifrado)
├── seguimiento-testosterona/               ← Seguimiento con testosterona
├── transferencia-vida-real/                ← Transferencia a la vida real
├── laboratorio-entonacion/                 ← Laboratorio de entonación
├── registro-competencias/                  ← Registro de competencias
├── seguimiento-glotoplastia/               ← Seguimiento de glotoplastia
├── voz-binder/                             ← Voz cantada y binder
├── bienestar-derivacion/                   ← Bienestar y derivación
├── mi-voz-meta/                            ← Mi voz, mi meta
├── canto-tecnologico/                      ← Estudio de canto en vivo
├── banco-frases/                           ← Banco de frases y textos
├── ruta-afirmativa/                        ← Ruta de acompañamiento vocal afirmativo (12 sesiones)
├── protocolo-evaluacion/                   ← Protocolo de evaluación vocal
├── biofeedback-vocal/                       ← Biofeedback Vocal em Tempo Real (inspirado no TruVox, ref. citada)
└── dashboard-longitudinal/                  ← Painel de evolução longitudinal
```

Cada pasta também funciona de forma independente se aberta diretamente
(por exemplo `seu-usuario.github.io/seu-repo/vocalizador/`).

### 🧑‍⚕️ Ideal para

- Fonoaudiólogos/as clínicos que trabalham com voz cantada e falada.
- Consultórios que querem oferecer aos pacientes uma ferramenta de prática
  entre sessões, sem custo extra.
- Professores e estudantes de fonoaudiologia que precisam de uma plataforma
  didática de análise acústica.
- Qualquer profissional que queira uma alternativa gratuita e sem atrito a
  softwares de desktop pagos para análise de voz.

### 🛠️ Arquitetura técnica

- **100% estático**: HTML5, CSS3 e JavaScript puro (sem frameworks pesados,
  sem etapa de build).
- **Sem colisão de dados entre apps**: cada ferramenta usa `localStorage` com
  chaves com prefixo próprio (`chain_mode_v1`, `afimart_panel_state`,
  `rf_presets`, etc.) e Exercícios Vocais usa seu próprio banco IndexedDB
  (`vocalizer2026`). Todas vivem sob o mesmo domínio do GitHub Pages, mas não
  compartilham chaves entre si.
- **Caminhos 100% relativos**: o site funciona igual localmente, em uma
  subpasta do GitHub Pages ou em domínio próprio.
- **Service Worker com escopo limitado**: o de Exercícios Vocais controla
  apenas sua própria pasta e não interfere no resto do portal.
- **Dependências externas mínimas**: Google Fonts e, apenas para exportar
  PDF/ZIP em algumas ferramentas, `jspdf` e `jszip` via CDN (exigem conexão na
  primeira vez que essas funções pontuais são usadas; o resto de cada app
  funciona sem conexão).

### 🤝 Contribuir

É fonoaudiólogo/a, desenvolvedor/a ou as duas coisas e quer adicionar uma
ferramenta, corrigir algo ou traduzir para outro idioma? *Pull requests* são
bem-vindos. Abra uma *issue* primeiro se quiser propor uma mudança grande.

### 👩‍⚕️ Autoria

Todas as ferramentas foram criadas originalmente por **Matilde Pizarro
Toro**, Fonoaudióloga. Este repositório organiza e apresenta esse trabalho
para que chegue a mais colegas e pacientes no mundo todo.

<div align="right">

[⬆️ Voltar ao topo](#-consultorio-vocal)

</div>

---

## 🇬🇧 English

### Your voice-therapy practice, in one browser tab

How many times have you built a vocal-exercise routine by hand, a stopwatch in
one window and a spreadsheet in another? How many times did you want to
**measure** a patient's vocal range, their vibrato, their phonatory effort or
their pitch accuracy, and ended up eyeballing it? **Consultorio Vocal** is a
complete clinical platform — twenty-nine professional tools under one portal —
designed by a speech-language pathologist, for speech-language pathologists,
so your session time goes to your patient instead of fighting spreadsheets.

It's **free**, it's **open source**, it needs no installation, asks for no
credit card, sends none of your data to any server, and you can publish it on
the web in under five minutes with GitHub Pages.

> 💗 *This isn't a mockup or a demo. It's the actual tool Matilde Pizarro Toro
> uses in her own practice, now available to the whole
> speech-language-pathology community — Spanish-, Portuguese- and
> English-speaking alike.*

### 🧰 The 29 tools

| Tool | What it solves in your clinical day-to-day |
|---|---|
| 🩺 **Clinical Voice Assessment** | Voice assessment battery: IDV-Cl (official Chilean adaptation of the VHI), IDV-Cl-10, GRBAS, maximum phonation time and s/z ratio, with per-patient history and PDF export. |
| 🎵 **Vocal Exercises** | A vocal trainer with scales, arpeggios and glissandos guided by a built-in audio synthesizer, sung vocal-range detection (automatically classifies bass, baritone, tenor, alto, mezzo-soprano and soprano), note-by-note pitch-accuracy recording and evaluation, vibrato analysis, a real-time tuner, and custom routines. Works **fully offline** as an installable PWA. |
| 📊 **Acoustic Analysis Platform** | A pocket Praat in your browser: upload or record audio and get F0, jitter, shimmer, HNR, a spectrogram and an F1-F2 vowel map instantly — no software install, no lab dependency. |
| 📋 **Session Log** | A clinical record for every session — focus of work, exercises performed, patient sensations, clinical notes, detected level and pitch — exportable as a clean, letterhead-branded PDF, ready for the patient's chart. |
| ☀️ **Daily Session** | Day-to-day affirming vocal coaching for patients who need consistent, guided practice between in-person sessions. |
| 💪 **Vocal Effort Measurement** | Quantify your patient's perceived phonatory effort with the Borg CR-10 scale and associated symptoms — useful for tracking dysphonia and vocal fatigue over time, with PDF export. |
| 🌬️ **Square Breathing** | A visual square-breathing (4-4-4-4) timer to work on breath support before or during a session. |
| 🧴 **Vocal Hygiene** | A daily checklist of vocal hygiene habits — hydration, reflux, vocal rest and risk factors — for patients to fill out between sessions. |
| 📝 **Vocal Case History** | A structured intake form: history, habits and vocal risk factors, with PDF export ready for the patient's chart. |
| 📚 **Patient Education Library** | Expanded clinical reference with 23 topics in an expandable accordion with full-text search, written in a warm tone without diagnostic language ("what usually helps" instead of "treatment"): from the physiology of voice production, vocal fold nodules, polyps, laryngopharyngeal reflux, MTD, Reinke's edema, vocal fold paralysis/paresis and presbyphonia, to gender-affirming voice and communication, behavioral voice masculinization, voice modification surgery, acoustic parameters, semi-occluded vocal tract techniques, minimal structural lesions, professional vocal hygiene, videostroboscopy, pediatric dysphonia, neurological voice disorders, premalignant lesions, laryngeal phonomicrosurgery, pharmacological treatment, the singing voice, and referral criteria. Each topic includes a disclaimer that it doesn't replace a professional evaluation. |
| 🏳️‍⚧️ **Affirming Pitch Range** | Habitual pitch and target-range training for gender-affirming voice, with guided glides and progress tracking. |
| 🗣️ **Affirming Reading** | Guided read-aloud practice with a piano reference note and your own range: the cursor follows each word and syllable live and marks them inside, lower or higher than your range. Optional advanced engine (SwiftF0 + Silero VAD) and local Whisper, both in Web Workers so the screen never freezes. CSV export and offline (PWA). |
| 🎹 **Live Piano** | Virtual piano with chords, scales, metronome, recording and export (MIDI/audio/JSON). "Live room": patients hear what you play in real time on their phone via a link (WebRTC through PeerJS; no voice or clinical data is sent). |
| 🌈 **Live Resonance** | Formants F1–F3, pitch, LPC spectrum and vowel space in real time, with individual goals over each patient’s baseline. Accepts Meet/Zoom audio (🎧). |
| ☁️ **Cloud history and session /a/** | /a/ at the start and end of each session (in person or Meet/Zoom) with Praat-style analysis; patients, history and audio encrypted in the browser and stored in your own Supabase project. Guide: `docs/NUBE_SUPABASE.md`. |
| 📈 **Testosterone follow-up** | Baseline, monthly entries and milestones (3–24 months): F0 in reading and spontaneous speech measured with the mic, range, symptoms and clinician prompts. |
| 🪜 **Real-life transfer** | Own ladder of situations, effort and anxiety with no failure score, phone scripts. |
| 🎼 **Intonation lab** | F0 contour, range and variation by phrase type, ending direction, WAV export; no gender score. |
| 🎓 **Competence log** | Self-assessment by area, training, supervision and case counts (no patient data). |
| 🩺 **Glottoplasty follow-up** | Before deciding, pre-op, 1 week, 1 month, 6 months and a late check. |
| 🎶 **Singing voice and binder** | Log of pain, breathing, endurance and range with or without a binder, with gentle exercises. |
| 🤝 **Wellbeing and referral** | Written clinic protocol and referral log with consent; does not calculate risk. |
| 🧭 **My voice, my goal** | The person defines their goal in their own words, compares current and ideal voice on two separate scales and tracks situations, progress and timelines. |
| 🎤 **Live singing studio** | A lab for singers with real-time visual feedback (pitch patterns, vibrato, messa di voce, ring and passaggio) and 5 session programs; works with the microphone or Meet/Zoom audio. |
| 📝 **Phrase and text bank** | Phrases and texts by context and level, practice mode with timer and words per minute, favorites and custom phrases. |
| 🧭 **Affirming voice pathway** | 12 sessions plus 3 boosters with what to do and record each session (feminine, masculine, neutral), loading exercises into the session log and a progress chart. |
| 📋 **Evaluation Protocol** | CAPE-V, GRBAS, live acoustic measures, maximum phonation times, s/z ratio, VHI-10 and TWVQ/GENDER-Q scores, with comparison between evaluations and a printable report. |
| 📶 **Real-Time Vocal Biofeedback** | Watch your pitch live (a "rollercoaster" of scrolling dots) against a target band, with 5 guided exercises (sustained vowel, phrase reading, rising glide, falling glide, spontaneous speech), an approximate brightness/resonance indicator, and a session history. Inspired by the same idea as [TruVox](https://ceas5.uc.edu/transvoice) (University of Cincinnati / BITS Lab) — citation included inside the tool. |
| 📈 **Longitudinal Progress Dashboard** | Automatically cross-references Voice Assessment, Vocal Effort and Case History data per patient over time (read from those tools' localStorage), with a combined timeline, chart and CSV export. |

Every tool works **fully standalone** — you can share the link to just one,
for example so a patient can practice at home — and also fully integrated
into the main portal.

### ✨ Why this platform is different

- 🌍 **Genuinely trilingual, not machine-translated**: Spanish, Portuguese and
  English, carefully reviewed with correct clinical terminology in each
  language. Built from day one for speech-language pathologists across Latin
  America, Brazil, Spain and the English-speaking world — switch languages
  with one click and the entire interface, including dynamic messages,
  updates instantly.
- ♿ **Real accessibility**: a built-in voice screen-reader mode — anyone can
  turn on a mode where simply hovering the mouse or tabbing through the page
  reads every button, field and piece of text out loud. Built for patients
  and colleagues with low vision or reading difficulties.
- 🎨 **5 pastel color themes** so the interface feels warm and like *your*
  practice, not cold and clinical.
- 📴 **Works offline**: Vocal Exercises is an installable PWA that stores
  everything locally (IndexedDB) and keeps working without a connection once
  it's loaded.
- 🔒 **Privacy first**: no backend, no cloud database, no third-party
  analytics tracking your patients. Everything lives in the browser of
  whoever is using it.
- 💸 **100% free, today and always**: no paid tiers, no usage limits, no fine
  print. It's free software, so technology is never a barrier to practicing
  speech-language pathology with the best tools available.

### 🚀 Publish it in 5 minutes with GitHub Pages

1. Create a new GitHub repository and upload **the entire contents of this
   folder** (the files and subfolders inside it, not the containing folder
   itself).
2. Go to **Settings → Pages → Source**, choose the `main` branch and the
   `/ (root)` folder.
3. Save. GitHub will give you a URL like
   `https://your-username.github.io/your-repo/` — that's your portal, live
   and ready to share with your patients.
4. The `.nojekyll` file is already included so GitHub Pages serves every file
   (including the ones in `assets/`) without the Jekyll processor ignoring or
   transforming them.

No build step, backend, database or extra configuration required: it's
static HTML, CSS and JavaScript, so it works on any static host (GitHub
Pages, Netlify, Vercel, your own server) or even by opening `index.html`
directly in a browser.

### 🗂️ Repository structure

```
/
├── index.html                  ← main portal (pick a tool)
├── assets/                     ← shared engine: languages, themes, accessibility
│   ├── i18n-engine.js
│   ├── theme-switcher.js
│   ├── a11y-reader.js
│   └── shared.css / shared.js
├── evaluacion-vocal/              ← Clinical Voice Assessment (IDV-Cl, GRBAS, MPT/s-z)
├── vocalizador/                    ← Vocal Exercises (vocal trainer, offline PWA)
├── praat-web/                      ← Acoustic Voice Analysis Platform
├── bitacora-sesiones/               ← Clinical session log
├── sesion-diaria/                    ← Daily session / vocal coaching
├── esfuerzo-vocal/                    ← Vocal effort measurement
├── respiracion-cuadrada/               ← Square Breathing (breathing timer)
├── higiene-vocal/                       ← Vocal Hygiene (daily checklist)
├── anamnesis-vocal/                      ← Vocal Case History (intake form)
├── biblioteca-educativa/                  ← Patient Education Library
├── rango-tonal-afirmativo/                 ← Affirming Pitch Range training
├── lectura-afirmativa/                     ← Affirming Reading (guided reading, syllable tracking)
├── piano-en-vivo/                          ← Piano en vivo (index.html + sala.html)
├── resonancia-formantes/                   ← Resonancia en vivo (formantes F1–F3)
├── sesion-nube/                            ← Historial en la nube y /a/ de sesión (Supabase, cifrado)
├── seguimiento-testosterona/               ← Seguimiento con testosterona
├── transferencia-vida-real/                ← Transferencia a la vida real
├── laboratorio-entonacion/                 ← Laboratorio de entonación
├── registro-competencias/                  ← Registro de competencias
├── seguimiento-glotoplastia/               ← Seguimiento de glotoplastia
├── voz-binder/                             ← Voz cantada y binder
├── bienestar-derivacion/                   ← Bienestar y derivación
├── mi-voz-meta/                            ← Mi voz, mi meta
├── canto-tecnologico/                      ← Estudio de canto en vivo
├── banco-frases/                           ← Banco de frases y textos
├── ruta-afirmativa/                        ← Ruta de acompañamiento vocal afirmativo (12 sesiones)
├── protocolo-evaluacion/                   ← Protocolo de evaluación vocal
├── biofeedback-vocal/                       ← Real-Time Vocal Biofeedback (inspired by TruVox, ref. cited)
└── dashboard-longitudinal/                  ← Longitudinal progress dashboard
```

Each folder also works independently if opened directly (e.g.
`your-username.github.io/your-repo/vocalizador/`).

### 🧑‍⚕️ Ideal for

- Clinical speech-language pathologists working with sung and spoken voice.
- Practices that want to give patients a home-practice tool at no extra cost.
- Speech-language-pathology teachers and students who need a hands-on
  acoustic-analysis platform.
- Any professional wanting a free, frictionless alternative to paid desktop
  voice-analysis software.

### 🛠️ Tech stack

- **100% static**: HTML5, CSS3 and vanilla JavaScript (no heavy frameworks,
  no build step).
- **No cross-app data collisions**: each tool uses `localStorage` with its
  own key prefix (`chain_mode_v1`, `afimart_panel_state`, `rf_presets`, etc.),
  and Vocal Exercises uses its own IndexedDB database (`vocalizer2026`). They
  all live under the same GitHub Pages domain but never share keys with each
  other.
- **Fully relative paths**: the site works the same locally, in a GitHub
  Pages subfolder, or on a custom domain.
- **Scoped service worker**: Vocal Exercises' service worker only controls
  its own folder and doesn't interfere with the rest of the portal.
- **Minimal external dependencies**: Google Fonts, and, only for PDF/ZIP
  export in some tools, `jspdf` and `jszip` from a CDN (these require an
  internet connection the first time those specific features are used; the
  rest of every app works offline).

### 🤝 Contributing

Are you a speech-language pathologist, a developer, or both, and want to add
a tool, fix something, or translate into another language? Pull requests are
welcome. Please open an issue first for larger changes.

### 👩‍⚕️ Credits

Every tool was originally created by **Matilde Pizarro Toro**,
Speech-Language Pathologist. This repository organizes and presents that
work so it can reach more colleagues and patients worldwide.

<div align="right">

[⬆️ Back to top](#-consultorio-vocal)

</div>

---

<div align="center">

Hecho con 💗 para la fonoaudiología del mundo entero.
Feito com 💗 para a fonoaudiologia do mundo inteiro.
Made with 💗 for speech-language pathology worldwide.

</div>
