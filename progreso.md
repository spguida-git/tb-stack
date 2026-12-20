# 📋 Documento de Progreso y Contexto Técnico

> Este archivo sirve como handoff para continuar el desarrollo del proyecto en una nueva conversación sin perder el contexto.

## 🎯 Estado Actual del Proyecto

**Versión:** 1.3 (Funcional, corregida, con persistencia de inputs, redondeo inteligente de monstruos y cascada de salud optimizada).

**Archivos en el repo:**

- `index.html`: Estructura, Tailwind config (`darkMode: 'class'`), fuentes, textos i18n y contenedores. Inputs sin `value` hardcodeado (se rellenan vía `localStorage`).
- `app.js`: Base de datos de tropas/monstruos, lógica de cálculo, persistencia de inputs, renderizado dinámico del DOM y exportación de resultados a texto.
- `.gitignore`: Configurado para OS, editores y Node.
- `README.md` / `PROGRESO.md`: Documentación.

## 🧮 Constantes y Datos del Juego (Hardcoded en `app.js`)

### Multiplicadores de Salud (Investigaciones completadas)

- `MULT_GUARDIA_ESP_NORMAL = 12.96` (100% base + 1196% bono)
- `MULT_BESTIA_MONSTRUO = 13.96` (100% base + 1296% bono)

Aplica a: Todas las tropas S8/S9 Voladoras y todos los Monstruos (M7, M8, M9).

### Espacios (Slots)

**Liderazgo (Tropas):**

- Arqueros / Lanceros (G/S 8 y 9): `1`
- Caballería / Montada (G/S 8 y 9): `2`
- Voladoras (G/S 8 y 9): `20`

**Dominio (Monstruos):**

- M9 y M8: Kraken `55`, Fénix `54`, Devastador `53`, Embaucador `52` (Total por set = `214`)
- M7: Viento `45`, Dragón `44`, Coloso `43`, Elefante `42`

### Salud Base y Fuerza Base

**Nivel 8:**

- G/S Lanceros y Arqueros: `9180` (Fuerza `3060`)
- Montada: `18360` (`6120`)
- Voladora: `183600` (`61200`)

**Nivel 9:**

- G/S Lanceros y Arqueros: `16530` (`5510`)
- Montada: `33060` (`11020`)
- Voladora: `330600` (`110200`)

**Monstruos:**

| Tier | Salud Base |
|------|------------|
| M9 | `3630000 / 3570000 / 3510000 / 3450000` |
| M8 | `2010000 / 1980000 / 1950000 / 1920000` |
| M7 | `930000 / 900000 / 870000 / 840000` |

## ⚙️ Lógica de Algoritmos Implementada

### 1. Tropas (`generarTropas`)

**Orden de `jerarquiaTropas` (CRÍTICO):** Debe estar ordenada por bloques completos (`S8 → G8 → S9 → G9`, incluyendo caballos y voladoras dentro de cada bloque) para que la cascada de salud funcione correctamente. El orden visual en pantalla (`ordenVisualTropas`) es independiente y agrupa por tipo (Lanceros/Arqueros, Caballos, Voladoras).

**Búsqueda binaria (40 iteraciones):** Busca el factor de escala `mid` que maximiza el uso del Liderazgo sin superarlo.

**Redondeo:** Cantidades en múltiplos de 10 (`Math.floor((mid / slots) / 10) * 10`).

**Cascada de Salud:** Recorre la jerarquía forzando `S8 > G8 > S9 > G9`. Mientras la salud del bloque actual sea `>=` a la del anterior, resta 10 unidades al bloque actual.

**Retorno:** Devuelve un diccionario con las cantidades y calcula el `techoG9` (salud real de la G9 Voladora) para pasarlo a los monstruos.

### 2. Monstruos (`generarMonstruos`)

**Margen de cascada:** `MARGEN = 0.9995` (0.05% de diferencia entre bloques para maximizar unidades sin romper el orden de muerte).

**Cascada desde el Techo (`techoG9`):**

- `maxM7 = floor((techoG9 * MARGEN) / (saludBaseM7 * MULT_BESTIA_MONSTRUO))` (cada tipo de M7 con su máximo individual)
- `maxM8 = floor((maxM7[0] * 930000 * MULT_BESTIA_MONSTRUO * MARGEN) / (saludBaseM8 * MULT_BESTIA_MONSTRUO))` (cada tipo de M8 con su máximo individual, basado en M7 Viento)
- `maxM9 = floor((qM8[3] * 1920000 * MULT_BESTIA_MONSTRUO * MARGEN) / (saludBaseM9 * MULT_BESTIA_MONSTRUO))` (cada tipo de M9 con su máximo individual, basado en M8 Embaucador REAL después del redondeo)

**Redondeo Inteligente (NO múltiplos de 10 estrictos):**

Función `redondearMonstruo(cantidad)`:

- Si `cantidad % 10 >= 6`: mantiene el número tal cual (ej: 277, 56, 89, 126)
- Si `cantidad % 10 < 6`: redondea hacia abajo al múltiplo de 10 (ej: 275 → 270, 54 → 50, 83 → 80)

**Justificación del Redondeo Inteligente:**

El juego revive el 90% de las unidades caídas y redondea hacia abajo. Si enviás 277 monstruos y mueren todos, revivís 249 (perdés 28). Si enviaras 280, revivirías 252 (perdés 28). La pérdida es idéntica (28 unidades), pero mantener 277 te da más poder de ataque sin riesgo de superar el techo de salud. Si el cálculo da 275, redondeamos a 270 porque la diferencia de pérdida al revivir es mínima (5 unidades vs 28) y evitamos el riesgo de romper la cascada.

**Ajuste por Dominio:** Si `sum(qM9[i] * costs[i]) + sum(qM8[i] * costs[i]) > dominio`, reduce iterativamente M9/M8 empezando por el más caro.

**Llenado Secuencial de M7:**

1. Calcula la salud del bloque M8 Kraken REAL (`qM8[0] * 2010000 * MULT_BESTIA_MONSTRUO`).
2. Calcula el mínimo de unidades necesarias de cada M7 para superar la salud del M8 Kraken (`Math.ceil(saludM8Kraken / (saludBaseM7 * MULT_BESTIA_MONSTRUO))`).
3. Llena en orden: Viento → Dragón → Coloso → Elefante. Si el dominio no alcanza para completar el mínimo de un tipo, se queda con lo que alcance y los siguientes en 0.
4. El dominio sobrante se reparte de 1 en 1 respetando el techo de G9.
5. Aplica redondeo inteligente a cada tipo de M7.

### 3. Persistencia de Inputs (`localStorage`)

**Claves:**

- `tb_calculator_liderazgo`
- `tb_calculator_dominio`

**`saveInputs()`:** Guarda el valor actual de ambos inputs. Envuelto en `try/catch` para no romper la app si `localStorage` está bloqueado (modo incógnito, cookies bloqueadas, etc.).

**`loadInputs()`:** Lee ambos valores y los inyecta en los inputs. Si no existen (primera visita), los deja vacíos (por eso `index.html` ya no tiene `value` hardcodeado).

**Cuándo se guarda:**

- En `generarStack()`, después de la validación (no persiste valores inválidos como `0` o negativos).
- En el evento `change` de cada input (al perder foco tras editar).

**Cuándo se carga:**

- En `DOMContentLoaded`, antes de cualquier cálculo.

**Motivo de `localStorage` vs cookie:** Una cookie viaja en cada request (innecesario en app estática), tiene límite ~4 KB y requiere manejar `expires`/`path`. `localStorage` es el estándar para este caso.

## ✅ Casos de Prueba Validados

### Prueba 1 (Validada en Juego Real)

**Input:** `Liderazgo = 279667`, `Dominio = 54757`

**Output Tropas:**

- S8 Lan/Arq: 22,850 / 22,840 | G8 Lan/Arq: 22,620 / 22,610
- S9 Lan/Arq: 12,430 / 12,420 | G9 Lan/Arq: 12,270 / 12,260
- S8/G8 Caballo: 11,410 / 11,300 | S9/G9 Caballo: 6,200 / 6,120
- S8/G8 Voladora: 1,050 / 1,120 | S9/G9 Voladora: 570 / 610

**Output Monstruos:**

- M9: 49 Kraken, 50 Fénix, 50 Devastador, 50 Embaucador
- M8: 91 Kraken, 93 Fénix, 95 Devastador, 95 Embaucador
- M7: 197 Viento, 204 Dragón, 211 Coloso, 0 Elefante (aprox).

**Resultado en combate:** Orden de muerte respetado (M7 → M8 → M9 → Tropas S8/G8/S9/G9).

### Prueba 2 (Fix de bloques y orden estricto M8/M9)

**Input:** `Liderazgo = 811132`, `Dominio = 165537`

**Output Tropas:**

- S8 Lan/Arq: 65,950 / 65,940 | G8 Lan/Arq: 65,700 / 65,690
- S9 Lan/Arq: 36,430 / 36,420 | G9 Lan/Arq: 36,190 / 36,180
- S8/G8 Caballo: 32,960 / 32,840 | S9/G9 Caballo: 18,200 / 18,080
- S8/G8 Voladora: 3,050 / 3,280 | S9/G9 Voladora: 1,680 / 1,800

**Techo G9 Voladora:** `7,712,236,800`

**Output Monstruos** (tras fix de cascada y redondeo inteligente):

- M9: 140 Kraken, 142 Fénix, 144 Devastador, 146 Embaucador
- M8: 269 Kraken, 273 Fénix, 277 Devastador, 282 Embaucador
- M7: 582 Viento, 601 Dragón, 621 Coloso, 642 Elefante

**Resultado esperado en combate:** Todos los M7 → Todos los M8 → Todos los M9 (sin intercalados).

### Prueba 3 (Persistencia de Inputs — nueva en v1.2)

**Pasos:**

1. Abrir la app en una pestaña nueva (sin datos en `localStorage`). Los inputs deben aparecer vacíos.
2. Ingresar `Liderazgo = 279667`, `Dominio = 54757` y pulsar "Calcular".
3. Recargar la página (F5). Los inputs deben aparecer rellenos con esos valores.
4. Cambiar `Liderazgo` a `500000` y hacer clic fuera del input (blur). Recargar. Debe aparecer `500000`.
5. Borrar el contenido de `Dominio` y hacer blur. Recargar. `Dominio` debe aparecer vacío.
6. Ingresar valores inválidos (`0` o negativos) y pulsar "Calcular". Debe saltar el alert y no sobrescribir los valores guardados.
7. **Inspección opcional:** En DevTools → Application → Local Storage, deben verse las dos claves `tb_calculator_liderazgo` y `tb_calculator_dominio`.

### Prueba 4 (Redondeo Inteligente y Cascada Optimizada — v1.3)

**Input:** `Liderazgo = 384640`, `Dominio = 95360`

**Output Tropas:**

- S8 Lan/Arq: 31,470 / 31,460 | G8 Lan/Arq: 31,230 / 31,220
- S9 Lan/Arq: 17,210 / 17,200 | G9 Lan/Arq: 17,010 / 17,000
- S8/G8 Caballo: 15,720 / 15,600 | S9/G9 Caballo: 8,590 / 8,490
- S8/G8 Voladora: 1,450 / 1,550 | S9/G9 Voladora: 790 / 840

**Techo G9 Voladora:** `3,599,043,840`

**Output Monstruos** (con MARGEN = 0.9995 y redondeo inteligente):

- M9: 68 Kraken, 69 Fénix, 70 Devastador, 70 Embaucador
- M8: 128 Kraken, 130 Fénix, 130 Devastador, 130 Embaucador
- M7: 277 Viento, 286 Dragón, 296 Coloso, 306 Elefante

**Validación de cascada:**

- M7 Viento (277): 3,596,091,600 < 3,597,244,318 (G9 × 0.9995) ✅
- M8 Kraken (128): 3,592,888,320 < 3,594,293,554 (M7 Viento × 0.9995) ✅
- M9 Kraken (68): 3,444,758,400 < 3,482,673,792 (M8 Embaucador × 0.9995) ✅

**Dominio usado:** 91,957 / 95,360 (sobrante: 3,403)

## 🎨 Frontend UI/UX

- Renderizado dinámico vía JS en `#contenido-resultados` (`renderizarResultados`), sin `<pre>`.
- Grid responsivo (`1 col` móvil, `2 cols` desktop `lg:grid-cols-2`).
- Filas tipo tarjeta con badges de colores por tier (`getBadgeClass`):
  - S8: Emerald | G8: Teal | S9: Amber | G9: Orange
  - M7: Rose | M8: Fuchsia | M9: Purple
- Monstruos tienen fondo púrpura tenue para diferenciarse de tropas.
- Traducción automática de nombres al inglés (`traducirTexto`): Spearman, Archer, Cavalry, Flyer, Phoenix, Devastator, Enchanter, Wind, Colossus, Elephant.
- `scrollIntoView` suave al calcular.
- Selector de idioma (ES/EN) y tema claro/oscuro persistente en sesión (no persiste entre recargas — pendiente si se quiere).
- Inputs sin `value` hardcodeado: se rellenan al cargar desde `localStorage` vía `loadInputs()`.
- Persistencia de inputs: automática al hacer `change` en cualquier input y al pulsar "Calcular" con valores válidos.
- Exportación de resultados: Botón "Copiar al portapapeles" y área de texto con resultados en formato plano para compartir.

## 🚀 Ideas para Próximas Iteraciones (To-Do Futuro)

- **Input de Autoridad (Mercenarios):** Actualmente ignorado porque se compran, pero podría añadirse un módulo.
- **Soporte para otros niveles (T7 o inferiores):** Si el disclaimer se levanta en el futuro.
- **Inputs configurables de multiplicadores:** Por si una futura actualización del juego o investigación cambia los bonos (+1196% / +1296%).
- **Persistir tema e idioma:** Actualmente `currentLang` y la clase `dark` se resetean en cada recarga. Podría guardarse en `localStorage` igual que los inputs.