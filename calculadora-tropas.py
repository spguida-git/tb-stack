# ==========================================
# CONFIGURACIÓN GLOBAL
# ==========================================
BONIFICACION_MONSTRUOS = 1.055

# Jerarquía estricta de tropas (de mayor a menor salud)
jerarquia_tropas = [
    # Nivel 8
    {"nombre": "S8 LANCERO",   "salud_base": 9180,   "slots": 1,  "bono": False},
    {"nombre": "S8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "bono": False},
    {"nombre": "S8 CABALLO",   "salud_base": 18360,  "slots": 2,  "bono": False},
    {"nombre": "S8 VOLADORA",  "salud_base": 183600, "slots": 20, "bono": True},  # Lleva Bono
    {"nombre": "G8 LANCERO",   "salud_base": 9180,   "slots": 1,  "bono": False},
    {"nombre": "G8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "bono": False},
    {"nombre": "G8 CABALLO",   "salud_base": 18360,  "slots": 2,  "bono": False},
    {"nombre": "G8 VOLADORA",  "salud_base": 183600, "slots": 20, "bono": False}, # TECHO DEL NIVEL 8
    
    # Nivel 9
    {"nombre": "S9 LANCERO",   "salud_base": 16530,  "slots": 1,  "bono": False},
    {"nombre": "S9 ARQUERO",   "salud_base": 16530,  "slots": 1,  "bono": False},
    {"nombre": "S9 CABALLO",   "salud_base": 33060,  "slots": 2,  "bono": False},
    {"nombre": "S9 VOLADORA",  "salud_base": 330600, "slots": 20, "bono": True},  # Lleva Bono
    {"nombre": "G9 LANCERO",   "salud_base": 16530,  "slots": 1,  "bono": False},
    {"nombre": "G9 ARQUERO",   "salud_base": 16530,  "slots": 1,  "bono": False},
    {"nombre": "G9 CABALLO",   "salud_base": 33060,  "slots": 2,  "bono": False},
    {"nombre": "G9 VOLADORA",  "salud_base": 330600, "slots": 20, "bono": False}
]

def calcular_salud(salud_base, cantidad, bono):
    salud = salud_base * cantidad
    return salud * BONIFICACION_MONSTRUOS if bono else salud

# ==========================================
# GENERADOR DE TROPAS (Búsqueda del 100% Liderazgo)
# ==========================================
def generar_tropas(liderazgo):
    print("\n=== CÁLCULO DE TROPAS ===")
    
    # Usamos búsqueda binaria para encontrar el "factor" perfecto que llene el Liderazgo
    low = 0
    high = liderazgo
    mejor_asignacion = []
    mejor_slots_usados = 0

    for _ in range(40): # 40 iteraciones son suficientes para encontrar el número exacto
        mid = (low + high) / 2
        
        # 1. Calcular cantidad para cada tropa basado en el "mid" (slots equitativos)
        asignacion = []
        for t in jerarquia_tropas:
            cant_bruta = mid / t["slots"]
            cant = int(cant_bruta // 10) * 10 # Forzar múltiplo de 10
            asignacion.append({"tropa": t, "cantidad": cant, "salud": 0})

        # 2. Calcular salud inicial
        for a in asignacion:
            t = a["tropa"]
            a["salud"] = calcular_salud(t["salud_base"], a["cantidad"], t["bono"])

        # 3. Forzar la jerarquía estricta (S8 > G8 > S9 > G9)
        for i in range(1, len(asignacion)):
            # Mientras la salud actual sea mayor o igual a la anterior, le restamos 10 tropas
            while asignacion[i]["salud"] >= asignacion[i-1]["salud"] and asignacion[i]["cantidad"] >= 10:
                asignacion[i]["cantidad"] -= 10
                t = asignacion[i]["tropa"]
                asignacion[i]["salud"] = calcular_salud(t["salud_base"], asignacion[i]["cantidad"], t["bono"])

        # 4. Calcular cuántos slots ocupamos con esta asignación
        slots_usados = sum([a["cantidad"] * a["tropa"]["slots"] for a in asignacion])

        # 5. Ajustar búsqueda binaria
        if slots_usados <= liderazgo:
            if slots_usados > mejor_slots_usados:
                mejor_slots_usados = slots_usados
                mejor_asignacion = [dict(a) for a in asignacion] # Guardar copia
            low = mid
        else:
            high = mid

    # 6. IMPRIMIR EN EL FORMATO SOLICITADO
    print("\n--- TROPAS (Múltiplos de 10) ---")
    
    # Creamos un diccionario rápido para acceder a las cantidades finales
    res = {a["tropa"]["nombre"]: a["cantidad"] for a in mejor_asignacion}
    
    print(f"S8 LANCERO: {res['S8 LANCERO']:,}")
    print(f"S8 ARQUERO: {res['S8 ARQUERO']:,}")
    print(f"G8 LANCERO: {res['G8 LANCERO']:,}")
    print(f"G8 ARQUERO: {res['G8 ARQUERO']:,}")
    print()
    print(f"S9 LANCERO: {res['S9 LANCERO']:,}")
    print(f"S9 ARQUERO: {res['S9 ARQUERO']:,}")
    print(f"G9 LANCERO: {res['G9 LANCERO']:,}")
    print(f"G9 ARQUERO: {res['G9 ARQUERO']:,}")
    print()
    print(f"S8 CABALLO: {res['S8 CABALLO']:,}")
    print(f"G8 CABALLO: {res['G8 CABALLO']:,}")
    print()
    print(f"S9 CABALLO: {res['S9 CABALLO']:,}")
    print(f"G9 CABALLO: {res['G9 CABALLO']:,}")
    print()
    print(f"S8 VOLADORA: {res['S8 VOLADORA']:,}")
    print(f"G8 VOLADORA: {res['G8 VOLADORA']:,}")
    print()
    print(f"S9 VOLADORA: {res['S9 VOLADORA']:,}")
    print(f"G9 VOLADORA: {res['G9 VOLADORA']:,}")

    print(f"\n=> Liderazgo Utilizado: {mejor_slots_usados:,} de {liderazgo:,} ({(mejor_slots_usados/liderazgo)*100:.2f}%)")
    
    # Imprimir la tabla de salud para que compruebes que la escalera es perfecta
    print("\n--- COMPROBACIÓN DE SALUD (De mayor a menor) ---")
    for a in mejor_asignacion:
        print(f"{a['tropa']['nombre']:<12} | Cant: {a['cantidad']:>6,} | Salud: {a['salud']:>15,.0f}")

# ==========================================
# INTERFAZ PRINCIPAL
# ==========================================
if __name__ == "__main__":
    print("=== CALCULADORA DE EJÉRCITO TOTAL BATTLE ===")
    while True:
        try:
            liderazgo = int(input("Ingresa tu Liderazgo máximo: "))
            if liderazgo > 0: break
        except ValueError: print("Número inválido.")
            
    generar_tropas(liderazgo)
    # La lógica de monstruos la agregamos en el próximo paso