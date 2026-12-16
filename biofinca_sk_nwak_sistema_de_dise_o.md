---
name: "BioFinca Skönwak — Sistema de Diseño"
description: "Sistema de diseño de precisión agroecológica en blanco, negro obsidiana y verde bosque para la trazabilidad integral de fincas sucesionales Skönwak y biofábricas."
---

## Overview

BioFinca Skönwak combina la cosmovisión agroforestal indígena de Talamanca con el rigor técnico exigido por certificaciones orgánicas internacionales (USDA Organic y Reglamento UE 2018/848). La interfaz adopta un estilo **Corporativo / Moderno de Precisión Agronómica**: fondos blancos y neutros minerales muy limpios, tipografía negra obsidiana de alto contraste y acentos verde bosque y clorofila reservados exclusivamente para estados productivos, cumplimiento normativo y acciones primarias.

El público objetivo —administradores de finca, auditores orgánicos, técnicos agrónomos de campo y operadores de biofábrica— necesita leer lotes, estratos verticales, curvas de fermentación y trazabilidad de insumos sin fatiga visual ni ruido decorativo.

## Colors

La paleta parte del verde bosque profundo (`#005D42`) y verde hoja viva (`#006E2D`) sobre superficies blanco mineral (`#FFFFFF` y `#F8FAF6`) con tinta negro obsidiana (`#191C1A`). El color nunca se usa de forma decorativa: el verde primario guía acciones clave y cumplimiento; el verde secundario señala procesos biológicos activos; el rojo error (`#BA1A1A`) se reserva para alertas fitosanitarias o brechas de auditoría; y el ámbar (`#9A5B00`) indica lotes en maduración o en espera.

```yaml
colors:
  warning: "#9A5B00"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  ink-obsidian: "#0A0D0B"
  light:
    primary: "#005D42"
    on-primary: "#FFFFFF"
    primary-container: "#047857"
    on-primary-container: "#9FFDD3"
    secondary: "#006E2D"
    on-secondary: "#FFFFFF"
    secondary-container: "#7CF994"
    on-secondary-container: "#007230"
    tertiary: "#863933"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A45049"
    on-tertiary-container: "#FFE4E0"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8FAF6"
    on-background: "#191C1A"
    surface: "#F8FAF6"
    surface-dim: "#D9DBD7"
    surface-bright: "#F8FAF6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F4F0"
    surface-container: "#EDEEEA"
    surface-container-high: "#E7E9E5"
    surface-container-highest: "#E1E3DF"
    on-surface: "#191C1A"
    surface-variant: "#D9E5DD"
    on-surface-variant: "#3E4943"
    outline: "#6E7A73"
    outline-variant: "#BDC9C1"
    inverse-surface: "#2E312F"
    inverse-on-surface: "#F0F1ED"
    inverse-primary: "#7BD8B1"
  dark:
    primary: "#7BD8B1"
    on-primary: "#003827"
    primary-container: "#047857"
    on-primary-container: "#9FFDD3"
    secondary: "#62DF7D"
    on-secondary: "#003914"
    secondary-container: "#1CA64D"
    on-secondary-container: "#00250B"
    tertiary: "#FFB4AC"
    on-tertiary: "#5B1916"
    tertiary-container: "#A45049"
    on-tertiary-container: "#FFE4E0"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111412"
    on-background: "#E1E3DF"
    surface: "#111412"
    surface-dim: "#111412"
    surface-bright: "#373A37"
    surface-container-lowest: "#0C0F0D"
    surface-container-low: "#191C1A"
    surface-container: "#1D201E"
    surface-container-high: "#282B28"
    surface-container-highest: "#323533"
    on-surface: "#E1E3DF"
    surface-variant: "#3E4943"
    on-surface-variant: "#BDC9C1"
    outline: "#88938C"
    outline-variant: "#3E4943"
    inverse-surface: "#E1E3DF"
    inverse-on-surface: "#2E312F"
    inverse-primary: "#006C4E"
```

## Typography

Se utiliza una tríada tipográfica de alta legibilidad técnica: **Manrope** para titulares y métricas de impacto, **Source Sans 3** para lectura continua y tablas operativas, y **Source Code Pro** para códigos de lote (`MM-2026-041`), coordenadas de parcela, mediciones de pH/NPK y hashes de auditoría. Todas las cifras métricas usan `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Source Sans 3"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Source Sans 3"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Source Sans 3"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Source Sans 3"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Source Sans 3"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Source Sans 3"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

En escritorio (`1280px+`), la plataforma usa una retícula fluida de **12 columnas** con barra lateral izquierda colapsable (`240px` expandida, `72px` colapsada) y área de trabajo principal con ancho máximo contenido de `1440px`. En tablet (`768px`) y móvil (`390px`), la barra lateral pasa a menú deslizable y las tarjetas se apilan en 1 o 2 columnas. La escala base de espaciado es de `4px` con ritmo equilibrado (`24px` entre bloques, `16px–20px` de relleno interno en tarjetas).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Se emplean **capas tonales y bordes sutiles** (`1px` en `outline-variant`) sobre un fondo `surface` (`#F8FAF6`), elevando las tarjetas principales a `surface-container-lowest` (`#FFFFFF`) para crear separación nítida sin sombras pesadas. Solo los menús desplegables, paneles laterales superpuestos y modales usan una sombra ambiental muy difusa (`0 8px 24px rgba(10, 13, 11, 0.08)`).

## Shapes

Lenguaje **Suave Estructurado**: esquinas redondeadas moderadas que transmiten rigor técnico sin frialdad. Tarjetas y contenedores de datos usan `12px`, botones e inputs usan `8px`, insignias de lote y etiquetas técnicas usan `6px`, y píldoras de estado o filtros usan radio completo (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son rápidas y discretas: cambios de estado en botones, filas y pestañas responden en `120ms`, mientras que la apertura de paneles de detalle y modales toma `220ms` con desaceleración suave. Ningún elemento anima de forma continua ni decorativa, y se respeta `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tono**: Preciso, técnico-agroecológico, sereno y auditable. Evita hipérboles comerciales o jerga genérica de software.
- **Capitalización**: Oración estándar en español (*sentence case*) para títulos, encabezados de tabla, botones y etiquetas (`Registrar aplicación en campo`, `Lotes de MM activos`).
- **Terminología fija**: Usar siempre *estrato* (Dosel, Medio, Sotobosque, Cobertura), *lote de bioinsumo (batch)*, *Microorganismos de Montaña (MM)*, *parcela Skönwak* y *bitácora de campo*.
- **Acciones con verbo**: Todo botón nombra la acción concreta (`Exportar dossier UE/USDA`, `Registrar cosecha`, `Validar fermentación`).
- **Cifras y unidades**: Formato métrico estándar (`ha`, `L`, `kg/ha`, `°C`, `pH`, `₡` o `USD/ha`) con separación de miles y decimales consistente.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
