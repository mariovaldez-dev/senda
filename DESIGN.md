# DESIGN.md — Nuestro Wrapped (v3 · Obsidian Aura & Mesh Stories)

## 1. Visual Theme & Product Direction (Final)

**Nuestro Wrapped** adopts an **Obsidian Aura** aesthetic inspired by modern editorial/mindfulness mobile apps: pure obsidian black canvases (`#000000`), luminous ambient **Mesh Gradient Auras** (violet-indigo + warm peach glow behind the bottom dock and inside full-screen Story/Audio experiences), swipeable full-bleed Hero carousels, direct `PREGUNTA DEL DÍA` prompts on the Home screen, crisp solid-white pill CTAs, and translucent glassmorphism navigation.

- **Light Mode (Optional Story / Editorial toggle)**: Warm editorial `#F4F3EC` with `80–120px` blurred color blobs and `#FFFFFF` cards.
- **Dark Mode (Default — "Obsidian Aura")**:
  - `--bg-canvas`: `#000000` (Pure Obsidian)
  - `--bg-surface`: `#141417` (Dark Glass Cards, `20px–24px` radius)
  - `--border-subtle`: `rgba(255,255,255,0.08)`
  - `--ink-primary`: `#FFFFFF`
  - `--ink-secondary`: `#A1A1AA`
  - `--aura-violet`: `#7C3AED` / `#6366F1` (Ambient bottom/player glow)
  - `--aura-peach`: `#F2A388` (Warm couple highlight & active streaks)
  - `--cta-primary`: `#FFFFFF` with `#000000` ink (Solid white pill CTAs)

---

## 2. Module -> Screen Step Architecture (22 Unified Screens in `projects/15709924628088996995`)

### M1 · Onboarding & Couple Space Creation
- **`M1.0 · Entry & Bifurcación`** (`b8385cd83e6547acb6b16a3486711b30`): Full-bleed photo, *"Crear nuestro espacio"* vs *"Ya tengo un código de pareja"*.
- **`M1.1 · Wizard 1/4: Tu Perfil`** (`72cc8ab3fe654ef3bf41c03780fad517`): Nombre, avatar, cumpleaños, Google Auth badge.
- **`M1.2 · Wizard 2/4: Su Historia`** (`c312264a78cd4acc93129db47a001411`): Nombre de pareja, fecha de aniversario, etapa y portada.
- **`M1.3 · Wizard 3/4: Intereses`** (`6468c409a8ab4ef3bf41c03780fad517`): Chips de intereses para personalizar preguntas y citas.
- **`M1.4 · Wizard 4/4: Código AMOR-4829`** (`b4b416f5ded9416697777cfcc7337c04`): Nota inicial fijada + código `AMOR-4829` + compartir por WhatsApp.
- **`M1.5 · Unirse con Código`** (`98bd12d75e7f485ba88416356a5ce411`): Input de código + preview en vivo del espacio encontrado.

### M2 · Home Hub (Día a Día)
- **`M2.0 · Home Hub`** (`f26b8fbdad5549d8ad202c347e8c8757`): Saludo *"Hola, Ana & Alex!"*, Hero Carousel deslizable (Nota Fijada / Recuerdo del Día / Wrapped 2026), **`PREGUNTA DEL DÍA`** directo abajo, carruseles horizontales (*Recuerdos Recientes*, *Álbumes 3D*) y dock inferior glassmorphism con aura.

### M3 · Preguntas de Pareja (Blind Reveal)
- **`M3.0 · Preguntas Diarias`** (`7f74a18e41c1484780e5c6f7472b7e9d`): Racha diaria (`🔥 12 días`), *Blind Reveal* mutuo.
- **`M3.1 · Cierre de Racha`** (`5a4168cdd6a442d1b0350acada514cb8`): 3 tarjetas de métricas en fila + pregunta respondida + pill blanco `"Listo"` sobre aura luminosa.

### M4 · Recuerdos, Notas, Álbumes 3D & Música
- **`M4.0 · Recuerdos y Álbumes 3D`** (`ddb72ef5185d46a8acfcffd7e18461a9`): Carpetas 3D con fotos asomándose, comparador **Antes y Después**, y grid bento.
- **`M4.1 · Detalle de Recuerdo`** (`794b16623d1c41db8d1c4f1b1e77f5f8`): Foto hero con degradado a negro, barra flotante superior, historia guardada y pill blanco `"▶ Ver en Wrapped"`.
- **`M4.2 · Notas y Cartitas`** (`85cd76e421264094bb5ee2c82456913d`): Nota fijada en inicio + cartas programadas con bloqueo por fecha.
- **`M4.3 · Música y Dedicatorias`** (`a58e82b19b21451d9a53ca85564099a1`): Canción dedicada del día con preview de 30s, buscador integrado y Deep Links (*Spotify*, *Apple Music*, *Amazon Music*).

### M5 · Fechas, Regalos & Cápsula
- **`M5.0 · Fechas y Regalos`** (`03885a2bb6664ec7b5b8a39af17a7a1b`): Countdown (`D - 5`, `D - 31`) + ideas de regalo en **Modo Sorpresa 🔒**.
- **`M5.1 · Cápsula de Deseos`** (`601f62cbdeee42059e033947107d1dc1`): Deseos sellados con desbloqueo futuro.

### M6 · Configuración, Perfil & Auras
- **`M6.0 · Config y Código de Pareja`** (`f7d81130279a4cb0a95e6f9137271137`): Avatares vinculados, código `AMOR-4829`, fecha de aniversario y Plan Pro.
- **`M6.1 · Selector de Auras y Perfil`** (`be76bac91f1f4c388dee5394be39e044`): Perfil Google Auth, app de música preferida y 5 Auras curadas (*Obsidian Violet, Obsidian Peach, Midnight Rose, Emerald Night, Editorial Light*).

### M7 · Motor Wrapped Stories (`390×844` Inmersivo)
- **`M7.1 · Wrapped Portada & Día Uno`** (`55217eacff1240d9b41249dc8ac32ab8`): Barra segmentada, fecha desde el registro, *count-up* de días.
- **`M7.2 · Wrapped Año en Color`** (`bef7394685654817bc8c516c4675f034`): Anillo animado de 12 meses en sentido horario.
- **`M7.3 · Wrapped Año en Números`** (`b662473f59a940b7a950dba8e6b65a61`): Bento Grid con *count-up* escalonado (`80ms` stagger).
- **`M7.4 · Wrapped Momentos en Abanico`** (`09e42a062b9746d993094310e834a191`): 4 tarjetas abriéndose en abanico.
- **`M7.5 · Wrapped Audio, Lugares y Cierre`** (`429eb9a774c44e5f9c9b3d8f28cbb270`): Mesh gradient animado a pantalla completa, reproductor de audio 30s, chips de lugares y compartir.

---

## 3. Music Sharing, 30s Previews & Universal Deep Links

- **Integrated Track Search & 30s Preview**:
  - Couples can dedicate songs on the Home Hub (`M2.0`), attach a soundtrack to any memory (`M4.1`), and play their top tracks inside the Wrapped Mesh Player (`M7.5`).
  - Uses public **iTunes / Apple Music Search API** for zero-auth track lookup, HD album art, and official 30-second `.m4a` audio previews playable in-app on Web and Mobile.
- **Universal Deep Links & Preferred Platform**:
  - In `M6.0 · Config y Código de Pareja`, each partner selects their preferred music app (**Spotify**, **Apple Music**, **Amazon Music**, or **YouTube Music**).
  - Shared tracks render an in-app 30s Play/Pause control plus a deep link button tailored to the recipient's preferred app (e.g., `spotify:track:{id}` with `open.spotify.com` fallback, `music.apple.com`, or `music.amazon.com`).

---

## 4. Stitch Projects Reference
- **Final Aligned Project (`Obsidian Aura`)**: `projects/15709924628088996995`
- **Modern Bento & Stories Archive**: `projects/15736240226444923770`
- **Legacy Polaroid/Analog Archive**: `projects/13972988797485492184`
