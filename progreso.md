# 📋 Documento de Progreso y Contexto Técnico

Este archivo sirve como **handoff** para continuar el desarrollo del proyecto en una nueva conversación sin perder el contexto.

## 🎯 Estado Actual del Proyecto
*   **Versión:** 1.0 (Funcional y en producción en GitHub Pages).
*   **Archivos en el repo:**
    *   `index.html`: Estructura, Tailwind config (`darkMode: 'class'`), fuentes, textos i18n y contenedores.
    *   `app.js`: Base de datos de tropas/monstruos, lógica de cálculo y renderizado dinámico del DOM.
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
*   **Búsqueda binaria (40 iteraciones):** Busca el factor de escala `mid` que maximiza el uso del Liderazgo sin superarlo.
*   **Redondeo:** Cantidades en múltiplos de 10 (`Math.floor((mid / slots) / 10) * 10`).
*   **Cascada de Salud:** Recorre la jerarquía `S8 > G8 > S9 > G9`. Mientras la salud del bloque actual sea `>=` a la del anterior, resta 10 unidades al bloque actual.
*   **Retorno:** Devuelve un diccionario con las cantidades y calcula el `techoG9` (salud real de la G9 Voladora) para pasarlo a los monstruos.

### 2. Monstruos (`generarMonstruos`)
*   **Sin múltiplos de 10:** A diferencia de las tropas, aquí se calculan unidades exactas.
*   **Cascada desde el Techo (`techoG9`):**
    1.  `maxM7Viento = floor((techoG9 * 0.99) / (930000 * 13.96))`
    2.  `maxM8 = floor((salud_maxM7 * 0.99) / (2010000 * 13.96))`
    3.  `maxM9 = floor((salud_maxM8 * 0.99) / (3630000 * 13.96))`
*   **Ajuste por Dominio:** Si `maxM9 * 214 + maxM8 * 214 > dominio`, reduce iterativamente M9/M8.
*   **Llenado Secuencial de M7:**
    *   Calcula la salud del bloque M8 actual.
    *   Calcula el **mínimo de unidades** necesarias de cada M7 para superar la salud del M8 (`Math.ceil(saludM8 / (saludBaseM7 * 13.96))`).
    *   Llena en orden: Viento -> Dragón -> Coloso -> Elefante. Si el dominio no alcanza para completar el mínimo de un tipo, se queda con lo que alcance y los siguientes en 0.
    *   El dominio sobrante se reparte de 1 en 1.

## ✅ Caso de Prueba Validado (En Juego Real)
*   **Input:** `Liderazgo = 279667`, `Dominio = 54757`
*   **Output Tropas:**
    *   S8 Lan/Arq: 22,850 / 22,840 | G8 Lan/Arq: 22,620 / 22,610
    *   S9 Lan/Arq: 12,430 / 12,420 | G9 Lan/Arq: 12,270 / 12,260
    *   S8/G8 Caballo: 11,410 / 11,300 | S9/G9 Caballo: 6,200 / 6,120
    *   S8/G8 Voladora: 1,050 / 1,120 | S9/G9 Voladora: 570 / 610
*   **Output Monstruos:** 49 de cada M9, 91 de cada M8, M7: 197 Viento, 204 Dragón, ~161 Coloso, 0 Elefante (aprox).
*   **Resultado en combate:** Orden de muerte respetado perfectamente (M7 -> M8 -> Tropas S8/G8/S9/G9 -> M9).

## 🎨 Frontend UI/UX
*   Renderizado dinámico vía JS en `#contenido-resultados`.
*   Grid responsivo (`1 col` móvil, `2 cols` desktop `lg:grid-cols-2`).
*   Filas tipo tarjeta con badges de colores por tier (`getBadgeClass`):
    *   S8: Emerald | G8: Teal | S9: Amber | G9: Orange
    *   M7: Rose | M8: Fuchsia | M9: Purple
*   Monstruos tienen fondo púrpura tenue para diferenciarse de tropas.
*   Traducción automática de nombres al inglés (`traducirTexto`).
*   `scrollIntoView` suave al calcular.

## 🚀 Ideas para Próximas Iteraciones (To-Do Futuro)
1.  **Botón de copiar al portapapeles:** Facilitar el copiado de cantidades al juego.
2.  **Input de Autoridad (Mercenarios):** Actualmente ignorado porque se compran, pero podría añadirse un módulo.
3.  **Guardar inputs en `localStorage`:** Para no reescribir Liderazgo/Dominio cada vez que se entra.
4.  **Soporte para otros niveles (T7 o inferiores):** Si el disclaimer se levanta en el futuro.
5.  **Inputs configurables de multiplicadores:** Por si una futura actualización del juego o investigación cambia los bonos (+1196% / +1296%).