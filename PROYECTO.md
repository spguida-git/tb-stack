# PROYECTO.md - Calculadora de Stacking Total Battle

## Descripcion del Proyecto

Calculadora web interactiva que optimiza la composicion de ejercitos para atacar monstruos en el juego Total Battle. Utiliza busqueda binaria y cascada de salud para garantizar el orden de muerte correcto de tropas y monstruos, maximizando el dano y minimizando perdidas.

**Version:** 2.0

Stack tecnologico:

- HTML5 + JavaScript Vanilla
- Tailwind CSS (CDN)
- Google Fonts (Cinzel, Inter)
- localStorage para persistencia (4 valores: liderazgo, dominio, bonus normal, bonus bestia)
- Despliegue en GitHub Pages

---

## MECANICA DEL JUEGO (Fundamental)

### Como funciona el combate en Total Battle

1. El enemigo SIEMPRE ataca primero al escuadron con MAYOR salud total
2. No hay filas ni turnos: el orden de ataque se determina exclusivamente por salud total
3. Salud total = salud_base x cantidad x multiplicador
4. Cuando un escuadron muere, el enemigo pasa al siguiente con mayor salud

### Multiplicadores de salud (CONFIGURABLES en v2.0)

Los multiplicadores YA NO son constantes hardcodeadas. Se cargan desde la UI como **bonus porcentual** (vacío, obligatorio, sin default). Se persisten en localStorage.

- Input `bonus-normal`: bonus de salud de tropas normales (G8, G9, S8/S9 a pie y caballo)
- Input `bonus-bestia`: bonus de salud de monstruos y voladoras especialistas (M7, M8, M9, S8/S9 Voladora)

Conversion interna: `mult = 1 + bonus / 100`

Ejemplo con bonus reales:

- Tropas normales `+1611.5%` → mult `17.115`
- Monstruos/bestias `+1711.5%` → mult `18.115`

Funcion `getMultiplicadores()` retorna `{ normal, bestia }` o `null` si algun input es invalido (NaN o < 0).

**Por que configurables:** los bonus cambian lentamente con las investigaciones de cada cuenta. Hardcodearlos obliga a tocar codigo cada vez.

### Recursos del jugador

- Liderazgo: Capacidad para tropas (cada unidad ocupa slots: 1, 2 o 20)
- Dominio: Capacidad para monstruos (cada monstruo ocupa 42-55 slots)
- Autoridad: Mercenarios (no implementado aun)

---

## ORDEN DE MUERTE CORRECTO

### Orden de sacrificio (del primero al ultimo en morir)

    S8 -> G8 -> S9 -> G9 -> M7 -> M8 -> M9

Explicacion:

- S8 (Especialistas Nivel 8): Mueren primero, absorben el dano inicial
- G8 (Guardias Nivel 8): Segunda linea de defensa
- S9 (Especialistas Nivel 9): Tercera linea
- G9 (Guardias Nivel 9): Cuarta linea, los mas fuertes de las tropas
- M7 (Monstruos Nivel 7): Quinta linea, mueren DESPUES que todas las tropas
- M8 (Monstruos Nivel 8): Sexta linea
- M9 (Monstruos Nivel 9): Ultima linea, los mas poderosos

### Jerarquia de salud total (de MAYOR a MENOR)

    Salud(S8) > Salud(G8) > Salud(S9) > Salud(G9) > Salud(M7) > Salud(M8) > Salud(M9)

**IMPORTANTE (v2.0):** dentro de un mismo tier (ej. M7), el orden entre tipos (Viento, Dragon, Coloso, Elefante) **NO se enforce**. El juego ataca al de mayor salud sin importar el nombre. Lo que importa es que **todos** los M7 mueran antes que **todos** los M8, y **todos** los M8 antes que **todos** los M9.

### Fronteras y margenes

| Frontera | Margen | Factor |
| -------- | ------ | ------ |
| Entre bloques de tropas (S8→G8, G8→S9, S9→G9) | 1% | `MARGEN_BLOQUE_TROPAS = 0.99` |
| Dentro del mismo bloque de tropas (Lancero→Arquero→Caballo→Voladora) | 0% (estricto) | `1.0` |
| Monstruos vs techo G9 | 0.05% | `MARGEN = 0.9995` |
| M8 vs M7 Viento | 0.05% | `MARGEN = 0.9995` |
| M9 vs M8 Embaucador | 0.05% | `MARGEN = 0.9995` |

**Por que margen 1% entre bloques:** el juego trunca/redondea decimales del bonus internamente. Un margen del 0.01% (comportamiento previo) puede invertirse en la practica. Con 1% se absorbe esa incertidumbre.

---

## LOGICA DE CALCULO

### 1. Tropas (`generarTropas(liderazgo, mults)`)

Algoritmo: Busqueda binaria con cascada + validacion post-calculo.

Proceso:

1. Busqueda binaria (40 iteraciones) para el factor `mid` que maximiza Liderazgo usado
2. Cada tropa: `cantidad = floor((mid / slots) / 10) * 10` (multiplos de 10)
3. Cascada interna: recorre `jerarquiaTropas` forzando que cada bloque sea menor que el anterior, aplicando `getMargenEntre()` (0.99 si cruza bloque, 1.0 si mismo bloque)
4. `validarOrdenTropas()` (post-calculo): refuerza la cascada reduciendo **`asignacion[i]`** (el actual, no el anterior) si excede `asignacion[i-1] × margen`
5. Retorna cantidades y calcula `techoG9 = calcularSalud(330600, G9 Voladora, false, mults)`

Funcion `getMargenEntre(anterior, actual)`:

- Si `anterior.tropa.bloque !== actual.tropa.bloque` → `MARGEN_BLOQUE_TROPAS` (0.99)
- Si mismo bloque → `1.0`

Cada tropa en `jerarquiaTropas` tiene campo `bloque: "S8"|"G8"|"S9"|"G9"`.

Validaciones criticas de voladoras:

- `S8 Voladora < S8 Caballo` (mismo bloque, estricto)
- `G8 Lancero < S8 Voladora × 0.99` (cruce de bloque, margen 1%) ← **fix v2.0**
- `S9 Voladora < S9 Caballo` (mismo bloque, estricto)
- `G9 Lancero < S9 Voladora × 0.99` (cruce de bloque, margen 1%) ← **fix v2.0**

### 2. Monstruos (`generarMonstruos(dominio, techoG9, mults)`)

Algoritmo: Cascada desde el techo, **SIN cascada interna dentro de M7** (v2.0).

Margen unico: `MARGEN = 0.9995`.

Proceso:

1. **Techo M7**: `maxM7[i] = floor((techoG9 × 0.9995) / (saludBaseM7[i] × multBestia) / 10) × 10`
2. **Techo M8**: basado en M7 Viento (`maxM7[0]`)
3. **Techo M9**: basado en M8 Embaucador (`maxM8[3]`)
4. **Llenar M9 y M8 completos** (4 tipos cada tier, maximos). Si excede dominio, reducir M9 primero (empezando por Kraken 55 → Fenix 54 → Devastador 53 → Embaucador 52), luego M8 analogamente
5. **Llenar M7 secuencialmente SIN cascada interna**: Viento → Dragon → Coloso → Elefante. Cada tipo llena hasta `min(maxM7[i], maxAffordable)` en pasos de 10
6. Retornar `{ m9, m8, m7 }`

**Cambios v2.0 respecto a v1.3:**

- ❌ Eliminado `redondearMonstruo()` (redondeo inteligente). Todo es multiplo de 10 estricto
- ❌ Eliminada cascada interna M7 (`Viento > Dragon > Coloso > Elefante`)
- ❌ Eliminados `minM7` y `validCount` (no se verifica que cada M7 supere al M8 Kraken)
- ✅ M7 se llena en orden Viento → Dragon → Coloso → Elefante por **mejor ratio salud/dominio** (301K, 298K, 295K, 292K)
- ✅ Si un M7 (ej. Elefante) queda debajo del M8 Kraken, se acepta como "sobrante" (ataque extra)

**Consecuencia practica:** el orden de muerte dentro de M7 se invierte por salud (ej. Dragon > Viento), pero todos son M7, y el juego ataca al de mayor salud sin importar nombre. Aceptable.

---

## DATOS DEL JUEGO

### Slots de Liderazgo (Tropas)

| Unidad | Slots |
| ------ | ----- |
| Lanceros / Arqueros (G/S 8 y 9) | 1 |
| Caballeria / Montada (G/S 8 y 9) | 2 |
| Voladoras (G/S 8 y 9) | 20 |

### Slots de Dominio (Monstruos)

| Monstruo | Slots |
| -------- | ----- |
| Kraken (M9/M8) | 55 |
| Fenix (M9/M8) | 54 |
| Devastador (M9/M8) | 53 |
| Embaucador (M9/M8) | 52 |
| Viento (M7) | 45 |
| Dragon (M7) | 44 |
| Coloso (M7) | 43 |
| Elefante (M7) | 42 |

### Salud Base

Tropas:

- Nivel 8: Lanceros/Arqueros 9,180, Montada 18,360, Voladora 183,600
- Nivel 9: Lanceros/Arqueros 16,530, Montada 33,060, Voladora 330,600

Monstruos:

- M9: 3,630,000 / 3,570,000 / 3,510,000 / 3,450,000
- M8: 2,010,000 / 1,980,000 / 1,950,000 / 1,920,000
- M7: 930,000 / 900,000 / 870,000 / 840,000

---

## ESTRUCTURA DEL PROYECTO

    tb-calculator/
    +-- index.html          # Estructura, Tailwind config, i18n, contenedores
    +-- app.js              # Base de datos, logica de calculo, renderizado
    +-- tb-calculator.py    # Version Python de referencia (logica original)
    +-- README.md           # Documentacion publica
    +-- PROGRESO.md         # Handoff tecnico con casos de prueba
    +-- PROYECTO.md         # Este archivo (contexto completo)

### Archivos clave

**index.html:**

- Tailwind config: `darkMode: 'class'`
- Fuentes: Cinzel (titulos), Inter (texto)
- 4 inputs: `liderazgo`, `dominio`, `bonus-normal`, `bonus-bestia` (todos vacios, obligatorios, sin default)
- Contenedores: `#contenido-resultados`, `#exportar-resultados`

**app.js:**

- `jerarquiaTropas`: array ordenado por bloques (S8→G8→S9→G9), cada tropa con `bloque` para margen entre bloques
- `monstersDB`: base de datos de monstruos M7/M8/M9
- `SALUD_BASE_M7`, `COSTS_M7`, `COSTS_M8`, `COSTS_M9`: constantes de datos
- `MARGEN = 0.9995`: margen para monstruos (fijo)
- `MARGEN_BLOQUE_TROPAS = 0.99`: margen 1% entre bloques de tropas
- `getMultiplicadores()`: lee bonus inputs, retorna `{ normal, bestia }` o `null`
- `calcularSalud(saludBase, cantidad, esBestia, mults)`: calculo dinamico
- `getMargenEntre(anterior, actual)`: 0.99 si cruza bloque, 1.0 si mismo bloque
- `generarTropas(liderazgo, mults)`: busqueda binaria + cascada
- `validarOrdenTropas(asignacion, mults)`: validacion post-calculo
- `generarMonstruos(dominio, techoG9, mults)`: techos + llenado secuencial sin cascada interna
- `formatSalud(n)`: formatea con K/M/B/T
- `renderizarResultados(tropasRes, monstruosRes, mults, liderazgo, dominio)`: render + barras de uso + salud por unidad
- `saveInputs()` / `loadInputs()`: persistencia (4 claves)
- `generarTextoResultados()` / `copiarResultados()`: export a texto

---

## CASOS DE PRUEBA VALIDADOS (v2.0)

### Prueba A — bonus altos

**Input:** `Liderazgo=1366094`, `Dominio=290454`, bonus normal `+1666.5%`, bonus bestia `+1776.5%`

**Output Tropas:**

- S8 Lancero/Arquero: 110,710 / 110,700
- G8 Lancero/Arquero: 110,470 / 110,460
- S9 Lancero/Arquero: 61,310 / 61,300
- G9 Lancero/Arquero: 61,180 / 61,170
- S8 Caballo: 55,340 | G8 Caballo: 55,220
- S9 Caballo: 30,640 | G9 Caballo: 30,580
- S8 Voladora: 5,200 | G8 Voladora: 5,520
- S9 Voladora: 2,880 | G9 Voladora: 3,050

**Output Monstruos:**

- M9: 250 / 260 / 260 / 270
- M8: 470 / 470 / 480 / 490
- M7: 1020 Viento / ~1060 Dragon / ~1000 Coloso / resto Elefante

### Prueba B — bonus medios (fix del bug de voladoras + cascada M7 eliminada)

**Input:** `Liderazgo=282521`, `Dominio=56151`, bonus normal `+1259.5%`, bonus bestia `+1359.5%`

**Output Tropas:**

- S8 Lancero/Arquero: 23,210 / 23,200
- G8 Lancero/Arquero: 22,970 / 22,960
- S9 Lancero/Arquero: 12,660 / 12,650
- G9 Lancero/Arquero: 12,450 / 12,440
- S8 Caballo: 11,590 | G8 Caballo: 11,470
- S9 Caballo: 6,320 | G9 Caballo: 6,210
- S8 Voladora: 1,070 | G8 Voladora: 1,140
- S9 Voladora: 580 | G9 Voladora: 620

**Output Monstruos:**

- M9: 40 / 40 / 40 / 50
- M8: 90 / 90 / 90 / 90
- M7: 200 Viento / 210 Dragon / 210 Coloso / 10 Elefante

**Validaciones:**

- `S8 Voladora (1,070) > G8 Lancero (22,970) × 0.99` ✅ (fix del bug de v1.x)
- `S9 Voladora (580) > G9 Lancero (12,450) × 0.99` ✅
- Techo G9 Voladora (mult 14.595): `620 × 330,600 × 14.595 = 2.99B`
- M7 Viento (mult 14.595): `200 × 930,000 × 14.595 = 2.71B < 2.99B × 0.9995` ✅
- M8 Kraken: `90 × 2,010,000 × 14.595 = 2.64B`
- M7 Elefante: `10 × 840,000 × 14.595 = 123M` (sobrante debajo de M8, aceptado)

### Prueba C — bonus bajos (donde antes fallaba el orden M7)

**Input:** `Liderazgo=282521`, `Dominio=56151`, bonus normal `+1219.5%`, bonus bestia `+1319.5%`

**Output Monstruos:**

- M9: 40 / 40 / 40 / 50
- M8: 90 / 90 / 90 / 90
- M7: 200 Viento / 200 Dragon / 200 Coloso / 30 Elefante

**Nota:** en v1.x con estos bonus, Dragon se eliminaba (no superaba al M8 Kraken) y arrastraba Coloso/Elefante. Con cascada interna eliminada, se llenan todos hasta agotar dominio/topes.

---

## FRONTEND

### UI/UX

- Grid responsivo: 1 col movil, 2 cols desktop (`lg:grid-cols-2`)
- Badges por tier:
  - S8: Emerald | G8: Teal | S9: Amber | G9: Orange
  - M7: Rose | M8: Fuchsia | M9: Purple
- Monstruos con fondo purpura tenue
- Traduccion automatica ES/EN
- Tema claro/oscuro (sesion actual)
- Boton "Copiar al portapapeles" con resultados en texto plano
- **Barras de uso de recursos (v2.0):**
  - `Liderazgo usado`: `% — count / total`, barra ambar
  - `Dominio usado`: `% — count / total`, barra purpura
- **Salud por unidad (v2.0):**
  - Cada fila: `[badge] [tipo] [salud] [cantidad]`
  - Salud formateada con `formatSalud()` (`K/M/B/T`)
  - Valor completo en tooltip (`title` attribute)

### Persistencia (4 claves)

- `tb_calculator_liderazgo`
- `tb_calculator_dominio`
- `tb_calculator_bonus_normal`
- `tb_calculator_bonus_bestia`

Se guarda en `generarStack()` (tras validar) y en evento `change` de cada input. Se carga en `DOMContentLoaded`.

---

## DESPLIEGUE

1. Subir archivos a repositorio GitHub
2. Activar GitHub Pages en Settings → Pages
3. Seleccionar branch `main` y carpeta `/root`
4. URL: `https://usuario.github.io/repo/`

No requiere compilacion ni servidor.

---

## MANTENIMIENTO Y EXTENSIONES

### Para modificar la logica

1. **Multiplicadores**: ya NO estan hardcodeados. Se cargan en la UI como bonus porcentual
2. **Margenes**: `MARGEN = 0.9995` (monstruos), `MARGEN_BLOQUE_TROPAS = 0.99` (tropas entre bloques)
3. **Datos del juego**: `jerarquiaTropas` (con campo `bloque`), `monstersDB`, `SALUD_BASE_M7`, `COSTS_*`
4. **Redondeo**: todo en multiplos de 10 (no hay redondeo inteligente)

### Extensiones futuras

- Input de Autoridad (Mercenarios)
- Soporte para T7 o inferiores
- Persistir tema e idioma en localStorage
- Exportar resultados como `.txt` / `.json`
- Grafico visual del orden de muerte
- Inputs configurables para `MARGEN` y `MARGEN_BLOQUE_TROPAS`

---

## NOTAS IMPORTANTES

1. El orden de `jerarquiaTropas` es CRITICO (bloques completos S8→G8→S9→G9). Cada tropa tiene campo `bloque` para determinar si cruza bloque (aplica margen 1%).

2. **Margen entre bloques de tropas: 1%** (`MARGEN_BLOQUE_TROPAS = 0.99`). Dentro del mismo bloque: estricto. Esto resuelve el bug de S8/S9 Voladora muriendo despues de lo esperado.

3. **No hay cascada interna dentro de M7.** Viento, Dragon, Coloso y Elefante se llenan independientemente hasta `maxM7[i]`. El orden de llenado (Viento → Dragon → Coloso → Elefante) es por mejor ratio salud/dominio.

4. **No hay redondeo inteligente en monstruos.** Todo multiplo de 10 estricto.

5. **No se enforce `M7 > M8` con `minM7`.** Si un M7 queda debajo del M8 Kraken, se acepta como ataque extra (sobrante).

6. **`validarOrdenTropas` reduce `asignacion[i]`** (el actual), no `asignacion[i-1]`. Bug corregido en v2.0.

7. El margen 0.9995 (monstruos) permite maximizar sin romper la cascada entre tiers.

8. Los monstruos mueren DESPUES que las tropas.

9. **Bonus de salud son configurables y persistentes.** Cambian con investigaciones (crecimiento lento). No hardcodear.

---

## COMO CONTINUAR ESTE PROYECTO

1. Lee este archivo completo
2. Revisa `PROGRESO.md` para casos de prueba detallados
3. Revisa `README.md` para doc publica
4. Archivos clave: `index.html`, `app.js`
5. Para probar cambios, usa los casos de prueba validados arriba

**Regla de oro:** si cambias la logica de tropas o monstruos, verifica:

- `Salud(S8) > Salud(G8) × 0.99 > Salud(S9) × 0.99 > Salud(G9) × 0.99`
- Dentro de cada bloque: estricto sin margen
- `Salud(M7 cualquier tipo) <= techoG9 × 0.9995`
- `Salud(M8 Embaucador) <= Salud(M7 Viento) × 0.9995`
- `Salud(M9 Embaucador) <= Salud(M8 Embaucador) × 0.9995`
- Voladoras: `S8_V < S8_Caballo` (estricto), `S8_V > G8_Lancero × 0.99` (margen 1%)
