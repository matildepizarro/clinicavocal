/* data.js — contenido clínico de la Ruta de acompañamiento vocal afirmativo (español).
   Propuesta de trabajo basada en la evidencia disponible a diciembre de 2026; no es una guía oficial ni reemplaza el juicio clínico.
   Los textos de esta ruta están en español; la interfaz sí está en ES/PT/EN. */
window.CV_RUTA = (function () {
  'use strict';

  /* Ejercicios del catálogo de la Bitácora (nombre completo, segundos) */
  var CAT = {
    rd: ['Respiración costo-diafragmática con movimiento — 4 minutos', 240],
    cl: ['Estiramiento cervical lateral — 30 segundos', 30], cf: ['Flexión cervical — 30 segundos', 30],
    cr: ['Rotación cervical — 30 segundos', 30], hm: ['Movilidad de hombros — 30 segundos', 30],
    bs: ['/b/ prolongada sostenida — 5 repeticiones', 30],
    ms: ['/m/ en sirena — 5 repeticiones', 30], mga: ['/m/ en glissando ascendente — 5 repeticiones', 30], mgd: ['/m/ en glissando descendente — 5 repeticiones', 30],
    mn: ['Resonancia nasal sostenida (/mmm/) — 5 repeticiones', 30], ng: ['Sirena en /ng/ — 5 repeticiones', 30],
    ova: ['Resonancia oral con /va-va-va/ — 5 repeticiones', 30], oza: ['Resonancia oral con /za-za-za/ — 5 repeticiones', 30],
    omi: ['Resonancia oral con /mi-me-ma-mo-mu/ — 5 repeticiones', 30], oni: ['Resonancia oral con /ni-na-ni-na/ — 5 repeticiones', 30], olu: ['Resonancia oral con /lu-li-lu-li/ — 5 repeticiones', 30],
    tb: ['TVSO: solo burbujas — 2 minutos', 120], tus: ['TVSO con /u/ sostenida — 2 minutos', 120], tga: ['TVSO con /u/ en glissando ascendente — 2 minutos', 120],
    tsi: ['TVSO con /u/ en sirena — 2 minutos', 120], tme: ['TVSO con /u/ en melodía "Cumpleaños Feliz" — 5 repeticiones', 60],
    tcc: ['TVSO con /u/ en canción completa — 1 canción', 180],
    bE: ['Enfriamiento vocal con bostezo (/E/) — 5 repeticiones', 30], bO: ['Enfriamiento vocal con bostezo (/O/) — 5 repeticiones', 30], bA: ['Enfriamiento vocal con bostezo (/A/) — 5 repeticiones', 30]
  };

  /* Campos que se registran (id → definición) */
  var F = {
    attend:{l:'Asistencia',t:'sel',o:['Asistió','Reprogramada','No asistió']},
    mode:{l:'Modalidad',t:'sel',o:['Presencial','Online – Meet','Online – Zoom','Online – otra']},
    metas:{l:'Metas acordadas (3, en contexto real)',t:'txt'},
    pron:{l:'Nombre y pronombres que desea que se usen',t:'str'},
    f0Ini:{l:'F0 lectura — inicio de sesión',u:'Hz',t:'num',min:50,max:500},
    f0Fin:{l:'F0 lectura — fin de sesión',u:'Hz',t:'num',min:50,max:500},
    f0Esp:{l:'F0 habla espontánea',u:'Hz',t:'num',min:50,max:500},
    resIni:{l:'Precisión de resonancia — inicio (de 10 frases)',u:'%',t:'num',min:0,max:100},
    resFin:{l:'Precisión de resonancia — fin (de 10 frases)',u:'%',t:'num',min:0,max:100},
    f2a:{l:'F2 de /a/ (Resonancia en vivo)',u:'Hz',t:'num',min:500,max:3500},
    f3a:{l:'F3 de /a/ (Resonancia en vivo)',u:'Hz',t:'num',min:1500,max:4500},
    rango:{l:'Extensión del rango fonatorio',u:'st',t:'num',min:0,max:48},
    capeSev:{l:'CAPE-V severidad global',u:'0–100',t:'num',min:0,max:100},
    vhi:{l:'VHI-10 (total)',u:'0–40',t:'num',min:0,max:40},
    tvqInst:{l:'Instrumento del puntaje (anótalo siempre)',t:'sel',o:['TWVQ (30–120)','TVQ transmasculino (no validado)','Otro']},
    tvq:{l:'Puntaje total del cuestionario de voz',u:'TWVQ 30–120',t:'num',min:0,max:200},
    oyentes:{l:'Percepción de oyentes (promedio, opcional)',u:'0–100',t:'num',min:0,max:100},
    cong:{l:'Mi voz suena como yo quiero',u:'0–10',t:'num',min:0,max:10},
    dist:{l:'Malestar que me causa mi voz',u:'0–10',t:'num',min:0,max:10},
    fatiga:{l:'Fatiga vocal al terminar',u:'0–10',t:'num',min:0,max:10},
    ansiedad:{l:'Ansiedad en la situación más temida',u:'0–10',t:'num',min:0,max:10},
    homeD:{l:'Práctica en casa: días de la semana',u:'0–7',t:'num',min:0,max:7},
    homeM:{l:'Práctica en casa: minutos por día',u:'min',t:'num',min:0,max:120},
    uso:{l:'Tareas de uso real realizadas',u:'n',t:'num',min:0,max:50},
    notas:{l:'Notas y plan para la próxima sesión',t:'txt'}
  };
  var COMMON = ['attend', 'mode', 'cong', 'dist', 'fatiga', 'homeD', 'homeM', 'notas'];

  function ex() { return Array.prototype.slice.call(arguments); }
  function cu(name, secs, detail) { return { name: name, secs: secs, detail: detail || '' }; }

  var SESSIONS = [
    { n: 1, phase: 'A', title: 'Acogida, metas y línea base', goals: [
        'Construir alianza y entender las metas en las palabras de la persona.',
        'Obtener una línea base completa (perceptual, acústica, cuestionarios).',
        'Acordar nombre y pronombres, explicar el proceso y la seguridad vocal.'],
      agenda: [
        { m: 10, t: 'Acogida: nombre y pronombres, qué espera, situaciones prioritarias (trabajo, teléfono, familia, lugares ruidosos) y qué NO quiere cambiar.' },
        { m: 10, t: 'Historia: hormonas (tipo y tiempo), cirugías, uso vocal, salud vocal, ORL previa. Revisa banderas rojas.' },
        { m: 20, t: 'Línea base: Protocolo de evaluación (CAPE-V/GRBAS, F0 en lectura y habla espontánea, rango, MPT, VHI-10, TWVQ o equivalente) y Resonancia en vivo (5 vocales).', tool: ['protocolo', 'resonancia'] },
        { m: 5, t: 'Primer contacto con la voz: exploración suave de rango.', items: [ex('ms'), ex('tb')] }],
      home: ['Graba 1 minuto de voz en una situación cotidiana, sin intentar cambiar nada.', 'Anota 3 momentos en que tu voz te molestó o te gustó, y dónde estabas.', 'Hidratación y descansos de voz en días de mucho uso.'],
      rec: ['pron', 'metas', 'f0Ini', 'f0Esp', 'rango', 'capeSev', 'vhi', 'tvqInst', 'tvq', 'f2a', 'f3a', 'oyentes'],
      adv: ['Línea base completa guardada.', 'Metas acordadas (máx. 3) y escritas en contexto real.', 'Sin banderas rojas pendientes o con derivación hecha.'],
      care: ['Ronquera de más de 2–4 semanas, dolor al hablar, pérdida brusca de voz o sangrado: derivar a ORL/foniatría antes de entrenar.', 'Malestar emocional intenso o ideas de hacerse daño: derivar de inmediato a salud mental y acompañar; la voz no es lo prioritario ese día.'],
      track: {
        fem: 'Conversa qué significa "sonar femenina" para la persona (tono, resonancia, entonación, lenguaje) y prioriza 1–2 dimensiones; evita un único valor de F0 como meta.',
        masc: 'Si recibe testosterona: tiempo de tratamiento, cambios percibidos, fatiga o ronquera. La testosterona baja la F0, pero no garantiza cambios en resonancia ni en el estilo de habla.',
        neutra: 'No asumas una dirección. Explora un "mapa de voz" (rango y resonancia) y qué combinaciones suenan "yo". Las metas pueden incluir flexibilidad entre configuraciones.' } },

    { n: 2, phase: 'A', title: 'Base saludable: postura, respiración y calentamiento SOVT', goals: [
        'Reducir tensión cervical y laríngea, y organizar la respiración.',
        'Instalar una rutina de calentamiento SOVT de 5–8 minutos.',
        'Aprender a medir fatiga vocal (0–10) y a parar a tiempo.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea y estado actual (ánimo, fatiga, descanso).' },
        { m: 10, t: 'Postura y respiración sin tensión.', items: [ex('rd'), ex('cl'), ex('cf'), ex('cr'), ex('hm')] },
        { m: 15, t: 'Calentamiento SOVT: tubo y sirenas suaves.', items: [ex('tb'), ex('tus'), ex('tsi'), ex('ms')] },
        { m: 10, t: 'Mapa de rango cómodo: grave, medio y agudo sin esfuerzo.', tool: ['rango'] },
        { m: 5, t: 'Plan de práctica en casa y cómo registrarla.' }],
      home: ['Calentamiento de 5–8 minutos, 2 veces al día (convención clínica; ajusta a la realidad de la persona).', 'Registrar días y minutos de práctica y la fatiga al terminar.'],
      rec: ['fatiga', 'rango', 'homeD', 'homeM', 'f0Ini', 'f0Fin'],
      adv: ['Hace la rutina sin elevar hombros ni apretar el cuello.', 'Usa la escala de fatiga 0–10.'],
      care: ['Dolor, ardor o ronquera nueva durante la práctica: parar y reevaluar la carga.'],
      track: {
        fem: 'Todavía no subas el tono a la fuerza: el objetivo de hoy es un instrumento relajado.',
        masc: 'No fuerces graves: busca sonido fácil y estable; la voz "apretada" fatiga y no suena más masculina.',
        neutra: 'Explora el rango sin etiquetas "masculino/femenino": solo grave, medio y agudo cómodos.' } },

    { n: 3, phase: 'B', title: 'Primera dimensión meta: tono y peso vocal', goals: [
        'Producir la zona de tono acordada de forma estable en palabras y frases cortas.',
        'Medir al inicio y al final de la sesión para ver qué se mantiene entre una sesión y otra.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medir F0 en lectura (inicio).' },
        { m: 5, t: 'Calentamiento SOVT.', items: [ex('tus'), ex('tsi')] },
        { m: 20, core: true },
        { m: 10, t: 'Transferencia: palabras y frases cortas en la zona acordada, con grabación y escucha.', items: [cu('Frases cortas en la zona de tono acordada', 300, 'Grabar, escuchar, repetir. 10 frases por ronda.')], tool: ['biofeedback'] },
        { m: 5, t: 'Medir F0 en lectura (fin) y acordar la práctica en casa.' }],
      core: {
        fem: { t: 'Tono: glissandos ascendentes y mantener la nota; evita llegar con presión o con voz de falsete tensa.', items: [ex('ms'), ex('mga'), ex('tga'), cu('Mantener la nota objetivo en /a/ con voz plena', 120, 'Sin presión, con inicio suave.')] },
        masc: { t: 'Peso y descenso suave: bostezo-suspiro, glissandos descendentes y cierre vocal sin presión.', items: [ex('ms'), ex('mgd'), ex('ng'), cu('Bostezo-suspiro con descenso suave', 120, 'No empujar hacia el grave; buscar facilidad.')] },
        neutra: { t: 'Mapa de combinaciones: 3 posiciones de tono × 2 de resonancia; elegir cuáles suenan "yo".', items: [ex('mga'), ex('mgd'), ex('oni'), cu('Mapa de voz: 3 tonos × 2 resonancias', 300, 'Grabar cada combinación; elegir 2–3 favoritas.')] } },
      home: ['Calentamiento + 5 minutos de la técnica de hoy, 2 veces al día.', 'Grabar 5 frases al día en la zona acordada y escoger la que mejor suena.', 'Una tarea de uso real fácil (por ejemplo, saludar o pedir algo en voz objetivo).'],
      rec: ['f0Ini', 'f0Fin', 'f0Esp', 'resIni', 'resFin', 'cong', 'uso'],
      adv: ['Sostiene la zona de tono en frases cortas con poca ayuda.', 'La fatiga al final es ≤ 3/10.'],
      care: ['Si hay fatiga ≥ 5/10 o ronquera al día siguiente, baja la dosis y revisa la técnica.'],
      track: {
        fem: 'Referencias orientativas de la literatura sobre percepción (no son metas universales): sobre ~155–165 Hz suele percibirse ambiguo y sobre ~180–200 Hz más femenino, pero resonancia y entonación modulan. Usa la meta individual.',
        masc: 'La meta es acompañar y proteger el cambio que trae la testosterona; evita bajar de la zona natural de la persona.',
        neutra: 'Registra cuáles combinaciones elige la persona; esas serán sus "configuraciones" a entrenar.' } },

    { n: 4, phase: 'B', title: 'Resonancia y punto de control de la cuarta sesión', goals: [
        'Modificar la resonancia según la meta con retroalimentación visual en vivo.',
        'Revisar si hay cambio medible (F0, resonancia, cuestionario) y ajustar el plan si no lo hay.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; F0 y precisión de resonancia (inicio).' },
        { m: 5, t: 'Calentamiento SOVT.', items: [ex('tus'), ex('tsi')] },
        { m: 20, core: true, tool: ['resonancia'] },
        { m: 10, t: 'Frases con la resonancia meta: contar cuántas de 10 salen bien (precisión %).', items: [cu('10 frases con foco de resonancia y conteo de aciertos', 300, 'Anotar el porcentaje de acierto.')] },
        { m: 5, t: 'Punto de control: repetir cuestionario (TWVQ/TVQ o el que se use) y decidir si se ajusta el plan.', tool: ['protocolo'] }],
      core: {
        fem: { t: 'Resonancia oral hacia adelante: avance de lengua, labios extendidos, vocales anteriores. Ver F2/F3 de las vocales en Resonancia en vivo.', items: [ex('omi'), ex('oni'), ex('olu'), ex('oza'), cu('Vocales /i/ /e/ con sonrisa suave y lengua adelantada', 180, 'Ver F2 en Resonancia en vivo.')] },
        masc: { t: 'Resonancia más larga: laringe baja cómoda y labios algo protruidos, sin comprimir la garganta.', items: [ex('ova'), ex('mn'), ex('ng'), cu('Vocales /o/ /u/ con labios protruidos suaves', 180, 'Ver bajada de F2/F3 sin apretar.')] },
        neutra: { t: 'Ajuste de resonancia a la meta individual (± % sobre la línea base), con la combinación elegida en la sesión 3.', items: [ex('omi'), ex('oni'), ex('ova'), cu('Alternar dos resonancias elegidas', 180, 'Cambiar de una a otra con fluidez.')] } },
      home: ['Calentamiento + 5 minutos de resonancia guiados con Resonancia en vivo.', 'Escoger 1 tarea de uso real (llamada corta, pedir algo en una tienda).'],
      rec: ['f0Ini', 'f0Fin', 'resIni', 'resFin', 'f2a', 'f3a', 'tvqInst', 'tvq', 'cong', 'dist', 'uso'],
      adv: ['Controla la resonancia en vocales y sílabas con retroalimentación.', 'Punto de control hecho.'],
      care: ['Punto de control: en una cohorte pequeña de mujeres trans, F0 y precisión de resonancia mejoraron ya hacia la sesión 3 y el cuestionario hacia la 4. Si en la sesión 4 no hay cambio en nada, revisa adherencia, meta realista, técnica, ánimo (disforia, ansiedad), salud laríngea y hormonas, y considera derivar (ORL, psicología). Esta regla es una pauta clínica propuesta, no un criterio validado.'],
      track: {
        fem: 'Cuida no sobrecorregir con voz "de dibujo animado" ni con soplosidad excesiva.',
        masc: 'Si aparece voz atrapada, ronquera persistente o dificultad para sostener el cambio con testosterona, deriva a ORL/foniatría.',
        neutra: 'Pregunta qué comunica cada resonancia; la meta es poder elegir, no "ir hacia un lado".' } },

    { n: 5, phase: 'B', title: 'Entonación y prosodia', goals: [
        'Controlar el rango y los contornos melódicos acordes a la meta.',
        'Evitar la entonación exagerada o monótona al hablar de forma natural.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; F0 y precisión (inicio).' },
        { m: 5, t: 'Calentamiento SOVT.', items: [ex('tus'), ex('tsi'), ex('ms')] },
        { m: 20, core: true, tool: ['biofeedback'] },
        { m: 10, t: 'Lectura de un texto corto aplicando la entonación elegida, con grabación.', items: [cu('Lectura de párrafo con la entonación elegida', 300, 'Grabar, escuchar y ajustar.')] },
        { m: 5, t: 'Medición (fin) y práctica en casa.' }],
      core: {
        fem: { t: 'Más variación melódica con contornos naturales (ascendentes en preguntas, énfasis). Evitar el patrón "cantado".', items: [cu('Frases con tres contornos: plano, ascendente y descendente', 300, 'Ver curva de tono en Biofeedback vocal.'), cu('Preguntas y afirmaciones con énfasis distinto', 300)] },
        masc: { t: 'Contornos más acotados, ritmo más firme y finales descendentes; mantener expresividad.', items: [cu('Frases con tres contornos: plano, ascendente y descendente', 300, 'Ver curva de tono en Biofeedback vocal.'), cu('Frases con finales descendentes y pausas', 300)] },
        neutra: { t: 'Elegir y practicar el rango de entonación que suena "yo" en distintas emociones.', items: [cu('Una misma frase con tres rangos de entonación', 300, 'Elegir cuál se siente más propia.'), cu('Dar una noticia, preguntar, dudar: tres emociones', 300)] } },
      home: ['Grabar 1 minuto de lectura al día y escucharlo.', 'Una tarea de uso real con entonación objetivo (mensaje de voz, llamada breve).'],
      rec: ['f0Ini', 'f0Fin', 'f0Esp', 'resIni', 'resFin', 'cong', 'uso'],
      adv: ['Aplica la entonación elegida en lectura sin que suene forzada.'],
      care: ['Si el esfuerzo sube (fatiga ≥ 5/10), reduce rango y recupera con SOVT.'],
      track: { fem: 'Los cambios de resonancia y entonación suelen pesar tanto como el tono: no centres todo en F0.', masc: 'No sacrifiques naturalidad por "sonar grave": la prosodia también comunica.', neutra: 'La flexibilidad (poder usar dos o tres estilos) es una meta válida.' } },

    { n: 6, phase: 'B', title: 'Integrar tono, resonancia y entonación; calidad vocal y carga', goals: [
        'Combinar las tres dimensiones en frases y lectura.',
        'Mantener la técnica sin esfuerzo ni soplosidad excesiva ni presión.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medición inicial.' },
        { m: 5, t: 'Calentamiento SOVT.', items: [ex('tus'), ex('tga'), ex('tsi')] },
        { m: 15, t: 'Integración: lectura de un párrafo con foco combinado.', items: [cu('Lectura con tono + resonancia + entonación', 420, 'Grabar y comparar con la línea base.')], tool: ['resonancia', 'biofeedback'] },
        { m: 10, t: 'Calidad vocal: continuo entre soplada, fácil y presionada; elegir la zona fácil.', items: [cu('Continuo de calidad vocal: soplada – fácil – presionada', 240)] },
        { m: 5, t: 'Mini evaluación (CAPE-V corto, CPP) y fatiga.', tool: ['protocolo'] },
        { m: 5, t: 'Práctica en casa.' }],
      home: ['Calentamiento + lectura de un párrafo grabada, 5 días de la semana.', 'Dos tareas de uso real distintas.'],
      rec: ['f0Ini', 'f0Fin', 'resIni', 'resFin', 'capeSev', 'fatiga', 'cong', 'uso', 'homeD', 'homeM'],
      adv: ['Integra las dimensiones en lectura con fatiga ≤ 3/10.'],
      care: ['Soplosidad o presión excesivas para sostener el cambio: volver a SOVT y bajar la exigencia.'],
      track: { fem: 'La voz demasiado soplada se fatiga y suena débil; busca claridad con cierre fácil.', masc: 'Evita presionar la laringe para "pesar": el peso viene de cierre fácil y resonancia.', neutra: 'Registra qué configuración es más cómoda para cada contexto.' } },

    { n: 7, phase: 'C', title: 'Habla conectada: del monólogo a la conversación guiada', goals: [
        'Mantener la técnica en habla más larga y menos controlada.',
        'Aumentar la dificultad de forma gradual: lectura → monólogo → conversación estructurada.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medición inicial.' },
        { m: 5, t: 'Calentamiento SOVT.', items: [ex('tus'), ex('tsi')] },
        { m: 10, t: 'Monólogo de 1–2 minutos sobre un tema fácil.', items: [cu('Monólogo guiado de 2 minutos', 120, 'Grabar y escuchar.')], tool: ['resonancia'] },
        { m: 15, t: 'Conversación estructurada: preguntas y respuestas con el/la terapeuta.', items: [cu('Conversación estructurada', 600, 'El terapeuta marca con una señal cuando se pierde la técnica.')] },
        { m: 5, t: 'Autoevaluación de la persona y medición final.' },
        { m: 5, t: 'Práctica en casa.' }],
      home: ['Una conversación real corta al día con la voz objetivo (con una persona de confianza).', 'Grabar y escuchar una de esas conversaciones.'],
      rec: ['f0Ini', 'f0Fin', 'f0Esp', 'resIni', 'resFin', 'cong', 'ansiedad', 'uso'],
      adv: ['Sostiene la técnica 2–3 minutos en conversación guiada.'],
      care: ['Si la persona sale muy agotada o ansiosa, baja la dificultad y refuerza la seguridad.'],
      track: { fem: 'Ojo con la fatiga en conversación larga: pausa y recupera con SOVT.', masc: 'Protege la voz del esfuerzo de "mantener lo grave" durante mucho tiempo.', neutra: 'Practica pasar de una configuración a otra a mitad de la conversación.' } },

    { n: 8, phase: 'C', title: 'Conversación espontánea, teléfono y videollamada; reevaluación intermedia', goals: [
        'Usar la voz objetivo en conversación espontánea, por teléfono y por videollamada.',
        'Hacer una reevaluación intermedia con las mismas medidas de la sesión 1.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea y estado.' },
        { m: 15, t: 'Reevaluación intermedia con el Protocolo de evaluación: F0 en lectura y habla espontánea, formantes de /a/, VHI-10 y cuestionario de la sesión 1.', tool: ['protocolo', 'resonancia'] },
        { m: 15, t: 'Práctica por videollamada: conversar por Meet o Zoom mientras se mira Resonancia en vivo con el botón 🎧 de audio de llamada.', tool: ['resonancia'], items: [cu('Conversación por videollamada', 600, 'Usar el audio de la llamada en Resonancia en vivo.')] },
        { m: 5, t: 'Simulación de llamada telefónica.', items: [cu('Llamada telefónica simulada', 300)] },
        { m: 5, t: 'Comparar con la sesión 1 y ajustar metas.' }],
      home: ['Una llamada o videollamada real a la semana con la voz objetivo.', 'Escuchar la grabación de la sesión 1 y la de hoy.'],
      rec: ['f0Ini', 'f0Fin', 'f0Esp', 'resIni', 'resFin', 'f2a', 'f3a', 'rango', 'capeSev', 'vhi', 'tvqInst', 'tvq', 'cong', 'dist', 'oyentes', 'uso'],
      adv: ['Reevaluación intermedia hecha y comparada con la línea base.', 'Metas ajustadas según los resultados.'],
      care: ['Por videollamada la compresión y la supresión de ruido pueden alterar el sonido: usa siempre el mismo método de medición.'],
      track: { fem: 'Compara F0, F2/F3 y cuestionario con la sesión 1; celebra el cambio concreto.', masc: 'Compara con la línea base y con el cambio por testosterona para no atribuirlo todo a la terapia.', neutra: 'Revisa si las configuraciones elegidas siguen sintiéndose propias.' } },

    { n: 9, phase: 'C', title: 'Contextos exigentes: ruido, emoción y proyección', goals: [
        'Mantener la voz objetivo en ruido, con emociones fuertes y al proyectar.',
        'Construir una jerarquía de situaciones y ensayarla de menos a más difícil.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medición inicial.' },
        { m: 10, t: 'Jerarquía de situaciones (0–10 de dificultad): elegir 5 y ordenarlas.', items: [cu('Jerarquía de situaciones', 600, 'Anotar las 5 situaciones y su dificultad.')] },
        { m: 15, t: 'Ensayo en sesión: ruido de fondo, hablar con emoción, proyectar la voz, reírse y toser sin perder la técnica.', items: [cu('Ensayo con ruido y emoción', 600), ex('tus'), ex('tsi')] },
        { m: 10, t: 'Plan de exposición gradual para la semana (una situación a la vez).' },
        { m: 5, t: 'Medición final y cierre.' }],
      home: ['Una situación de la jerarquía por semana, de la más fácil a la más difícil.', 'Después de cada una: anotar cómo salió y la ansiedad (0–10).'],
      rec: ['f0Ini', 'f0Fin', 'resIni', 'resFin', 'ansiedad', 'uso', 'cong', 'fatiga'],
      adv: ['Tiene una jerarquía escrita y una situación para la semana.'],
      care: ['Evita pedir que grite o fuerce la voz: proyectar es con apoyo y resonancia, no con esfuerzo.'],
      track: { fem: 'Ensaya también la voz con emoción (enojo, risa) sin perder la meta.', masc: 'Cuida la voz en el ruido: no subir la presión para ser oído.', neutra: 'Practica pasar entre configuraciones según el contexto y la emoción.' } },

    { n: 10, phase: 'C', title: 'Más allá de la voz: lenguaje, ritmo y presentación', goals: [
        'Explorar, solo si la persona lo desea, otros rasgos de comunicación (palabras, ritmo, gestos).',
        'Aclarar qué comunica cada rasgo y qué se quiere conservar como propio.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medición inicial.' },
        { m: 15, t: 'Análisis de grabaciones propias: qué comunica cada rasgo (voz, ritmo, palabras, expresión facial, gestos).', items: [cu('Análisis de grabaciones propias', 600)] },
        { m: 15, t: 'Juego de roles: presentarse, pedir algo, conversar en grupo.', items: [cu('Juego de roles: presentarse y pedir algo', 600)] },
        { m: 10, t: 'Decidir qué rasgos se quieren trabajar y cuáles conservar. Sin estereotipos: el objetivo es la comodidad de la persona.' }],
      home: ['Una conversación real con atención a un solo rasgo elegido.', 'Observar y anotar lo que se siente propio.'],
      rec: ['cong', 'dist', 'resFin', 'f0Fin', 'uso', 'ansiedad'],
      adv: ['La persona decide qué trabajar y qué conservar.'],
      care: ['No impongas estilos "masculinos" o "femeninos": la meta es la comunicación que la persona elige.'],
      track: { fem: 'Evita convertir la terapia en una lista de reglas de género: ofrece opciones.', masc: 'Igual que en femenino: opciones, no reglas.', neutra: 'Conversa sobre expresión flexible y sobre cómo manejar el ser mal clasificado/a.' } },

    { n: 11, phase: 'D', title: 'Autonomía y prevención de recaídas', goals: [
        'Que la persona se autoevalúe y se corrija sola con grabaciones y un plan de práctica.',
        'Prever qué pasa en estrés, resfríos o semanas de mucho uso.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea; medición inicial.' },
        { m: 15, t: 'Rutina personal de mantenimiento (10 minutos) y autoevaluación con grabaciones.', items: [ex('tus'), ex('tsi'), ex('ms')] },
        { m: 10, t: 'Plan para estrés, resfríos y semanas de mucho uso: qué se hace, cuándo se baja la exigencia.' },
        { m: 10, t: 'Señales de alarma de la voz y cuándo consultar (ronquera, dolor, fatiga).' },
        { m: 5, t: 'Preparar la reevaluación final.' }],
      home: ['Mantener la rutina de 10 minutos 4–5 días a la semana.', 'Una grabación semanal para comparar.'],
      rec: ['f0Ini', 'f0Fin', 'resIni', 'resFin', 'homeD', 'homeM', 'cong', 'uso'],
      adv: ['Tiene un plan escrito de mantenimiento y de señales de alarma.'],
      care: ['Recaídas leves son esperables en períodos de estrés: acordar cómo retomar.'],
      track: { fem: 'Tras la terapia se puede perder lo ganado sin práctica: acuerda refuerzos.', masc: 'Si sigue en testosterona, la voz puede seguir cambiando: reevaluar a los 3 y 6 meses.', neutra: 'Acuerda cómo cambiar de configuración sin perder comodidad.' } },

    { n: 12, phase: 'D', title: 'Reevaluación final y cierre compartido', goals: [
        'Repetir el protocolo completo y compararlo con la sesión 1.',
        'Decidir juntos el alta, la extensión o la derivación, y programar refuerzos.'],
      agenda: [
        { m: 5, t: 'Revisión de la tarea y estado.' },
        { m: 25, t: 'Protocolo completo de evaluación, igual que en la sesión 1 (CAPE-V/GRBAS, acústica, formantes, MPT, VHI-10 y cuestionario).', tool: ['protocolo', 'resonancia'] },
        { m: 10, t: 'Comparar con la sesión 1 e imprimir el informe.', tool: ['protocolo'] },
        { m: 5, t: 'Decisión compartida: alta, extender o derivar; programar refuerzos al mes, a los 3 y a los 6 meses.' }],
      home: ['Mantener la rutina de mantenimiento.', 'Llegar a los refuerzos con una grabación reciente.'],
      rec: ['f0Ini', 'f0Esp', 'resIni', 'f2a', 'f3a', 'rango', 'capeSev', 'vhi', 'tvqInst', 'tvq', 'cong', 'dist', 'oyentes', 'homeD', 'homeM'],
      adv: ['Metas cumplidas en al menos 2 contextos reales o plan de extensión acordado.', 'Informe comparativo entregado.', 'Refuerzos agendados.'],
      care: ['Si las metas no se cumplen: revisar si fueron realistas, la adherencia y otros factores (salud laríngea, hormonas, ánimo) antes de extender.'],
      track: { fem: 'Comparar F0, F2/F3, cuestionario y percepción de oyentes con la sesión 1.', masc: 'Comparar con la sesión 1 y con el tiempo de testosterona.', neutra: 'Evaluar si la persona puede elegir entre sus configuraciones.' } },

    { n: 'R1', phase: 'M', title: 'Refuerzo al mes', goals: ['Revisar lo mantenido y resolver dudas.'],
      agenda: [{ m: 10, t: 'Escuchar una grabación reciente y compararla con la del alta.' }, { m: 10, t: 'Medir F0 en lectura y revisar fatiga y práctica.', tool: ['resonancia', 'biofeedback'] }, { m: 10, t: 'Ajustar la rutina y metas; reforzar lo que se pierde primero.', items: [ex('tus'), ex('tsi')] }],
      home: ['Mantener la rutina.'], rec: ['f0Ini', 'resIni', 'cong', 'dist', 'fatiga', 'homeD', 'homeM', 'notas'], adv: ['Mantiene los logros principales.'], care: ['Si hay pérdida marcada, vuelve a una sesión de trabajo.'], track: { fem: '', masc: '', neutra: '' } },
    { n: 'R2', phase: 'M', title: 'Refuerzo a los 3 meses', goals: ['Confirmar que se mantiene en la vida diaria.'],
      agenda: [{ m: 10, t: 'Grabación reciente y comparación con el alta.' }, { m: 10, t: 'Medición: F0, formantes de /a/, VHI-10 y cuestionario.', tool: ['protocolo', 'resonancia'] }, { m: 10, t: 'Plan para los próximos 3 meses.' }],
      home: ['Mantener la rutina.'], rec: ['f0Ini', 'resIni', 'f2a', 'f3a', 'vhi', 'tvqInst', 'tvq', 'cong', 'dist', 'homeD', 'homeM', 'notas'], adv: ['Mantiene los logros.'], care: ['En testosterona, reevaluar la voz por posibles cambios.'], track: { fem: '', masc: '', neutra: '' } },
    { n: 'R3', phase: 'M', title: 'Refuerzo a los 6 meses', goals: ['Cierre del seguimiento.'],
      agenda: [{ m: 10, t: 'Grabación reciente y comparación con el alta.' }, { m: 15, t: 'Reevaluación breve con el Protocolo de evaluación.', tool: ['protocolo'] }, { m: 5, t: 'Alta del seguimiento o nuevo plan.' }],
      home: ['Mantener la rutina.'], rec: ['f0Ini', 'resIni', 'f2a', 'f3a', 'capeSev', 'vhi', 'tvqInst', 'tvq', 'cong', 'dist', 'oyentes', 'notas'], adv: ['Seguimiento cerrado o plan nuevo acordado.'], care: [''], track: { fem: '', masc: '', neutra: '' } }
  ];

  var PHASES = {
    A: 'Fase A · Inicio y base saludable', B: 'Fase B · Entrenar las dimensiones meta',
    C: 'Fase C · Generalizar a la vida real', D: 'Fase D · Autonomía y cierre', M: 'Mantenimiento'
  };

  var TOOLS = {
    protocolo: { href: '../protocolo-evaluacion/index.html', label: '📋 Protocolo de evaluación' },
    resonancia: { href: '../resonancia-formantes/index.html', label: '🌈 Resonancia en vivo' },
    biofeedback: { href: '../biofeedback-vocal/index.html', label: '🎙️ Biofeedback vocal' },
    rango: { href: '../rango-tonal-afirmativo/index.html', label: '🎼 Rango tonal' }
  };

  var REFS = [
    { t: 'Quantitative and Patient-Reported Outcomes Across Gender-Affirming Voice Therapy (AJSLP, 2026)', u: 'https://pubs.asha.org/doi/10.1044/2026_AJSLP-26-00300', n: '13 mujeres trans, ~6,6 sesiones en promedio: F0 y precisión de resonancia subieron ya en la sesión 3 y el cuestionario en la 4; se midió al inicio y al fin de cada sesión. Estudio pequeño.' },
    { t: 'Resultados de un programa de 8–12 sesiones de voz para mujeres trans (JSLHR, 2023)', u: 'https://pubs.asha.org/doi/pdf/10.1044/2023_JSLHR-23-00258', n: 'Sesiones individuales de 45 min; el número de sesiones en la literatura varía de 5 a 90, con 8–12 como lo más habitual de la última década.' },
    { t: 'The efficacy of gender-affirming voice and communication therapy – systematic review', u: 'https://eprints.whiterose.ac.uk/id/eprint/223460/2/Efficacy%20of%20gender-affirming%20voice%20&%20comm.%20therapy%20-%20final%20submission.pdf', n: 'Revisa programas semanales de 12 sesiones y programas intensivos (3 sesiones por semana durante 4 semanas), además de la modalidad presencial o telepráctica. Calidad metodológica variable.' },
    { t: 'Protocol for gender-affirming voice care (SPORL, 2025)', u: 'https://journalsporl.com/index.php/sporl/article/download/3094/1227/4577', n: 'Evaluación sugerida: perceptual (GRBAS, CAPE-V), acústica (F0, formantes, rango, TMF), laringoestroboscopía y cuestionarios (TWVQ, VHI-10). Cambios tras 4–6 sesiones y alrededor de 12 para resultados sostenidos.' },
    { t: 'Defining goals of transfeminine individuals seeking gender-affirming voice therapy (AJSLP, 2025)', u: 'https://pubs.asha.org/doi/10.1044/2025_AJSLP-24-00369', n: 'Estudio cualitativo: las personas esperan menos experiencias negativas con la voz, metas concretas, comunicación en distintos contextos y guía específica.' },
    { t: 'Voice outcomes of intensive voice feminization therapy delivered via telepractice (J Voice, 2023–24)', u: 'https://www.jvoice.org/article/S0892-1997(23)00382-X/abstract', n: 'Piloto sin grupo control: mejoras en F0, TWVQ y percepción tras terapia intensiva por telepráctica.' },
    { t: 'Testosterone therapy masculinizes speech and gender presentation in transgender men (Sci Rep, 2021)', u: 'https://www.nature.com/articles/s41598-021-82134-2', n: 'La testosterona puede no bastar para masculinizar todos los parámetros del habla; sugiere sumar terapia conductual.' },
    { t: 'Toward a protocol for transmasculine voice (London Gender Identity Clinic, grupo)', u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6528553/', n: 'Evaluación local de un programa grupal; evidencia limitada, pero útil como base de un protocolo.' },
    { t: 'Gender-Inclusive Voice and Communication Training: Supporting Nonbinary Clients (preprint, nov. 2026)', u: 'https://osf.io/preprints/psyarxiv/rgx9n_v1/', n: 'Perspectiva clínica para adaptar los marcos existentes a personas no binarias. Aún sin revisión por pares.' },
    { t: 'Beyond the "Industry Standard": individualized goal exploration (arXiv, 2024)', u: 'https://arxiv.org/pdf/2410.09958', n: 'Critica las apps que clasifican la voz como masculina o femenina y propone centrarse en metas individuales.' },
    { t: 'Smartphone application to enhance adherence to voice therapy (pilot RCT)', u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9914943/', n: 'En trastornos de voz (no específico de género), usar una app redujo cerca de la mitad las tareas de casa omitidas.' },
    { t: 'RCT con profesoras: terapia con y sin estrategias de generalización (J Voice)', u: 'https://www.sciencedirect.com/science/article/pii/S0892199722001916', n: 'En ese estudio, agregar estrategias de generalización no dio ventajas adicionales; es una población distinta, así que se toma con cautela.' }
  ];

  return { CAT: CAT, F: F, COMMON: COMMON, SESSIONS: SESSIONS, PHASES: PHASES, TOOLS: TOOLS, REFS: REFS };
})();
