# 📋 Documento de Progreso y Contexto Tecnico

> Handoff para continuar el desarrollo en nueva conversacion sin perder contexto.

## 🎯 Estado Actual del Proyecto

**Version:** 2.0 (multiplicadores configurables, multiplos de 10 estrictos, cascada M7 eliminada, cascada de tropas estricta, validacion post-calculo de tropas, barras de uso y salud por unidad).

**Estado:** funcional y validado en juego real. Stack de referencia:

- Liderazgo 282521 | Dominio 56151 | Bonus +1219.5% / +1319.5%
- Orden de muerte perfecto, ~99% Liderazgo usado, ~99% Dominio usado

**Archivos en el repo:**

- `index.html`: estructura, Tailwind config (`darkMode: 'class'`), fuentes, i18n. 4 inputs sin `value` hardcodeado
- `app.js`: base de datos, logica de calculo, persistencia, renderizado, exportacion
- `.gitignore`: OS, editores, Node
- `README.md` / `PROGRESO.md` / `PROYECTO.md`: documentacion

## 🧮 Datos del Juego (hardcoded en `app.js`)

### Multiplicadores — CONFIGURABLES

**NO son constantes hardcodeadas.** Se cargan como bonus porcentual:

- Input `bonus-normal` → tropas normales (G8, G9, S8/S9 a pie y caballo)
- Input `bonus-bestia` → monstruos y voladoras especialistas (M7, M8, M9, S8/S9 Voladora)

Conversion interna: `mult = 1 + bonus / 100`

Ejemplos: `+1611.5%` normal → `17.115`; `+1711.5%` bestia → `18.115`

`getMultiplicadores()` retorna `{ normal, bestia }` o `null` si invalido.

**Deuda tecnica (pendiente):** renombrar `bonusBestia` → `bonusMonstruos` (input, localStorage, i18n, docs).

### Slots

**Liderazgo (tropas):**

- Lanceros / Arqueros (G/S 8 y 9): `1`
- Caballeria / Montada (G/S 8 y 9): `2`
- Voladoras (G/S 8 y 9): `20`

**Dominio (monstruos):**

- M9 y M8: Kraken `55`, Fenix `54`, Devastador `53`, Embaucador `52`
- M7: Viento `45`, Dragon `44`, Coloso `43`, Elefante `42`

### Salud Base

**Nivel 8:**

- G/S Lanceros y Arqueros: `9180`
- Montada: `18360`
- Voladora: `183600`

**Nivel 9:**

- G/S Lanceros y Arqueros: `16530`
- Montada: `33060`
- Voladora: `330600`

**Monstruos:**

| Tier | Salud Base |
| --- | --- |
| M9 | `3630000 / 3570000 / 3510000 / 3450000` |
| M8 | `2010000 / 1980000 / 1950000 / 1920000` |
| M7 | `930000 / 900000 / 870000 / 840000` |

## ⚙️ Logica de Algoritmos

### 1. Tropas (`generarTropas(liderazgo, mults)`)

**Orden de `jerarquiaTropas` (CRITICO):** bloques completos (S8 → G8 → S9 → G9). Dentro de cada bloque: Lancero → Arquero → Caballo → Voladora.

**Cada tropa:** `{ nombre, saludBase, slots, esBestia }`.

- `esBestia: true` → usa `mults.bestia` (S8/S9 Voladora)
- `esBestia: false` → usa `mults.normal` (resto)

**Busqueda binaria (40 iteraciones)** → factor `mid` que maximiza Liderazgo usado.

**Redondeo:** multiplos de 10 (`Math.floor((mid / slots) / 10) * 10`).

**Cascada de Salud:** recorre jerarquia. Cada bloque debe ser **estrictamente menor** que el anterior (`>=` para reducir). **Sin margen.**

**Validacion post-calculo (`validarOrdenTropas`):** refuerza la cascada reduciendo **`asignacion[i-1]`** (el anterior) si `salud[i] >= salud[i-1]`. En practica es no-op (la cascada ya garantiza el orden).

**Retorno:** diccionario + `techoG9` (salud real de G9 Voladora) para monstruos.

### 2. Monstruos (`generarMonstruos(dominio, techoG9, mults)`)

**Margen unico:** `MARGEN = 0.9995`.

**Cascada entre tiers:**

1. `maxM7[i] = floor((techoG9 × 0.9995) / (saludBaseM7[i] × multBestia) / 10) × 10`
2. `maxM8[i]` basado en `maxM7[0]` (Viento)
3. `maxM9[i]` basado en `maxM8[3]` (Embaucador)

**Llenado:**

- M9 y M8: completos, maximos (4 tipos cada tier). Si excede dominio, reducir M9 primero (Kraken → Fenix → Devastador → Embaucador), luego M8 analogamente, en pasos de 10
- M7: secuencial Viento → Dragon → Coloso → Elefante. Cada tipo llena `min(maxM7[i], maxAffordable)` en pasos de 10. **Orden por mejor ratio salud/dominio**

**Sin:**

- `redondearMonstruo()` (redondeo inteligente)
- Cascada interna `Viento > Dragon > Coloso > Elefante`
- `minM7` (no se verifica M7 > M8 Kraken)
- `validCount`

**Aceptado:** un M7 debajo del M8 Kraken (ej. Elefante) se acepta como **sobrante** (ataque extra).

### 3. Persistencia de Inputs (`localStorage`)

**Claves (4):**

- `tb_calculator_liderazgo`
- `tb_calculator_dominio`
- `tb_calculator_bonus_normal`
- `tb_calculator_bonus_bestia`

**`saveInputs()`:** guarda los 4 valores, en `try/catch`.
**`loadInputs()`:** lee los 4 valores y los inyecta en inputs. Si no existen, inputs vacios.

**Cuando se guarda:** `generarStack()` (tras validar) + evento `change` de cada input.
**Cuando se carga:** `DOMContentLoaded`.

## ✅ Casos de Prueba Validados

### Prueba de referencia (excelente en juego real)

**Input:** `Liderazgo=282521`, `Dominio=56151`, bonus normal `+1219.5%`, bonus bestia `+1319.5%`

**Output Tropas:**

- S8 Lan/Arq: 23,250 / 23,240 | G8: 23,020 / 23,010
- S9: 12,660 / 12,650 | G9: 12,470 / 12,460
- S8/G8 Caballo: 11,610 / 11,500 | S9/G9 Caballo: 6,320 / 6,220
- S8/G8 Voladora: 1,070 / 1,140 | S9/G9 Voladora: 580 / 620

**Output Monstruos:**

- M9: 40 / 40 / 40 / 50
- M8: 90 / 90 / 90 / 90
- M7: 200 Viento / 210 Dragon / 210 Coloso / 10 Elefante

**Validacion:** orden de muerte perfecto, ~99% Liderazgo usado, ~99% Dominio usado.

### Prueba con bonus altos

**Input:** `Liderazgo=1366094`, `Dominio=290454`, bonus normal `+1666.5%`, bonus bestia `+1776.5%`

**Output Tropas:**

- S8 Lan/Arq: 110,710 / 110,700 | G8: 110,470 / 110,460
- S9: 61,310 / 61,300 | G9: 61,180 / 61,170
- S8/G8 Caballo: 55,340 / 55,220 | S9/G9 Caballo: 30,640 / 30,580
- S8/G8 Voladora: 5,200 / 5,520 | S9/G9 Voladora: 2,880 / 3,050

**Output Monstruos:**

- M9: 250 / 260 / 260 / 270
- M8: 470 / 470 / 480 / 490
- M7: 1020 Viento / ~1060 Dragon / ~1000 Coloso / resto Elefante

## 🎨 Frontend UI/UX

- Renderizado dinamico en `#contenido-resultados` (`renderizarResultados`)
- Grid responsivo (`1 col` movil, `lg:grid-cols-2` desktop)
- Badges por tier (`getBadgeClass`): S8 Emerald | G8 Teal | S9 Amber | G9 Orange | M7 Rose | M8 Fuchsia | M9 Purple
- Monstruos con fondo purpura tenue
- Traduccion ES/EN (`traducirTexto`): Spearman, Archer, Cavalry, Flyer, Phoenix, Devastator, Enchanter, Wind, Colossus, Elephant
- `scrollIntoView` suave al calcular
- Selector de idioma (ES/EN) y tema claro/oscuro (sesion actual)
- Barras de uso de recursos: `% — count / total`, barra ambar (liderazgo) y purpura (dominio)
- Salud por unidad: `[badge] [tipo] [salud] [cantidad]`, formateada con `formatSalud()` (`K/M/B/T`), tooltip con valor completo
- Exportacion: boton "Copiar al portapapeles" + textarea con resultados en texto plano

## 🚀 Ideas Futuras

- Input de Autoridad (Mercenarios)
- Soporte para T7 o inferiores
- Persistir tema e idioma en `localStorage`
- Exportar resultados como `.txt` / `.json`
- Renombrar `bonusBestia` → `bonusMonstruos`
- Grafico visual del orden de muerte
- Modulo de catapultas C8/C9 (en evaluacion)

## ⚠️ Notas de la version 2.0

1. **Multiplicadores configurables:** bonus porcentual via UI, persistidos en localStorage. Ya no hay constantes hardcodeadas
2. **Multiplos de 10 estrictos en monstruos:** eliminado `redondearMonstruo`
3. **Cascada interna M7 eliminada:** Viento, Dragon, Coloso, Elefante se llenan independientemente
4. **Cascada de tropas estricta (sin margen):** comparacion `>` puro
5. **Validacion post-calculo de tropas:** `validarOrdenTropas` reduce `asignacion[i-1]` (defensivo, no-op)
6. **Barras de uso + salud por unidad** en UI
7. **4 claves de persistencia**
8. **Sin `minM7` ni `validCount`:** M7 debajo de M8 Kraken se acepta como sobrante
