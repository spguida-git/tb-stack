# PROYECTO.md - Calculadora de Stacking Total Battle

## Descripcion del Proyecto

Calculadora web interactiva que optimiza la composicion de ejercitos para atacar monstruos en el juego Total Battle. Utiliza algoritmos de busqueda binaria y cascada de salud para garantizar el orden de muerte correcto de tropas y monstruos, maximizando el dano y minimizando perdidas.

Stack tecnologico:
- HTML5 + JavaScript Vanilla
- Tailwind CSS (CDN)
- Google Fonts (Cinzel, Inter)
- localStorage para persistencia
- Despliegue en GitHub Pages

---

## MECANICA DEL JUEGO (Fundamental)

### Como funciona el combate en Total Battle

1. El enemigo SIEMPRE ataca primero al escuadron con MAYOR salud total
2. No hay filas ni turnos: el orden de ataque se determina exclusivamente por salud total
3. Salud total = salud_base x cantidad x multiplicador
4. Cuando un escuadron muere, el enemigo pasa al siguiente con mayor salud

### Multiplicadores de salud (con investigaciones completas)

| Tipo | Bono | Multiplicador |
|------|------|---------------|
| Guardias y Especialistas normales (G8, G9, S8/S9 a pie y caballo) | +1196% | 12.96 |
| Monstruos y Voladoras Especialistas (M7, M8, M9, S8/S9 Voladora) | +1296% | 13.96 |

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

Como el enemigo ataca al de MAYOR salud primero, para lograr el orden de muerte anterior, la salud total debe ser ESTRICTAMENTE DECRECIENTE:

    Salud(S8) > Salud(G8) > Salud(S9) > Salud(G9) > Salud(M7) > Salud(M8) > Salud(M9)

Ejemplo con numeros reales:
- S8 Lancero: 110,970 x 9,180 x 12.96 = 13,196,000,000 (muere primero)
- G8 Lancero: 110,730 x 9,180 x 12.96 = 13,176,000,000
- S9 Lancero: 61,420 x 16,530 x 12.96 = 13,136,000,000
- G9 Lancero: 61,390 x 16,530 x 12.96 = 13,128,000,000
- M7 Viento: 1,008 x 930,000 x 13.96 = 13,084,000,000
- M8 Kraken: 466 x 2,010,000 x 13.96 = 13,059,000,000
- M9 Kraken: 257 x 3,630,000 x 13.96 = 13,008,000,000 (muere ultimo)

---

## LOGICA DE CALCULO

### 1. Tropas (generarTropas)

Algoritmo: Busqueda binaria con cascada de salud

Proceso:
1. Busqueda binaria (40 iteraciones) para encontrar el factor mid que maximiza el uso de Liderazgo
2. Cada tropa recibe: cantidad = floor((mid / slots) / 10) * 10 (multiplos de 10)
3. Cascada interna: Recorre la jerarquia y fuerza que cada bloque tenga menos salud que el anterior
4. Validaciones cruzadas: Garantiza que las voladoras respeten el orden S8 < G8 < S9 < G9
5. Retorna las cantidades y calcula el techoG9 (salud de G9 Voladora) para los monstruos

Validaciones de voladoras (CRITICO):
- S8 VOLADORA debe tener menos salud que G8 VOLADORA
- G8 VOLADORA debe tener menos salud que S9 VOLADORA
- S9 VOLADORA debe tener menos salud que G9 VOLADORA
- Se procesan de atras hacia adelante (G9 -> S9 -> G8 -> S8)

### 2. Monstruos (generarMonstruos)

Algoritmo: Cascada desde el techo con redondeo inteligente

Margen de cascada: MARGEN = 0.9995 (0.05% de diferencia entre bloques)

Proceso:
1. Techo M7: maxM7 = floor((techoG9 x 0.9995) / (saludBase x 13.96))
2. Techo M8: Basado en M7 Viento real (despues del redondeo)
3. Techo M9: Basado en M8 Embaucador REAL (despues del redondeo)
4. Redondeo inteligente: Si cantidad % 10 >= 6 mantiene el numero, si < 6 redondea hacia abajo
5. Ajuste por dominio: Si excede el dominio disponible, reduce M9/M8
6. Llenado de M7: Calcula el minimo para superar M8 Kraken, luego distribuye el dominio sobrante

Redondeo inteligente (NO multiplos de 10 estrictos):

Justificacion: El juego revive el 90% de las unidades caidas y redondea hacia abajo.
- Si envias 277 monstruos y mueren todos -> revivis 249 (perdes 28)
- Si enviaras 280 -> revivirias 252 (perdes 28)
- La perdida es identica, pero mantener 277 te da mas poder de ataque

Regla:
- 277 % 10 = 7 (>= 6) -> se mantiene en 277
- 275 % 10 = 5 (< 6) -> redondea a 270

---

## DATOS DEL JUEGO

### Slots de Liderazgo (Tropas)

| Unidad | Slots |
|--------|-------|
| Lanceros / Arqueros (G/S 8 y 9) | 1 |
| Caballeria / Montada (G/S 8 y 9) | 2 |
| Voladoras (G/S 8 y 9) | 20 |

### Slots de Dominio (Monstruos)

| Monstruo | Slots |
|----------|-------|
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

index.html:
- Tailwind config: darkMode: 'class'
- Fuentes: Cinzel (titulos), Inter (texto)
- Inputs sin value hardcodeado (se rellenan via localStorage)
- Contenedores: #contenido-resultados, #exportar-resultados

app.js:
- jerarquiaTropas: Array ordenado por bloques (S8 -> G8 -> S9 -> G9)
- monstersDB: Base de datos de monstruos M7/M8/M9
- generarTropas(): Busqueda binaria + cascada + validaciones cruzadas
- generarMonstruos(): Cascada desde techo + redondeo inteligente
- renderizarResultados(): Renderizado dinamico con badges de colores
- saveInputs() / loadInputs(): Persistencia en localStorage
- generarTextoResultados() / copiarResultados(): Exportacion a texto

---

## CASOS DE PRUEBA VALIDADOS

### Prueba 1 (Liderazgo: 279,667 | Dominio: 54,757)
- S8/G8 Voladora: 1,050 / 1,120
- S9/G9 Voladora: 570 / 610
- M9: 49 cada uno | M8: 91 cada uno
- M7: 197 Viento, 204 Dragon, 211 Coloso, 0 Elefante
- Resultado: Orden de muerte respetado

### Prueba 2 (Liderazgo: 384,640 | Dominio: 95,360)
- S8/G8 Voladora: 1,450 / 1,550
- S9/G9 Voladora: 790 / 840
- M9: 68-70 | M8: 128-130
- M7: 277 Viento, 286 Dragon, 296 Coloso, 306 Elefante
- Validacion cascada:
  - M7 Viento: 3,596,091,600 < 3,597,244,318 (G9 x 0.9995)
  - M8 Kraken: 3,592,888,320 < 3,594,293,554 (M7 Viento x 0.9995)
  - M9 Kraken: 3,444,758,400 < 3,482,673,792 (M8 Embaucador x 0.9995)

### Prueba 3 (Liderazgo: 1,364,162 | Dominio: 290,025)
- S8/G8 Voladora: 5,100 / 5,500
- S9/G9 Voladora: 2,840 / 3,060
- M9: 257-270 | M8: 466-488
- M7: 1,008 Viento, 1,040 Dragon, 947 Coloso, 0 Elefante
- Validacion voladoras: S8 < G8 < S9 < G9

---

## FRONTEND

### UI/UX
- Grid responsivo: 1 columna movil, 2 columnas desktop (lg:grid-cols-2)
- Badges de colores por tier:
  - S8: Emerald | G8: Teal | S9: Amber | G9: Orange
  - M7: Rose | M8: Fuchsia | M9: Purple
- Monstruos con fondo purpura tenue para diferenciarse
- Traduccion automatica ES/EN
- Tema claro/oscuro (sesion actual)
- Boton "Copiar al portapapeles" con resultados en texto plano

### Persistencia
- localStorage para inputs (no cookies)
- Claves: tb_calculator_liderazgo, tb_calculator_dominio
- Se guarda en: generarStack() y evento change de inputs
- Se carga en: DOMContentLoaded

---

## DESPLIEGUE

1. Subir archivos a repositorio GitHub
2. Activar GitHub Pages en Settings -> Pages
3. Seleccionar branch main y carpeta /root
4. URL: https://usuario.github.io/repo/

No requiere compilacion ni servidor. Solo abrir index.html en navegador.

---

## MANTENIMIENTO Y EXTENSIONES

### Para modificar la logica:
1. Cambiar constantes en app.js (multiplicadores, salud base, slots)
2. Ajustar MARGEN en generarMonstruos() (actual: 0.9995)
3. Modificar reglas de redondeo en redondearMonstruo()

### Extensiones futuras:
- Input de Autoridad (Mercenarios)
- Soporte para T7 o inferiores
- Inputs configurables de multiplicadores
- Persistir tema e idioma en localStorage
- Exportar resultados como .txt o .json
- Grafico visual del orden de muerte

---

## NOTAS IMPORTANTES

1. El orden de jerarquiaTropas es CRITICO: Debe estar ordenado por bloques completos (S8 -> G8 -> S9 -> G9) para que la cascada funcione. El orden visual en pantalla es independiente.

2. Las validaciones de voladoras son necesarias: S9/G9 tienen casi el doble de salud base que S8/G8, por lo que necesitan muchas menos unidades. Sin validaciones cruzadas, el orden de muerte se rompe.

3. El redondeo inteligente NO es multiplos de 10 estrictos: Es una optimizacion basada en la mecanica de resurreccion del juego (90% revive, redondea hacia abajo).

4. El margen 0.9995 es un balance: Muy alto (0.9999) puede romper la cascada, muy bajo (0.99) desperdicia unidades. 0.9995 permite maximizar sin riesgo.

5. Los monstruos mueren DESPUES que las tropas: No son el escudo inicial. Son la ultima linea de defensa, disenados para absorber el dano residual despues de que todas las tropas caigan.

---

## COMO CONTINUAR ESTE PROYECTO

Si estas retomando este proyecto:

1. Lee este archivo completo
2. Revisa PROGRESO.md para casos de prueba especificos
3. Revisa README.md para documentacion publica
4. Los archivos clave son index.html y app.js
5. Para probar cambios, usa los casos de prueba validados arriba
6. Siempre valida que el orden de muerte se respete con saludes reales

Regla de oro: Si cambias la logica de tropas o monstruos, verifica que:
- Salud(S8) > Salud(G8) > Salud(S9) > Salud(G9) > Salud(M7) > Salud(M8) > Salud(M9)
- Las voladoras respeten: S8_V < G8_V < S9_V < G9_V
- Los monstruos no superen el techo de G9 Voladora