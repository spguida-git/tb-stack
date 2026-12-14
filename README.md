# ⚔️ Calculadora de Stacking - Total Battle (PvM)

Herramienta web interactiva y responsiva diseñada para calcular la composición óptima de ejército (Liderazgo y Dominio) al atacar monstruos en el juego **Total Battle**.

🔗 **Demo en vivo:** `https://tu-usuario.github.io/tu-repo/` *(reemplaza con tu enlace real)*

## ✨ Características

*   **Cálculo Automático de Liderazgo:** Optimiza el uso del 100% del Liderazgo disponible distribuyendo tropas de Nivel 8 y 9.
*   **Gestión Inteligente de Dominio:** Prioriza monstruos de mayor nivel (M9 y M8) y utiliza los M7 como escudo protector.
*   **Orden de Muerte Forzado:** Ajusta las cantidades matemáticamente para garantizar que las tropas más débiles mueran primero.
*   **Multiplataforma y Responsivo:** Diseñado con Tailwind CSS, optimizado para usar desde el celular o PC.
*   **Bilingüe (ES/EN) y Temas:** Interfaz adaptable con modo oscuro/claro y cambio de idioma.
*   **Múltiplos de 10:** Las cantidades de tropas se redondean a decenas para facilitar la configuración en el juego.

## 🚀 ¿Cómo usarla?

1.  Ingresa tu **Liderazgo** máximo disponible (obligatorio).
2.  Ingresa tu **Dominio** máximo disponible (obligatorio).
3.  Presiona **"Calcular Ejército"**.
4.  Copia las cantidades resultantes y configúralas en tu marcha dentro del juego.

> **Nota:** Esta calculadora está optimizada exclusivamente para tropas de **Tier 8 (G8/S8)**, **Tier 9 (G9/S9)** y **Monstruos de Nivel 7, 8 y 9**.

## 🧠 Lógica de Stacking (¿Cómo funciona?)

En Total Battle, cuando atacas a un monstruo, el enemigo ataca al escuadrón que tiene la **mayor cantidad de salud total**. Para maximizar el daño, nos interesa que las tropas más fuertes sobrevivan más rondas.

### 1. Multiplicadores Reales de Salud
Con todas las investigaciones completadas, los bonos base funcionan como porcentajes aditivos:
*   **Guardias y Especialistas normales (G8, G9, S8/S9 a pie y caballo):** +1196% ➔ Multiplicador **`12.96`**
*   **Monstruos y Voladoras Especialistas (M7, M8, M9, S8/S9 Voladora):** +1296% ➔ Multiplicador **`13.96`**

### 2. Orden de Muerte de Tropas
La calculadora fuerza la siguiente jerarquía estricta de salud (de mayor a menor):
> **S8 > G8 > S9 > G9**

Así, los especialistas de nivel 8 actúan como colchón inicial, seguidos por los guardias de nivel 8, luego los especialistas de nivel 9 y finalmente los guardias de nivel 9 (los más fuertes).

### 3. Orden de Muerte de Monstruos
Los monstruos no ocupan Liderazgo, sino **Dominio**. Su salud debe quedar siempre por debajo del techo de la **G9 Voladora** y seguir este orden de sacrificio:
> **M7 (mueren primero) > M8 > M9 (mueren últimos)**

*   Se calcula el límite máximo de M7 (Viento), que define el techo del M8, que a su vez define el techo del M9.
*   Con el Dominio restante, se asegura que cada tipo de M7 (Viento, Dragón, Coloso, Elefante) alcance la salud mínima necesaria para morir antes que el M8.

## 🛠️ Tecnologías Utilizadas

*   HTML5
*   JavaScript (Vanilla)
*   Tailwind CSS (vía CDN)
*   Google Fonts (`Cinzel` e `Inter`)

## 📦 Despliegue Local

No requiere compilación ni servidor. Solo abre `index.html` en tu navegador o sírvelo con cualquier servidor estático.