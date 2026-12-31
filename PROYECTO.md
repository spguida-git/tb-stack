# PROYECTO.md - Calculadora de Stacking Total Battle

## Descripcion del Proyecto

Calculadora web interactiva que optimiza la composicion de ejercitos para atacar monstruos en el juego Total Battle. Utiliza busqueda binaria y cascada de salud para garantizar el orden de muerte correcto de tropas y monstruos, maximizando el dano y minimizando perdidas.

**Version:** 2.0

**Estado:** funcional y validado en juego real. Stack de referencia:

- Liderazgo 282521 | Dominio 56151 | Bonus +1219.5% / +1319.5%
- Orden de muerte perfecto, ~99% Liderazgo usado, ~99% Dominio usado

Stack tecnologico:

- HTML5 + JavaScript Vanilla
- Tailwind CSS (CDN)
- Google Fonts (Cinzel, Inter)
- localStorage (4 claves)
- Despliegue en GitHub Pages

---

## MECANICA DEL JUEGO (Fundamental)

### Como funciona el combate en Total Battle

1. El enemigo SIEMPRE ataca primero al escuadron con MAYOR salud total
2. No hay filas ni turnos: el orden de ataque se determina exclusivamente por salud total
3. Salud total = salud_base x cantidad x multiplicador
4. Cuando un escuadron muere, el enemigo pasa al siguiente con mayor salud

### Multiplicadores de salud (CONFIGURABLES)

Los multiplicadores NO son constantes hardcodeadas. Se cargan desde la UI como **bonus porcentual** (vacio, obligatorio, sin default). Se persisten en localStorage.

- Input `bonus-normal` → tropas normales (G8, G9, S8/S9 a pie y caballo)
- Input `bonus-bestia` → monstruos y voladoras especialistas (M7, M8, M9, S8/S9 Voladora)

Conversion interna: `mult = 1 + bonus / 100`

Ejemplos reales:

- +1611.5% normal → 17.115
- +1711.5% bestia → 18.115

`getMultiplicadores()` retorna `{ normal, bestia }` o `null` si algun input es NaN o < 0.

**Deuda tecnica (pendiente):** renombrar `bonus-bestia` / `bonusBestia` / `BONUS_BESTIA` a `bonus-monstruos` / `bonusMonstruos` / `BONUS_MONSTRUOS` (input, claves localStorage, labels i18n, docs).

### Recursos del jugador

- Liderazgo: capacidad para tropas (slots por unidad: 1, 2 o 20)
- Dominio: capacidad para monstruos (slots por monstruo: 42-55)
- Autoridad: mercenarios (no implementado)

---

## ORDEN DE MUERTE CORRECTO

### Orden de sacrificio

    S8 -> G8 -> S9 -> G9 -> M7 -> M8 -> M9

Explicacion:

- S8: mueren primero, absorben dano inicial
- G8: segunda linea
- S9: tercera linea
- G9: cuarta linea (los mas fuertes de las tropas)
- M7: quinta linea (mueren despues de todas las tropas)
- M8: sexta linea
- M9: ultima linea (los mas poderosos)

### Jerarquia de salud total (de MAYOR a MENOR)

    Salud(S8) > Salud(G8) > Salud(S9) > Salud(G9) > Salud(M7) > Salud(M8) > Salud(M9)

**Regla de cascada:** comparacion **estricta** (`>` puro, sin margen entre bloques). Ej: `Salud(S8 Voladora) > Salud(G8 Lancero)`.

**Dentro de cada tier**, el orden entre tipos (Viento, Dragon, Coloso, Elefante) NO se enforce para M7 (el juego ataca al de mayor salud sin importar nombre). Para tropas si hay orden interno: Lancero > Arquero > Caballo > Voladora (estricto).

### Margenes

| Elemento | Margen |
| --- | --- |
| Tropas (todos los bloques, cruce o mismo) | 0 (estricto `>`) |
| Monstruos vs techo G9 | 0.05% (`MARGEN = 0.9995`) |
| M8 vs M7 Viento | 0.05% (`MARGEN = 0.9995`) |
| M9 vs M8 Embaucador | 0.05% (`MARGEN = 0.9995`) |

---

## LOGICA DE CALCULO

### 1. Tropas (`generarTropas(liderazgo, mults)`)

Algoritmo: busqueda binaria + cascada estricta.

Proceso:

1. Busqueda binaria (40 iteraciones) para el factor `mid` que maximiza Liderazgo usado
2. Cada tropa: `cantidad = floor((mid / slots) / 10) * 10` (multiplos de 10)
3. Cascada interna: recorre `jerarquiaTropas` forzando que cada bloque sea **estrictamente menor** que el anterior (`>=` para reducir). Sin margen
4. `validarOrdenTropas()` (post-calculo defensivo): refuerza la cascada reduciendo `asignacion[i-1]` (el anterior) si `salud[i] >= salud[i-1]`. En practica es no-op porque la cascada ya garantiza el orden
5. Retorna cantidades + `techoG9 = calcularSalud(330600, G9 Voladora, false, mults)`

**Notas:**

- Cada tropa tiene `esBestia: boolean`. `true` → usa `mults.bestia`; `false` → usa `mults.normal`
- S8 Voladora y S9 Voladora tienen `esBestia: true` (usan bonus bestia)
- Resto `esBestia: false` (usan bonus normal)

### 2. Monstruos (`generarMonstruos(dominio, techoG9, mults)`)

Algoritmo: cascada desde el techo, sin cascada interna dentro de M7.

Margen unico: `MARGEN = 0.9995`.

Proceso:

1. **Techo M7**: `maxM7[i] = floor((techoG9 × 0.9995) / (saludBaseM7[i] × multBestia) / 10) × 10`
2. **Techo M8**: basado en M7 Viento (`maxM7[0]`): `maxM8[i] = floor((saludM7Viento × 0.9995) / (saludBaseM8[i] × multBestia) / 10) × 10`
3. **Techo M9**: basado en M8 Embaucador (`maxM8[3]`): `maxM9[i] = floor((saludM8Embaucador × 0.9995) / (saludBaseM9[i] × multBestia) / 10) × 10`
4. **Llenar M9 y M8 completos** (4 tipos cada tier, maximos). Si excede dominio, reducir M9 primero (Kraken 55 → Fenix 54 → Devastador 53 → Embaucador 52), luego M8 analogamente, en pasos de 10
5. **Llenar M7 secuencialmente SIN cascada interna**: Viento → Dragon → Coloso → Elefante. Cada tipo llena `min(maxM7[i], maxAffordable)` en pasos de 10. Orden de llenado por **mejor ratio salud/dominio** (Viento 301K, Dragon 298K, Coloso 295K, Elefante 292K)
6. Retornar `{ m9, m8, m7 }`

**Notas importantes:**

- NO hay `redondearMonstruo()`. Todo multiplo de 10 estricto
- NO hay cascada interna M7 (`Viento > Dragon > Coloso > Elefante` no se enforce)
- NO hay `minM7` ni `validCount`
- NO se verifica que cada M7 supere al M8 Kraken. Si un M7 queda debajo, se acepta como ataque extra (sobrante)
- Llenado secuencial: si Viento no llena su techo (por dominio), Dragon y posteriores quedan en 0 automaticamente

---

## DATOS DEL JUEGO

### Slots de Liderazgo (Tropas)

| Unidad | Slots |
| -------- | ------- |
| Lanceros / Arqueros (G/S 8 y 9) | 1 |
| Caballeria / Montada (G/S 8 y 9) | 2 |
| Voladoras (G/S 8 y 9) | 20 |

### Slots de Dominio (Monstruos)

| Monstruo | Slots |
| ---------- | ------- |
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
    +-- README.md           # Documentacion publica
    +-- PROGRESO.md         # Handoff tecnico
    +-- PROYECTO.md         # Este archivo

### Archivos clave

**index.html:**

- Tailwind config: `darkMode: 'class'`
- Fuentes: Cinzel (titulos), Inter (texto)
- 4 inputs sin valor: `liderazgo`, `dominio`, `bonus-normal`, `bonus-bestia`
- Contenedores: `#contenido-resultados`, `#exportar-resultados`
- `data-i18n` labels para todos los textos

**app.js:**

- `MARGEN = 0.9995` (unica constante de margen)
- `jerarquiaTropas`: array ordenado por bloques (S8→G8→S9→G9), cada tropa con `{nombre, saludBase, slots, esBestia}`
- `monstersDB`: base de datos de monstruos M7/M8/M9
- `SALUD_BASE_M7`, `COSTS_M7`, `COSTS_M8`, `COSTS_M9`: constantes de datos
- `getMultiplicadores()`: lee bonus inputs, retorna `{ normal, bestia }` o `null`
- `calcularSalud(saludBase, cantidad, esBestia, mults)`: calculo dinamico
- `generarTropas(liderazgo, mults)`: busqueda binaria + cascada estricta
- `validarOrdenTropas(asignacion, mults)`: validacion post-calculo defensiva (reduce i-1)
- `generarMonstruos(dominio, techoG9, mults)`: techos + llenado secuencial sin cascada interna
- `formatSalud(n)`: formatea con K/M/B/T
- `renderizarResultados(tropasRes, monstruosRes, mults, liderazgo, dominio)`: render + barras de uso + salud por unidad
- `saveInputs()` / `loadInputs()`: persistencia (4 claves)
- `generarTextoResultados()` / `copiarResultados()`: export a texto

---

## CASOS DE PRUEBA VALIDADOS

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

---

## FRONTEND

### UI/UX

- Grid responsivo: 1 col movil, 2 cols desktop (`lg:grid-cols-2`)
- Badges por tier: S8 Emerald | G8 Teal | S9 Amber | G9 Orange | M7 Rose | M8 Fuchsia | M9 Purple
- Monstruos con fondo purpura tenue
- Traduccion automatica ES/EN (`traducirTexto`)
- Tema claro/oscuro (sesion actual)
- Boton "Copiar al portapapeles" + textarea con resultados en texto plano
- Barras de uso de recursos (`Liderazgo usado`, `Dominio usado`): `% — count / total`, barra ambar (liderazgo) y purpura (dominio)
- Salud por unidad: cada fila `[badge] [tipo] [salud] [cantidad]`, salud con `formatSalud()` (`K/M/B/T`), tooltip con valor completo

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

1. **Multiplicadores**: configurables en la UI (bonus porcentual)
2. **Margen**: `MARGEN = 0.9995` (solo monstruos). Tropas: estricto sin margen
3. **Datos**: `jerarquiaTropas`, `monstersDB`, `SALUD_BASE_M7`, `COSTS_*`
4. **Redondeo**: todo multiplos de 10

### Extensiones futuras

- Input de Autoridad (Mercenarios)
- Soporte para T7 o inferiores
- Persistir tema e idioma en localStorage
- Exportar resultados como `.txt` / `.json`
- Renombrar `bonusBestia` → `bonusMonstruos`
- Grafico visual del orden de muerte

---

## NOTAS IMPORTANTES

1. El orden de `jerarquiaTropas` es CRITICO: bloques completos S8 → G8 → S9 → G9 (Lancero → Arquero → Caballo → Voladora dentro de cada bloque). El orden visual en pantalla (`ordenVisualTropas`) es independiente y agrupa por tipo.

2. La cascada de tropas es **estricta** (`>` puro, sin margen). Ej: `Salud(S8 Voladora) > Salud(G8 Lancero)`.

3. `validarOrdenTropas` reduce `asignacion[i-1]` (el anterior), no `asignacion[i]`. Es defensivo y no-op en practica porque la cascada ya garantiza el orden.

4. **No hay cascada interna dentro de M7.** Viento, Dragon, Coloso y Elefante se llenan independientemente hasta `maxM7[i]`, en orden de mejor ratio salud/dominio (Viento → Dragon → Coloso → Elefante).

5. **No hay redondeo inteligente en monstruos.** Todo multiplo de 10 estricto.

6. **No se enforce `M7 > M8` con `minM7`.** Si un M7 queda debajo del M8 Kraken, se acepta como ataque extra.

7. El margen 0.9995 (monstruos) permite maximizar sin romper la cascada entre tiers.

8. Los monstruos mueren DESPUES que las tropas.

9. **Bonus de salud configurables y persistentes.** Cambian con investigaciones (crecimiento lento).

10. **`techoG9` se calcula con `esBestia: false`** (G9 Voladora es Guardia, no bestia, usa bonus normal).

---

## COMO CONTINUAR ESTE PROYECTO

1. Lee este archivo completo
2. Revisa `PROGRESO.md` para casos de prueba detallados
3. Revisa `README.md` para doc publica
4. Archivos clave: `index.html`, `app.js`
5. Para probar cambios, usa los casos de prueba validados arriba

**Regla de oro:** si cambias la logica de tropas o monstruos, verifica:

- `Salud(S8) > Salud(G8) > Salud(S9) > Salud(G9)` (estricto)
- Dentro de cada bloque: `Lancero > Arquero > Caballo > Voladora` (estricto)
- Monstruos: `Salud(M7 cualquier tipo) <= techoG9 × 0.9995`
- `Salud(M8 Embaucador) <= Salud(M7 Viento) × 0.9995`
- `Salud(M9 Embaucador) <= Salud(M8 Embaucador) × 0.9995`
