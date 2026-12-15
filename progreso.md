# 📋 Documento de Progreso y Contexto Técnico

Este archivo sirve como **handoff** para continuar el desarrollo del proyecto en una nueva conversación sin perder el contexto.

## 🎯 Estado Actual del Proyecto
*   **Versión:** 1.2 (Funcional, corregida, con persistencia de inputs y en producción en GitHub Pages).
*   **Archivos en el repo:**
    *   `index.html`: Estructura, Tailwind config (`darkMode: 'class'`), fuentes, textos i18n y contenedores. **Inputs sin `value` hardcodeado** (se rellenan vía `localStorage`).
    *   `app.js`: Base de datos de tropas/monstruos, lógica de cálculo, persistencia de inputs y renderizado dinámico del DOM.
    *   `.gitignore`: Configurado para OS, editores y Node.
    *   `README.md` / `PROGRESO.md`: Documentación.

## 🧮 Constantes y Datos del Juego (Hardcoded en `app.js`)

### Multiplicadores de Salud (Investigaciones completadas)
*   `MULT_GUARDIA_ESP_NORMAL = 12.96` (100% base + 1196% bono)
*   `MULT_BESTIA_MONSTRUO = 13.96` (100% base + 1296% bono)
    *   *Aplica a:* Todas las tropas S8/S9 Voladoras y todos los Monstruos (M7, M8, M9).

### Espacios (Slots)
*   **Liderazgo (Tropas):**
    *   Arqueros / Lanceros (G/S 8 y 9): `1`
    *   Caballería / Montada (G/S 8 y 9): `2`
    *   Voladoras (G/S 8 y 9): `20`
*   **Dominio (Monstruos):**
    *   M9 y M8: Kraken `55`, Fénix `54`, Devastador `53`, Embauador `52` (Total por set = `214`)
    *   M7: Viento `45`, Dragón `44`, Coloso `43`, Elefante `42`

### Salud Base y Fuerza Base
*   **Nivel 8:** G/S Lanceros y Arqueros `9180` (Fuerza `3060`), Montada `18360` (`6120`), Voladora `183600` (`61200`).
*   **Nivel 9:** G/S Lanceros y Arqueros `16530` (`5510`), Montada `33060` (`11020`), Voladora `330600` (`110200`).
*   **Monstruos:**
    *   M9: `3630000 / 3570000 / 3510000 / 3450000`
    *   M8: `2010000 / 1980000 / 1950000 / 1920000`
    *   M7: `930000 / 900000 / 870000 / 840000`

## ⚙️ Lógica de Algoritmos Implementada

### 1. Tropas (`generarTropas`)
*   **Orden de `jerarquiaTropas` (CRÍTICO):** Debe estar ordenada por bloques completos (`S8 → G8 → S9 → G9`, incluyendo caballos y voladoras dentro de cada bloque) para que la cascada de salud funcione correctamente. El orden visual en pantalla (`ordenVisualTropas`) es independiente y agrupa por tipo (Lanceros/Arqueros, Caballos, Voladoras).
*   **Búsqueda binaria (40 iteraciones):** Busca el factor de escala `mid` que maximiza el uso del Liderazgo sin superarlo.
*   **Redondeo:** Cantidades en múltiplos de 10 (`Math.floor((mid / slots) / 10) * 10`).
*   **Cascada de Salud:** Recorre la jerarquía forzando `S8 > G8 > S9 > G9`. Mientras la salud del bloque actual sea `>=` a la del anterior, resta 10 unidades al bloque actual.
*   **Retorno:** Devuelve un diccionario con las cantidades y calcula el `techoG9` (salud real de la G9 Voladora) para pasarlo a los monstruos.

### 2. Monstruos (`generarMonstruos`)
*   **Sin múltiplos de 10:** A diferencia de las tropas, aquí se calculan unidades exactas.
*   **Cascada desde el Techo (`techoG9`):**
    1.  `maxM7Viento = floor((techoG9 * 0.99) / (930000 * 13.96))`
    2.  `maxM8 = floor((maxM7Viento * 930000 * 13.96 * 0.99) / (2010000 * 13.96))`
    3.  `maxM9 = floor((maxM8 * 1920000 * 13.96 * 0.99) / (3630000 * 13.96))`
        *   *Nota crítica:* Se usa **M8 Embaucador (`1.920.000`)** (el M8 más débil) contra **M9 Kraken (`3.630.000`)** (el M9 más fuerte) con margen `0.99`. Esto garantiza que **todos los M8 mueran antes que cualquier M9**, evitando el intercalado `M8 Kraken -> M9 Kraken`.
*   **Ajuste por Dominio:** Si `maxM9 * 214 + maxM8 * 214 > dominio`, reduce iterativamente M9/M8.
*   **Llenado Secuencial de M7:**
    *   Calcula la salud del bloque M8 actual (`2010000 * qM8 * 13.96`).
    *   Calcula el **mínimo de unidades** necesarias de cada M7 para superar la salud del M8 (`Math.ceil(saludM8 / (saludBaseM7 * 13.96))`).
    *   Llena en orden: Viento -> Dragón -> Coloso -> Elefante. Si el dominio no alcanza para completar el mínimo de un tipo, se queda con lo que alcance y los siguientes en 0.
    *   El dominio sobrante se reparte de 1 en 1.

### 3. Persistencia de Inputs (`localStorage`)
*   **Claves:**
    *   `tb_calculator_liderazgo`
    *   `tb_calculator_dominio`
*   **`saveInputs()`:** Guarda el valor actual de ambos inputs. Envuelto en `try/catch` para no romper la app si `localStorage` está bloqueado (modo incógnito, cookies bloqueadas, etc.).
*   **`loadInputs()`:** Lee ambos valores y los inyecta en los inputs. Si no existen (primera visita), los deja vacíos (por eso `index.html` ya no tiene `value` hardcodeado).
*   **Cuándo se guarda:**
    *   En `generarStack()`, **después** de la validación (no persiste valores inválidos como `0` o negativos).
    *   En el evento `change` de cada input (al perder foco tras editar).
*   **Cuándo se carga:**
    *   En `DOMContentLoaded`, antes de cualquier cálculo.
*   **Motivo de `localStorage` vs cookie:** Una cookie viaja en cada request (innecesario en app estática), tiene límite ~4 KB y requiere manejar `expires`/`path`. `localStorage` es el estándar para este caso.

## ✅ Casos de Prueba Validados

### Prueba 1 (Validada en Juego Real)
*   **Input:** `Liderazgo = 279667`, `Dominio = 54757`
*   **Output Tropas:**
    *   S8 Lan/Arq: 22,850 / 22,840 | G8 Lan/Arq: 22,620 / 22,610
    *   S9 Lan/Arq: 12,430 / 12,420 | G9 Lan/Arq: 12,270 / 12,260
    *   S8/G8 Caballo: 11,410 / 11,300 | S9/G9 Caballo: 6,200 / 6,120
    *   S8/G8 Voladora: 1,050 / 1,120 | S9/G9 Voladora: 570 / 610
*   **Output Monstruos:** 49 de cada M9, 91 de cada M8, M7: 197 Viento, 204 Dragón, ~161 Coloso, 0 Elefante (aprox).
*   **Resultado en combate:** Orden de muerte respetado (M7 -> M8 -> Tropas S8/G8/S9/G9 -> M9).

### Prueba 2 (Fix de bloques y orden estricto M8/M9)
*   **Input:** `Liderazgo = 811132`, `Dominio = 165537`
*   **Output Tropas:**
    *   S8 Lan/Arq: 65,950 / 65,940 | G8 Lan/Arq: 65,700 / 65,690
    *   S9 Lan/Arq: 36,430 / 36,420 | G9 Lan/Arq: 36,190 / 36,180
    *   S8/G8 Caballo: 32,960 / 32,840 | S9/G9 Caballo: 18,200 / 18,080
    *   S8/G8 Voladora: 3,050 / 3,280 | S9/G9 Voladora: 1,680 / 1,800
    *   Techo G9 Voladora: `7,712,236,800`
*   **Output Monstruos (tras fix de 1.920.000):**
    *   M9 (todos): `140`
    *   M8 (todos): `269`
    *   M7: `582` Viento, `601` Dragón, `590` Coloso, `0` Elefante
*   **Resultado esperado en combate:** Todos los M7 -> Todos los M8 -> Todos los M9 (sin intercalados).

### Prueba 3 (Persistencia de Inputs — nueva en v1.2)
*   **Pasos:**
    1.  Abrir la app en una pestaña nueva (sin datos en `localStorage`). Los inputs deben aparecer **vacíos**.
    2.  Ingresar `Liderazgo = 279667`, `Dominio = 54757` y pulsar "Calcular".
    3.  Recargar la página (F5). Los inputs deben aparecer rellenos con esos valores.
    4.  Cambiar `Liderazgo` a `500000` y hacer clic fuera del input (blur). Recargar. Debe aparecer `500000`.
    5.  Borrar el contenido de `Dominio` y hacer blur. Recargar. `Dominio` debe aparecer vacío.
    6.  Ingresar valores inválidos (`0` o negativos) y pulsar "Calcular". Debe saltar el alert y **no** sobrescribir los valores guardados.
*   **Inspección opcional:** En DevTools → Application → Local Storage, deben verse las dos claves `tb_calculator_liderazgo` y `tb_calculator_dominio`.

## 🎨 Frontend UI/UX
*   Renderizado dinámico vía JS en `#contenido-resultados` (`renderizarResultados`), sin `<pre>`.
*   Grid responsivo (`1 col` móvil, `2 cols` desktop `lg:grid-cols-2`).
*   Filas tipo tarjeta con badges de colores por tier (`getBadgeClass`):
    *   S8: Emerald | G8: Teal | S9: Amber | G9: Orange
    *   M7: Rose | M8: Fuchsia | M9: Purple
*   Monstruos tienen fondo púrpura tenue para diferenciarse de tropas.
*   Traducción automática de nombres al inglés (`traducirTexto`): Spearman, Archer, Cavalry, Flyer, Phoenix, Devastator, Enchanter, Wind, Colossus, Elephant.
*   `scrollIntoView` suave al calcular.
*   Selector de idioma (ES/EN) y tema claro/oscuro persistente en sesión (no persiste entre recargas — pendiente si se quiere).
*   **Inputs sin `value` hardcodeado:** se rellenan al cargar desde `localStorage` vía `loadInputs()`.
*   **Persistencia de inputs:** automática al hacer `change` en cualquier input y al pulsar "Calcular" con valores válidos.

## 🚀 Ideas para Próximas Iteraciones (To-Do Futuro)
1.  **Botón de copiar al portapapeles:** Facilitar el copiado de cantidades al juego.
2.  **Input de Autoridad (Mercenarios):** Actualmente ignorado porque se compran, pero podría añadirse un módulo.
3.  ~~**Guardar inputs en `localStorage`:** Para no reescribir Liderazgo/Dominio cada vez que se entra.~~ ✅ **Implementado en v1.2.**
4.  **Soporte para otros niveles (T7 o inferiores):** Si el disclaimer se levanta en el futuro.
5.  **Inputs configurables de multiplicadores:** Por si una futura actualización del juego o investigación cambia los bonos (+1196% / +1296%).
6.  **Persistir tema e idioma:** Actualmente `currentLang` y la clase `dark` se resetean en cada recarga. Podría guardarse en `localStorage` igual que los inputs.
7.  **Exportar resultados:** Botón para descargar la composición como `.txt` o `.json` para compartir con compañeros de clan.