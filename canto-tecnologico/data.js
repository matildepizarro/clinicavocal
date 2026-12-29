/* Estudio de canto — pasos y rutinas de sesión (es / pt / en). mode = modo del laboratorio que se abre con el paso. */
window.CANTO_STEPS = {
  resp:   { dur: 2, mode: null, pacer: [4, 4, 6], t: { es: 'Respiración baja 4-4-6', pt: 'Respiração baixa 4-4-6', en: 'Low breathing 4-4-6' },
    d: { es: 'Inspira 4 tiempos por la nariz dejando que el abdomen se expanda, sostén 4, suelta 6 sobre «sss» suave. Hombros quietos.', pt: 'Inspire 4 tempos pelo nariz deixando o abdômen expandir, segure 4, solte 6 em «sss» suave. Ombros parados.', en: 'Breathe in 4 counts through the nose letting the abdomen expand, hold 4, release 6 on a soft «sss». Shoulders still.' } },
  humm:   { dur: 2, mode: 'pasaje', t: { es: 'Humming en sirena suave', pt: 'Humming em sirene suave', en: 'Gentle humming siren' },
    d: { es: 'Con «mmm» labios sueltos, desliza de grave a agudo y vuelve en una línea continua, volumen bajo. Siente vibración en la cara.', pt: 'Com «mmm» e lábios soltos, deslize do grave ao agudo e volte numa linha contínua, volume baixo. Sinta a vibração no rosto.', en: 'On «mmm» with loose lips, glide from low to high and back in one continuous line, low volume. Feel the buzz in the face.' } },
  straw:  { dur: 3, mode: 'pasaje', t: { es: 'Pajita: sirena', pt: 'Canudo: sirene', en: 'Straw: siren' },
    d: { es: 'Fonación en pajita (o tubo) con sirenas amplias. Busca un sonido continuo sin quiebres; el trazo debe verse liso.', pt: 'Fonação no canudo (ou tubo) com sirenes amplas. Busque som contínuo sem quebras; o traçado deve ficar liso.', en: 'Straw (or tube) phonation with wide sirens. Aim for a continuous sound without breaks; the trace should look smooth.' } },
  water:  { dur: 2, mode: 'afin', pattern: 'hold', t: { es: 'Tubo en agua: nota sostenida', pt: 'Tubo na água: nota sustentada', en: 'Water tube: sustained note' },
    d: { es: 'Tubo 1–2 cm bajo el agua, burbujeo parejo en una nota cómoda. Observa la estabilidad del tono.', pt: 'Tubo 1–2 cm sob a água, borbulhar regular numa nota confortável. Observe a estabilidade do tom.', en: 'Tube 1–2 cm under water, even bubbling on a comfortable note. Watch pitch stability.' } },
  trill:  { inc: 1, dur: 2, mode: 'afin', pattern: 'five', t: { es: 'Trino labial en escala de 5 notas', pt: 'Vibração de lábios em escala de 5 notas', en: 'Lip trill on a 5-note scale' },
    d: { es: 'Trino de labios (o lengua) siguiendo la guía. Si se corta, baja el volumen y relaja la mejilla.', pt: 'Vibração de lábios (ou língua) seguindo a guia. Se cortar, diminua o volume e relaxe a bochecha.', en: 'Lip (or tongue) trill following the guide. If it breaks, lower the volume and relax the cheeks.' } },
  vowels: { inc: 1, dur: 3, mode: 'afin', pattern: 'five', t: { es: 'Vocales /i e a o u/ en 5 notas', pt: 'Vogais /i e a o u/ em 5 notas', en: 'Vowels /i e a o u/ on 5 notes' },
    d: { es: 'Una vocal por repetición, subiendo de a semitono. Mantén la mandíbula suelta y la misma calidad en todas.', pt: 'Uma vogal por repetição, subindo de semitom em semitom. Mantenha a mandíbula solta e a mesma qualidade em todas.', en: 'One vowel per repetition, rising by semitone. Keep the jaw loose and the same quality on every vowel.' } },
  arp:    { inc: 1, dur: 3, mode: 'afin', pattern: 'arp', t: { es: 'Arpegio mayor legato', pt: 'Arpejo maior legato', en: 'Major arpeggio, legato' },
    d: { es: 'Conecta las notas sin empujar el aire. Puntúa por nota: busca ≥ 80 % dentro de ±50 cents.', pt: 'Conecte as notas sem empurrar o ar. Pontue por nota: busque ≥ 80 % dentro de ±50 cents.', en: 'Connect the notes without pushing air. Score per note: aim for ≥ 80 % within ±50 cents.' } },
  stac:   { dur: 2, mode: 'afin', pattern: 'stac', t: { es: 'Staccato 1-5-1', pt: 'Staccato 1-5-1', en: 'Staccato 1-5-1' },
    d: { es: 'Ataques cortos y limpios sobre «ha»; el tono debe «caer» en la nota sin deslizarse.', pt: 'Ataques curtos e limpos em «ha»; o tom deve «cair» na nota sem deslizar.', en: 'Short, clean onsets on «ha»; pitch should land on the note without scooping.' } },
  messa:  { dur: 3, mode: 'messa', t: { es: 'Messa di voce', pt: 'Messa di voce', en: 'Messa di voce' },
    d: { es: 'Una nota: de piano a forte y de vuelta en 10 s, sin que el tono se mueva. Compara tu curva con la ideal.', pt: 'Uma nota: de piano a forte e de volta em 10 s, sem mover o tom. Compare sua curva com a ideal.', en: 'One note: piano to forte and back over 10 s without the pitch moving. Compare your curve with the ideal one.' } },
  vibr:   { dur: 3, mode: 'vibrato', t: { es: 'Vibrato en nota sostenida', pt: 'Vibrato em nota sustentada', en: 'Vibrato on a sustained note' },
    d: { es: 'Sostén una nota cómoda y deja que el vibrato aparezca sin «fabricarlo». Observa la tasa (Hz) y la amplitud (cents).', pt: 'Sustente uma nota confortável e deixe o vibrato aparecer sem «fabricá-lo». Observe a taxa (Hz) e a amplitude (cents).', en: 'Hold a comfortable note and let vibrato emerge without «making» it. Watch rate (Hz) and extent (cents).' } },
  pass:   { dur: 3, mode: 'pasaje', t: { es: 'Pasaje: /u/ → /a/', pt: 'Passagem: /u/ → /a/', en: 'Passage: /u/ → /a/' },
    d: { es: 'Sirena ascendente comenzando en /u/ y abriendo a /a/ cerca del pasaje. El laboratorio marca los quiebres.', pt: 'Sirene ascendente começando em /u/ e abrindo para /a/ perto da passagem. O laboratório marca as quebras.', en: 'Ascending siren starting on /u/ and opening to /a/ near the passage. The lab flags register breaks.' } },
  bright: { dur: 2, mode: 'brillo', t: { es: 'Brillo: /i/ vs /a/', pt: 'Brilho: /i/ vs /a/', en: 'Ring: /i/ vs /a/' },
    d: { es: 'Compara el brillo (energía en 2–4 kHz) entre vocales y con distintas posiciones de laringe y lengua.', pt: 'Compare o brilho (energia em 2–4 kHz) entre vogais e com diferentes posições de laringe e língua.', en: 'Compare ring (energy at 2–4 kHz) between vowels and with different larynx and tongue positions.' } },
  song:   { dur: 4, mode: null, t: { es: 'Aplicar a la canción', pt: 'Aplicar à canção', en: 'Apply to the song' },
    d: { es: 'Una frase de la canción de trabajo conservando lo logrado en el ejercicio. Grábala y escúchala.', pt: 'Uma frase da canção de trabalho mantendo o que foi obtido no exercício. Grave e escute.', en: 'One phrase of the working song keeping what you achieved in the exercise. Record and listen back.' } },
  cool:   { dur: 2, mode: 'pasaje', t: { es: 'Enfriamiento: descenso en pajita', pt: 'Desaquecimento: descida no canudo', en: 'Cool-down: straw descent' },
    d: { es: 'Deslizamientos descendentes suaves y breves, volumen bajo, terminando en voz hablada relajada.', pt: 'Deslizes descendentes suaves e breves, volume baixo, terminando em fala relaxada.', en: 'Soft, short descending glides at low volume, finishing in relaxed speech.' } },
  check:  { dur: 1, mode: null, t: { es: 'Chequeo de fatiga (0–10)', pt: 'Checagem de fadiga (0–10)', en: 'Fatigue check (0–10)' },
    d: { es: 'Pregunta: esfuerzo, sequedad, ronquera, dolor (0–10). Anótalo en la bitácora; si hay dolor, detener.', pt: 'Pergunte: esforço, secura, rouquidão, dor (0–10). Anote no diário; se houver dor, pare.', en: 'Ask: effort, dryness, hoarseness, pain (0–10). Log it; if there is pain, stop.' } }
};
Object.assign(window.CANTO_STEPS, {
  eco:    { dur: 3, mode: 'eco', t: { es: 'Eco: repite la melodía', pt: 'Eco: repita a melodia', en: 'Echo: repeat the melody' },
    d: { es: 'Escucha una melodía corta y repítela de memoria. Entrena el oído interno: oír antes de cantar.', pt: 'Ouça uma melodia curta e repita de memória. Treina o ouvido interno: ouvir antes de cantar.', en: 'Listen to a short melody and repeat it from memory. Trains the inner ear: hear before you sing.' } },
  inter:  { dur: 3, mode: 'inter', t: { es: 'Intervalos', pt: 'Intervalos', en: 'Intervals' },
    d: { es: 'Escucha la nota base y canta la nota que está un intervalo más arriba. Empieza por terceras y quintas.', pt: 'Ouça a nota base e cante a nota um intervalo acima. Comece por terças e quintas.', en: 'Hear the root note and sing the note an interval above. Start with thirds and fifths.' } },
  attack: { dur: 3, mode: 'ataque', t: { es: 'Ataque limpio', pt: 'Ataque limpo', en: 'Clean onset' },
    d: { es: 'Cuatro entradas a la misma nota desde el silencio. Meta: caer en el tono sin deslizarte desde abajo.', pt: 'Quatro entradas na mesma nota a partir do silêncio. Meta: cair no tom sem deslizar por baixo.', en: 'Four entries on the same note from silence. Goal: land on pitch without scooping from below.' } },
  mpt:    { dur: 2, mode: 'mpt', t: { es: 'Aguante: nota larga', pt: 'Fôlego: nota longa', en: 'Endurance: long note' },
    d: { es: 'Sostén una nota cómoda lo más parejo posible. Mide segundos y estabilidad; intenta superar tu récord sin forzar.', pt: 'Sustente uma nota confortável o mais estável possível. Mede segundos e estabilidade; tente superar seu recorde sem forçar.', en: 'Hold a comfortable note as steadily as you can. Measures seconds and stability; try to beat your record without straining.' } }
});
window.CANTO_ROUTINES = {
  warm:  { icon: '🔥', steps: ['resp', 'humm', 'straw', 'trill', 'vowels'], t: { es: 'Calentamiento 12 min', pt: 'Aquecimento 12 min', en: '12-min warm-up' } },
  tech:  { icon: '🎛️', steps: ['straw', 'vowels', 'arp', 'messa', 'vibr', 'pass', 'bright'], t: { es: 'Técnica 19 min', pt: 'Técnica 19 min', en: '19-min technique' } },
  sovt:  { icon: '🫧', steps: ['resp', 'straw', 'water', 'trill', 'cool'], t: { es: 'Sesión SOVT 11 min', pt: 'Sessão SOVT 11 min', en: '11-min SOVT session' } },
  tele:  { icon: '🎧', steps: ['resp', 'straw', 'vowels', 'stac', 'song', 'cool'], t: { es: 'Teleconsulta 16 min', pt: 'Teleconsulta 16 min', en: '16-min teleconsult' } },
  ear:   { icon: '🎮', steps: ['resp', 'eco', 'inter', 'attack', 'mpt', 'cool'], t: { es: 'Juegos de oído y control 14 min', pt: 'Jogos de ouvido e controle 14 min', en: '14-min ear and control games' } },
  cool:  { icon: '🌙', steps: ['cool', 'humm', 'check'], t: { es: 'Cierre y enfriamiento 5 min', pt: 'Encerramento 5 min', en: '5-min cool-down' } }
};
