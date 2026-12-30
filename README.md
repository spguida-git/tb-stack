# ⚔️ Calculadora de Stacking - Total Battle (PvM)

Herramienta web interactiva y responsiva para calcular la composicion optima de ejercito (Liderazgo y Dominio) al atacar monstruos en **Total Battle**.

🔗 **Demo en vivo:** `https://spguida-git.github.io/tb-stack/`

## ✨ Caracteristicas

- **Calculo automatico de Liderazgo:** optimiza el 100% del Liderazgo disponible con tropas de Nivel 8 y 9
- **Gestion inteligente de Dominio:** prioriza monstruos de mayor nivel (M9 y M8), y usa los M7 como escudo/ataque extra
- **Orden de muerte forzado:** ajusta cantidades matematicamente para garantizar que las tropas mas debiles mueran primero
- **Bonus de salud configurables:** carga tu bonus actual (%) de tropas normales y de monstruos/bestias. Se persiste en tu navegador
- **Multiplataforma y responsivo:** Tailwind CSS, optimizado para celular y PC
- **Bilingue (ES/EN) y temas:** modo oscuro/claro, cambio de idioma
- **Multiplos de 10:** todas las cantidades se redondean a decenas
- **Barras de uso:** muestra cuanto Liderazgo y Dominio estas usando (% y count/total)
- **Salud por unidad:** cada fila muestra la salud total de esa unidad (formato K/M/B/T)

## 🚀 Como usarla

1. Ingresa tu **Liderazgo** maximo (obligatorio)
2. Ingresa tu **Dominio** maximo (obligatorio)
3. Ingresa tu **Bonus de salud en tropas normales (%)** — el que ves en el juego (ej. `+1611.5%`)
4. Ingresa tu **Bonus de salud en monstruos/bestias (%)** — el que ves en el juego (ej. `+1711.5%`)
5. Presiona **"Calcular Ejercito"**
6. Copia las cantidades y configura tu marcha

> **Nota:** los 4 inputs son obligatorios y se guardan en tu navegador. En la proxima visita aparecen precargados.

## 🧠 Logica de Stacking

En Total Battle, el enemigo ataca al escuadron con **mayor salud total**. Para maximizar dano, las tropas mas fuertes deben sobrevivir mas rondas.

### 1. Multiplicadores configurables

Los multiplicadores de salud se cargan como **bonus porcentual** (el numero que ves en la pantalla de investigaciones):

- **Tropas normales** (G8, G9, S8/S9 a pie y caballo): input `bonus-normal`
- **Monstruos y bestias** (M7, M8, M9, S8/S9 Voladora): input `bonus-bestia`

Conversion interna: `mult = 1 + bonus / 100`

Ejemplo: `+1611.5%` → `17.115`; `+1711.5%` → `18.115`.

### 2. Orden de muerte de tropas

La calculadora fuerza la jerarquia:

    S8 > G8 > S9 > G9

**Margen entre bloques: 1%.** Entre `S8 → G8`, `G8 → S9`, `S9 → G9` se aplica un 1% extra de diferencia para absorber el redondeo interno del juego (ej. `salud(G8 Lancero) < salud(S8 Voladora) × 0.99`).

**Dentro del mismo bloque: estricto** (sin margen). Ej. `salud(S8 Arquero) < salud(S8 Lancero)`.

### 3. Orden de muerte de monstruos

Los monstruos usan **Dominio** (no Liderazgo). Su salud debe quedar debajo del techo de la **G9 Voladora** y seguir el orden de sacrificio:

    M7 (mueren primero) > M8 > M9 (mueren ultimos)

- El techo M7 se calcula desde G9 Voladora (`× 0.9995`)
- El techo M8 se calcula desde M7 Viento (`× 0.9995`)
- El techo M9 se calcula desde M8 Embaucador (`× 0.9995`)
- M9 y M8 se llenan completos (4 tipos cada tier, maximos)
- M7 se llena secuencialmente: **Viento → Dragon → Coloso → Elefante** (mejor ratio salud/dominio)

**Nota:** dentro de M7, el orden entre tipos **NO se enforce** (el juego ataca al de mayor salud sin importar nombre). Si un M7 queda debajo del M8 Kraken (ej. Elefante sobrante), se acepta como ataque extra.

### 4. Controles de la UI

- **Barra de uso de Liderazgo:** `% — usado / total`
- **Barra de uso de Dominio:** `% — usado / total`
- **Salud por unidad:** cada fila muestra `[badge] [tipo] [salud] [cantidad]`

## 🛠️ Tecnologias

- HTML5
- JavaScript (Vanilla)
- Tailwind CSS (via CDN)
- Google Fonts (`Cinzel` e `Inter`)

## 📦 Despliegue Local

No requiere compilacion ni servidor. Abri `index.html` en tu navegador o servi con cualquier servidor estatico.

## 📝 Registro de cambios

### v2.0

- Bonus de salud configurables (bonus porcentual) via UI, persistidos en localStorage
- Multiplos de 10 estrictos en monstruos (eliminado redondeo inteligente)
- Cascada interna M7 eliminada (solo importa M7 > M8 > M9)
- Margen 1% entre bloques de tropas (fix voladoras S8/S9)
- Validacion post-calculo de tropas
- Barras de uso de Liderazgo/Dominio
- Salud por unidad (formato K/M/B/T)

### v1.3

- Persistencia de inputs en localStorage
- Redondeo inteligente de monstruos
- Cascada de salud optimizada

### v1.2

- Persistencia basica de inputs

### v1.1

- Interfaz bilingue ES/EN y temas claro/oscuro

### v1.0

- Version inicial
