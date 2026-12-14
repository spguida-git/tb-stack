# Progreso del Proyecto: Calculadora de Stacking Total Battle

## 🎯 Objetivo del Proyecto
Automatizar el cálculo de la composición de un ejército (Tropas y Monstruos) para ataques a monstruos en el juego Total Battle. El fin es maximizar el uso del Liderazgo y Dominio, respetando el orden de muerte de las tropas para que las de mayor nivel (que hacen más daño) sobrevivan más tiempo.

## 🧠 Lógica Central del Funcionamiento
1. **Orden de Muerte (Salud)**: El juego ataca al escuadrón con mayor salud. Para proteger a las mejores tropas, forzamos matemáticamente este orden de salud (de mayor a menor): 
   `S8 > G8 > S9 > G9`.
   *(Los Especialistas mueren antes que los Guardias del mismo nivel, y los niveles inferiores mueren antes que los superiores).*
2. **Uso del 100% del Liderazgo/Dominio**: El script busca el factor exacto para no desperdiciar capacidad.
3. **Múltiplos de 10**: Todas las cantidades finales se redondean a decenas para facilitar la configuración en el juego.
4. **Manejo de Monstruos**:
   - **Prioridad Máxima**: Primero se calculan los M9 (tope máximo por salud) y los M8 (regla: el doble de los M9).
   - **M7 como Escudo**: Con el Dominio sobrante, se compran M7 hasta que su salud supere a la del M8. Esto asegura que los M7 mueran primero y absorban los golpes.

## 🧮 Fórmulas Matemáticas (La verdad del juego)
Descubrimos que los bonos del juego son porcentajes aditivos sobre la salud base. Por lo tanto, los multiplicadores reales que usa el script son:

*   **Tropas Normales (Guardias G8/G9, Especialistas de a pie y caballería)**: 
    *   Bono: +1196%
    *   Multiplicador: `(100 + 1196) / 100 = 12.96`
*   **Bestias / Monstruos (Voladoras S8/S9 y todos los M7/M8/M9)**: 
    *   Bono: +1296%
    *   Multiplicador: `(100 + 1296) / 100 = 13.96`

*Esto explica por qué las Voladoras deben llevar menos cantidad: su multiplicador es tan alto que, si llevas muchas, su salud total se dispara y el enemigo las mata primero.*

## 🛠️ Funcionalidades Implementadas
- [x] Cálculo de tropas basado en Liderazgo (algoritmo de búsqueda binaria).
- [x] Forzado de escalera de salud exacta (S8 > G8 > S9 > G9).
- [x] Aplicación de bonos de salud diferenciados (12.96 vs 13.96).
- [x] Cálculo de monstruos basado en Dominio, priorizando M9 y M8.
- [x] Llenado de M7 como escudo protector.
- [x] Formato de salida idéntico al menú de configuración del juego.

## 🚀 Próximos Pasos (To-Do)
- [ ] **Interfaz Gráfica de Usuario (GUI)**: Migrar el script de consola a una ventana visual (Tkinter o CustomTkinter).
- [ ] **Persistencia de Datos**: Guardar los inputs (Liderazgo, Dominio) para no tener que escribirlos cada vez.
- [ ] **Ajustes Avanzados**: Permitir al usuario modificar los porcentajes (12.96 / 13.96) por si en el futuro suben de nivel las investigaciones.