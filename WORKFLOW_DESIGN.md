# WORKFLOW_DESIGN.md — Nuestro Wrapped (Flujo, Relaciones, Accionables y Animaciones)

Documento maestro de **arquitectura funcional, flujo entre pantallas, accionables por módulo, sistema de animaciones y modelo de datos** para **Nuestro Wrapped** (Next.js App Router → Mobile React Native / Expo + Supabase).

---

## 1. Mapa Completo de Flujo y Relaciones

```mermaid
flowchart TD
    %% M1: Onboarding
    M10["M1.0 · Entry & Bifurcación"] -->|"Crear nuestro espacio (Google Auth)"| M11["M1.1 · Wizard 1/4: Tu Perfil"]
    M10 -->|"Ya tengo un código"| M15["M1.5 · Unirse con Código"]
    M11 --> M12["M1.2 · Wizard 2/4: Su Historia"]
    M12 --> M13["M1.3 · Wizard 3/4: Intereses"]
    M13 --> M14["M1.4 · Wizard 4/4: Código AMOR-4829"]
    M15 -->|"Código válido -> join_couple_space()"| M11P["M1.1 · Perfil Pareja (solo datos propios)"]
    M14 -->|"create_couple_space()"| M20["M2.0 · Home Hub"]
    M11P --> M20

    %% M2: Home Hub & Glass Dock
    M20 -->|"Tap Hero Card: Wrapped 2026"| M71["M7.1 · Wrapped Portada"]
    M20 -->|"Tap Pregunta del Día"| M30["M3.0 · Preguntas Diarias"]
    M20 -->|"Tap Nota Fijada / Ver Notas"| M42["M4.2 · Notas y Cartitas"]
    M20 -->|"Tap Canción Dedicada"| M43["M4.3 · Música y Dedicatorias"]
    M20 -->|"Tap Recuerdo / Álbum 3D"| M40["M4.0 · Recuerdos y Álbumes 3D"]
    M20 -->|"Dock: Fechas / Explorar"| M50["M5.0 · Fechas y Regalos"]
    M20 -->|"Dock: Espacio / Perfil"| M60["M6.0 · Config y Código de Pareja"]

    %% M3: Preguntas
    M30 -->|"Responder (Blind Reveal)"| M31["M3.1 · Cierre de Racha (3 Métricas)"]
    M31 -->|"Listo"| M20

    %% M4: Recuerdos, Notas & Música
    M40 -->|"Tap foto o recuerdo"| M41["M4.1 · Detalle de Recuerdo"]
    M41 -->|"▶ Ver en Wrapped"| M74["M7.4 · Momentos en Abanico"]
    M41 -->|"Adjuntar canción"| M43

    %% M5: Fechas & Cápsula
    M50 -->|"Tab Cápsula de Deseos"| M51["M5.1 · Cápsula de Deseos"]

    %% M6: Config & Auras
    M60 -->|"Apariencia y Perfil"| M61["M6.1 · Selector de Auras y Perfil"]
    M61 -->|"Aplicar Aura (CSS Tokens)"| M60

    %% M7: Wrapped Stories
    M71 -->|"Tap derecha / Auto 6s"| M72["M7.2 · Año en Color (Anillo 12m)"]
    M72 --> M73["M7.3 · Año en Números (Count-Up)"]
    M73 --> M74
    M74 --> M75["M7.5 · Audio, Lugares y Cierre"]
    M75 -->|"Volver al Inicio / X"| M20
```

---

## 2. Relaciones, Accionables y Lógica por Módulo

### M1 · Onboarding & Couple Space (`M1.0` → `M1.5`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M1.0 · Entry`** | `b8385cd83e6547acb6b16a3486711b30` | • Botón *"Crear nuestro espacio"*<br>• Botón *"Ya tengo un código"*<br>• *"Omitir"* | Inicia **Supabase Google Auth** (o modo demo) y bifurca hacia `M1.1` o `M1.5`. |
| **`M1.1 · Tu Perfil`** | `72cc8ab3fe654ef3bf41c03780fad517` | • Subir avatar<br>• Input nombre/apodo<br>• Datepicker cumpleaños<br>• CTA *"Continuar"* | Guarda datos base en `profiles` y pre-siembra el cumpleaños en `important_dates`. |
| **`M1.2 · Su Historia`** | `c312264a78cd4acc93129db47a001411` | • Input nombre pareja<br>• Datepicker aniversario<br>• Chips etapa (*Novios/Prometidos/Casados*)<br>• Upload portada | Define `anniversary_date` (calcula días desde el Día 1) y `cover_photo_url`. |
| **`M1.3 · Intereses`** | `6468c409a8ab4ef3bf41c03780fad517` | • Multi-select chips (*Viajes, Cafés, Cine, Música...*) | Guarda `shared_interests[]` para filtrar preguntas diarias y sugerencias de citas. |
| **`M1.4 · Código`** | `b4b416f5ded9416697777cfcc7337c04` | • *"Enviar por WhatsApp"*<br>• *"Copiar código"* (`AMOR-4829`)<br>• Input nota inicial<br>• *"Ir al Inicio"* | Ejecuta RPC `create_couple_space()`, genera `invite_code`, siembra aniversario + nota fijada y navega a `M2.0`. |
| **`M1.5 · Unirse`** | `98bd12d75e7f485ba88416356a5ce411` | • Input código (`AMOR-4829`)<br>• Preview en vivo del espacio<br>• *"Unirme al espacio"* | Valida `couple_spaces.invite_code` (`< 2` miembros) y ejecuta `join_couple_space()`. |

### M2 · Home Hub (`M2.0`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M2.0 · Home Hub`** | `f26b8fbdad5549d8ad202c347e8c8757` | • Swipe Hero Carousel (Wrapped / Nota Fijada / Canción del Día)<br>• Tap en `PREGUNTA DEL DÍA`<br>• Scroll horizontal *Recuerdos Recientes* & *Álbumes 3D*<br>• Glass Dock inferior (4 tabs) | Centro neurálgico: lanza `M7.1` (Wrapped), `M3.0` (Pregunta), `M4.1` (Detalle), `M4.2` (Notas), `M4.3` (Música), `M5.0` (Fechas) o `M6.0` (Espacio). |

### M3 · Preguntas de Pareja — Blind Reveal (`M3.0` → `M3.1`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M3.0 · Preguntas`** | `7f74a18e41c1484780e5c6f7472b7e9d` | • Ver pregunta desbloqueada (Ana & Alex)<br>• *"Responder para revelar"* en tarjeta bloqueada<br>• Badge de racha (`🔥 12 días`) | Inserta en `prompt_answers`. La respuesta de la pareja permanece con blur hasta que ambos responden (**Blind Reveal**). |
| **`M3.1 · Cierre Racha`** | `5a4168cdd6a442d1b0350acada514cb8` | • Ver 3 métricas (`Días de Racha`, `Recuerdos`, `Notas`)<br>• Botón *"Compartir"*<br>• Pill blanco *"Listo"* | Celebra la racha completada y regresa a `M2.0`. |

### M4 · Recuerdos, Notas & Música (`M4.0` → `M4.3`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M4.0 · Recuerdos`** | `ddb72ef5185d46a8acfcffd7e18461a9` | • Filtros (*Todos, Viajes, Cotidiano, Especial*)<br>• Tap en **Carpeta 3D** (*Viaje 2025*)<br>• Arrastrar slider **Antes y Después** (`[data-no-swipe]`)<br>• Tap en foto del grid | Abre detalle `M4.1` o filtra el álbum 3D. |
| **`M4.1 · Detalle`** | `794b16623d1c41db8d1c4f1b1e77f5f8` | • Botón `<` atrás<br>• Favorito ❤️ / Compartir<br>• Pill *"▶ Ver en Wrapped"* | Abre la foto en el capítulo `M7.4` del Wrapped o reproduce su canción adjunta. |
| **`M4.2 · Notas`** | `85cd76e421264094bb5ee2c82456913d` | • *"+ Nueva nota"* (fijar en Home o programar fecha)<br>• Toggle *Fijar en Inicio*<br>• Abrir carta desbloqueada | Actualiza `notes` en Realtime para que aparezca fijada en `M2.0`. |
| **`M4.3 · Música`** | `a58e82b19b21451d9a53ca85564099a1` | • Buscador (iTunes Search API) o pegar link<br>• Play/Pause **preview de 30s** (`.m4a`)<br>• Deep Links (*Spotify, Apple Music, Amazon Music*) | Guarda en `shared_tracks` y adapta el botón principal según la app preferida del receptor. |

### M5 · Fechas, Regalos & Cápsula (`M5.0` → `M5.1`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M5.0 · Fechas`** | `03885a2bb6664ec7b5b8a39af17a7a1b` | • Toggle *Próximos / Pasados*<br>• *"+ Nueva fecha / regalo"*<br>• Switch **Modo Sorpresa 🔒** (`is_secret`) | Oculta ideas de regalo al otro miembro (`RLS` / filtro por `created_by`) hasta pasar la fecha. |
| **`M5.1 · Cápsula`** | `601f62cbdeee42059e033947107d1dc1` | • Input deseo + selector fecha de apertura<br>• Pill *"Sellar deseo"* | Guarda en `wish_capsules` bloqueado hasta `unlock_date`. |

### M6 · Configuración, Perfil & Auras (`M6.0` → `M6.1`)
| Pantalla | Stitch ID | Accionables principales | Qué ejecuta / relaciona |
| :--- | :--- | :--- | :--- |
| **`M6.0 · Config`** | `f7d81130279a4cb0a95e6f9137271137` | • Copiar código `AMOR-4829`<br>• Editar fecha aniversario<br>• Ir a *Apariencia y Perfil* (`M6.1`)<br>• Plan Pro | Administra `couple_spaces` y preferencias del espacio. |
| **`M6.1 · Auras & Perfil`** | `be76bac91f1f4c388dee5394be39e044` | • Selector app música (*Spotify / Apple / Amazon*)<br>• Selector de 5 Auras (*Obsidian Violet, Obsidian Peach, Midnight Rose, Emerald Night, Editorial Light*)<br>• Pill *"Aplicar Aura"* | Actualiza `data-aura` en `<html>` + CSS Variables al instante y persiste en `profiles`. |

### M7 · Motor Wrapped Stories (`M7.1` → `M7.5`)
| Pantalla | Stitch ID | Accionables principales | Datos que consume |
| :--- | :--- | :--- | :--- |
| **`M7.1 · Portada`** | `55217eacff1240d9b41249dc8ac32ab8` | • Tap *"Empezar nuestro recap"* / Tap derecha | `couple_spaces.anniversary_date` + `cover_photo_url` |
| **`M7.2 · Año en Color`** | `bef7394685654817bc8c516c4675f034` | • Tap en segmento de mes del anillo | `memories.mood_color` agrupado por mes (Ene–Dic) |
| **`M7.3 · Año en Números`** | `b662473f59a940b7a950dba8e6b65a61` | • Auto count-up al entrar | Conteos de `memories`, `notes`, `important_dates`, `shared_tracks` |
| **`M7.4 · En Abanico`** | `09e42a062b9746d993094310e834a191` | • Tap en tarjeta del abanico para expandir nota | Top 4 `memories` marcadas como favoritas |
| **`M7.5 · Audio y Cierre`** | `429eb9a774c44e5f9c9b3d8f28cbb270` | • Play/Pause audio 30s<br>• *"Compartir Wrapped"*<br>• *"Volver al Inicio"* | `shared_tracks` + ciudades de `memories` |

---

## 3. Sistema de Animaciones (Especificación Técnica)

| Elemento | Animación | Duración & Curva | Comportamiento / Regla |
| :--- | :--- | :--- | :--- |
| **Mesh Gradient Aura** | Flotación orgánica lenta (`translate` + `scale` en blobs `blur(90px)`) | `14s–18s`, `ease-in-out infinite alternate` | Sutil detrás del Glass Dock en Hub; protagonista a pantalla completa en `M7.5`. |
| **Story Progress Bar** | Llenado lineal por segmento (6s) | `6000ms`, `linear` | Pausa al mantener presionado (`pointerdown`) o al interactuar; tap izq/der navega. |
| **Entrada de Capítulo** | `opacity: 0 → 1` + `translateY(16px → 0)` | `400ms`, `cubic-bezier(0.22, 1, 0.36, 1)` | Título entra primero; tarjetas/elementos hijos con **`stagger: 80ms`**. |
| **Salida de Capítulo** | Fade suave (`opacity: 1 → 0.3`) | `200ms`, `ease-in` | Evita cortes bruscos entre capítulos del Story. |
| **Anillo de 12 Meses** | `stroke-dashoffset` horario secuencial | `90ms` por mes (`~1.1s` total) | El mes activo escala (`scale(1.08)`) y actualiza el texto central. |
| **Count-Up Numérico** | Interpolación `0 → valor final` (`requestAnimationFrame`) | `900ms`, `ease-out` | Con `font-variant-numeric: tabular-nums` para evitar saltos horizontales. |
| **Abanico de Tarjetas** | Entran apiladas (`0deg`) y rotan (`-8deg, -3deg, +3deg, +8deg`) | `500ms`, `cubic-bezier(0.22, 1, 0.36, 1)` | Al tocar una tarjeta, pasa al frente con elevación suave. |
| **Carpetas 3D** | Hover/tap levanta las fotos internas (`translateY(-6px)`) | `280ms`, `ease-out` | Sensación táctil física sin look vintage. |
| **Accesibilidad** | `@media (prefers-reduced-motion: reduce)` | `0ms` | Desactiva blobs en movimiento, auto-avance y rotaciones; mantiene navegación manual limpia. |

---

## 4. Modelo de Datos & Seguridad (Supabase + Google Auth)

- **Auth**: Supabase Auth con **Google OAuth** (y Email Magic Link).
- **Tablas**: `profiles`, `couple_spaces` (`invite_code` único), `couple_members` (máximo 2 activos por espacio), `notes` (`is_pinned`, `unlock_at`), `memories` (`mood_color`, `location`, `album_id`, `is_before_after`), `albums_3d`, `prompt_answers` (lógica *Blind Reveal*), `important_dates`, `gift_ideas` (`is_secret`), `shared_tracks` (`preview_url`, `spotify_url`, `apple_music_url`), `wish_capsules`.
- **Seguridad (RLS)**: Toda consulta filtra por `couple_space_id IN (SELECT couple_space_id FROM couple_members WHERE user_id = auth.uid())`, y `gift_ideas` con `is_secret = true` solo es visible para `created_by = auth.uid()`.
