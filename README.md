# Calculadora de Stacking — Total Battle

App web (HTML + JS vanilla + Tailwind CDN) que optimiza la composición de ejército (Liderazgo + Dominio) para atacar monstruos en Total Battle.

## ¿Qué hace?

Calcula cantidades de tropas T8/T9, catapultas C8/C9 (opcional) y monstruos M7/M8/M9 para que mueran en el orden correcto: las más débiles primero, las más fuertes al final. Usa búsqueda binaria + cascada de salud estricta.

## Inputs

- **Liderazgo** y **Dominio** (obligatorios)
- **Bonus salud tropas normales (%)** — G8/G9/S8/S9 a pie y caballo
- **Bonus salud monstruos (%)** — M7/M8/M9 + voladoras S8/S9
- **Módulo catapultas** (opcional): toggle + checkboxes C8/C9 + **Bonus catapultas (%)**

Los bonus son configurables (varían con investigaciones) y se persisten en `localStorage`.

## Uso

1. Abrí `index.html` (o la URL de GitHub Pages).
2. Cargá Liderazgo, Dominio y los bonus.
3. (Opcional) Activá catapultas y elegí escenario (C8, C9 o ambos).
4. Clic en "Calcular Ejército".
5. Copiá los resultados en texto con el botón "Copiar al portapapeles".

## Orden de muerte

- Sin catapultas: `S8 → G8 → S9 → G9 → M7 → M8 → M9`
- Con catapultas: `C8 → C9 → S8 → G8 → S9 → G9 → M7 → M8 → M9` (según escenario)

## Estructura

- `index.html` — UI
- `app.js` — lógica de cálculo + renderizado
- `PROYECTO.md` — contexto técnico completo
- `PROGRESO.md` — handoff con casos de prueba

## Despliegue

GitHub Pages desde branch `main`, carpeta raíz. Sin build.

## Notas

- Todo en múltiplos de 10.
- Bonus configurables, persistidos.
- Con catapultas activas, el Liderazgo usado baja respecto a v2.0 (costo esperado para forzar orden).
