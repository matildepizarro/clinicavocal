# Nube privada para el Consultorio Vocal (Supabase)

Permite abrir pacientes, historial y grabaciones desde cualquier equipo. Es **tu propio proyecto**: los datos no pasan por ningún servidor nuestro.

## Cómo protege los datos
- **Cifrado en el navegador (AES-GCM 256).** Nombres, notas, métricas, el contenido de las herramientas y los audios se cifran *antes* de subir. La clave sale de una «clave de cifrado» (PBKDF2, 250 000 iteraciones) que solo tú conoces. Supabase solo ve texto ilegible, un id aleatorio, el tipo de registro y la fecha.
- **Si pierdes la clave de cifrado, los datos no se pueden recuperar.** Anótala en un lugar seguro.
- **Acceso con cuenta real** (correo y contraseña de Supabase Auth) y reglas de fila (RLS): cada cuenta solo lee lo suyo.
- La contraseña de la pantalla de inicio del portal (`login.html`) es solo una barrera visual en un sitio estático; **la protección real de los datos en la nube es la cuenta de Supabase más el cifrado**.
- Son datos sensibles de salud. Pide consentimiento informado al paciente para guardar sus grabaciones, usa códigos en vez de nombres cuando se pueda y revisa lo que exige la normativa de protección de datos de tu país y de tu institución. Esto no es asesoría legal.

## Puesta en marcha (una sola vez)
1. Crea una cuenta gratuita en <https://supabase.com> y un proyecto nuevo.
2. En **SQL Editor** pega el contenido de `sesion-nube/setup.sql` y pulsa **Run**. Crea la tabla `records`, sus reglas y el almacenamiento privado `audio`.
3. En **Authentication → Providers → Email** desactiva *Allow new users to sign up*. En **Authentication → Users** crea tu usuario con correo y contraseña.
4. En **Project Settings → API** copia *Project URL* y la clave *anon public* (es pública por diseño: la seguridad la dan el login y las reglas RLS).
5. Abre **Historial en la nube** en el portal → pestaña **Cuenta y nube**: pega URL y clave, inicia sesión y crea tu clave de cifrado (la primera vez te pide repetirla).
6. En cada equipo nuevo: pega URL y clave anon, inicia sesión y escribe **la misma clave de cifrado**.

## Qué se sincroniza
- **Pacientes, sesiones y grabaciones /a/ (inicio y final):** desde el módulo, de forma automática.
- **Bitácora, protocolo, resonancia, ruta y frases:** aparece un chip ☁️ arriba a la derecha. Al abrir una herramienta trae lo más nuevo (y recarga una vez si cambió algo) y cada 25 s sube los cambios. Si en dos equipos se editó lo mismo a la vez, **no se pisa nada**: aparece «Conflicto» y eliges qué versión conservar en *Cuenta y nube*.
- Sin conexión, todo se guarda en el equipo y se sube al volver a conectar.

## Grabar en Meet, Zoom o presencial
- **Presencial:** usa el micrófono del equipo. Siempre el mismo micrófono y distancia para comparar.
- **Por videollamada:** pulsa 🎧, comparte la pestaña de Meet/Zoom **con audio** (Chrome o Edge en computador) y graba: se registra la voz del paciente tal como llega por la llamada. La calidad depende de la compresión de la videollamada.
- La /a/ del inicio y la del final se guardan por separado dentro de cada sesión, con F0, F1–F3, CPP, HNR, jitter y shimmer (estimaciones propias para comparar a la misma persona entre sesiones, no equivalentes a Praat).

## Límites y cuidados
- El plan gratuito de Supabase tiene cupo de almacenamiento (1 GB de archivos al escribir esto); una /a/ de 5 s ocupa ~0,5 MB. Revisa el plan vigente.
- Los proyectos gratuitos se pausan tras una semana sin uso: se reactivan desde el panel de Supabase.
- Haz respaldos: usa *⬇ CSV* en el historial y los respaldos JSON de cada herramienta.
- En equipos compartidos no marques «Recordar en este equipo» y usa «Borrar datos de este equipo» al terminar.

## Todo el consultorio en la nube (avance transversal)

- `assets/cv-core.js` se carga en las herramientas con datos (bitácora, protocolo, resonancia, ruta, frases, evaluación, esfuerzo, anamnesis, higiene, rango tonal, biofeedback y dashboard). Sincroniza **cifrado** todo lo que guardan y muestra los chips ☁️ y 👤.
- **Paciente activo (👤):** se elige una vez y se rellena solo en los formularios; biofeedback y rango tonal lo anotan en cada registro.
- **Dashboard longitudinal:** junta por paciente todas las herramientas (incluye los /a/ de inicio y final de *Sesión en la nube*) y muestra tendencias primera → última de cada medida.
- La URL del proyecto está incluida en `assets/cloud.js` (`DEFAULT_CFG`). Con la clave publicable también incluida, un equipo nuevo solo necesita correo, contraseña y clave de cifrado. La clave publicable es pública por diseño; **nunca** pongas aquí la «Secret key».
- Los pacientes se unen por el texto del nombre/ID: usa siempre el mismo nombre en todas las herramientas (el chip 👤 ayuda).
- Los /a/ de *Sesión en la nube* se resumen en cada equipo al abrir esa herramienta una vez.
