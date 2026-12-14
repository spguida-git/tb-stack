# ==========================================
# CONFIGURACIÓN GLOBAL (Multiplicadores Reales)
# ==========================================
# 1196% = 1 (base) + 11.96 = 12.96
MULT_GUARDIA_ESP_NORMAL = 12.96 
# 1296% = 1 (base) + 12.96 = 13.96 (Aplica a Monstruos y Voladoras S8/S9)
MULT_BESTIA_MONSTRUO = 13.96   

jerarquia_tropas = [
    # Nivel 8
    {"nombre": "S8 LANCERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "S8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "S8 CABALLO",   "salud_base": 18360,  "slots": 2,  "es_bestia": False},
    {"nombre": "S8 VOLADORA",  "salud_base": 183600, "slots": 20, "es_bestia": True},  # Lleva Bono Monstruo
    {"nombre": "G8 LANCERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "G8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "G8 CABALLO",   "salud_base": 18360,  "slots": 2,  "es_bestia": False},
    {"nombre": "G8 VOLADORA",  "salud_base": 183600, "slots": 20, "es_bestia": False},
    # Nivel 9
    {"nombre": "S9 LANCERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "S9 ARQUERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "S9 CABALLO",   "salud_base": 33060,  "slots": 2,  "es_bestia": False},
    {"nombre": "S9 VOLADORA",  "salud_base": 330600, "slots": 20, "es_bestia": True},  # Lleva Bono Monstruo
    {"nombre": "G9 LANCERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "G9 ARQUERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "G9 CABALLO",   "salud_base": 33060,  "slots": 2,  "es_bestia": False},
    {"nombre": "G9 VOLADORA",  "salud_base": 330600, "slots": 20, "es_bestia": False}
]

monsters_db = {
    9: [("M9 KRAKEN", 3630000, 55), ("M9 FENIX", 3570000, 54), ("M9 DEVASTADOR", 3510000, 53), ("M9 EMBAUCADOR", 3450000, 52)],
    8: [("M8 KRAKEN", 2010000, 55), ("M8 FENIX", 1980000, 54), ("M8 DESVASTADOR", 1950000, 53), ("M8 EMBAUCADOR", 1920000, 52)],
    7: [("M7 VIENTO", 930000, 45), ("M7 DRAGON", 900000, 44), ("M7 COLOSO", 870000, 43), ("M7 ELEFANTE", 840000, 42)]
}

def calcular_salud(salud_base, cantidad, es_bestia=False):
    salud = salud_base * cantidad
    if es_bestia:
        return salud * MULT_BESTIA_MONSTRUO
    else:
        return salud * MULT_GUARDIA_ESP_NORMAL

# ==========================================
# GENERADOR DE TROPAS (Basado en matemática real)
# ==========================================
def generar_tropas(liderazgo):
    print("\n--- TROPAS ---")
    low, high = 0, liderazgo
    mejor_asignacion, mejor_slots_usados = [], 0

    for _ in range(40):
        mid = (low + high) / 2
        asignacion = []
        for t in jerarquia_tropas:
            cant = int((mid / t["slots"]) // 10) * 10
            asignacion.append({"tropa": t, "cantidad": cant, "salud": 0})

        # Calculamos la salud real con los nuevos multiplicadores
        for a in asignacion:
            a["salud"] = calcular_salud(a["tropa"]["salud_base"], a["cantidad"], a["tropa"]["es_bestia"])

        # Forzamos el orden (S8 > G8 > S9 > G9). 
        # Como las voladoras tienen x13.96, el script les bajará la cantidad drásticamente para que no rompan el orden.
        for i in range(1, len(asignacion)):
            while asignacion[i]["salud"] >= asignacion[i-1]["salud"] and asignacion[i]["cantidad"] >= 10:
                asignacion[i]["cantidad"] -= 10
                a = asignacion[i]
                a["salud"] = calcular_salud(a["tropa"]["salud_base"], a["cantidad"], a["tropa"]["es_bestia"])

        slots_usados = sum([a["cantidad"] * a["tropa"]["slots"] for a in asignacion])
        if slots_usados <= liderazgo:
            if slots_usados > mejor_slots_usados:
                mejor_slots_usados = slots_usados
                mejor_asignacion = [dict(a) for a in asignacion]
            low = mid
        else:
            high = mid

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
    
    return calcular_salud(330600, res['G9 VOLADORA'], False)

# ==========================================
# GENERADOR DE MONSTRUOS
# ==========================================
def generar_monstruos(dominio, techo_salud_g9):
    if dominio <= 0: return
    print(f"\n--- MONSTRUOS ---")
    
    q_m9 = 0
    # Todos los monstruos usan MULT_BESTIA_MONSTRUO (13.96)
    for m in range(10, 2000, 10):
        if (3630000 * m * MULT_BESTIA_MONSTRUO) > techo_salud_g9:
            break
        q_m9 = m
        
    q_m8 = q_m9 * 2
    
    while (q_m9 * 214) + (q_m8 * 214) > dominio:
        if q_m8 >= 20: q_m8 -= 10
        elif q_m9 >= 10: q_m9 -= 10; q_m8 = q_m9 * 2
        else: break
            
    dominio_usado = (q_m9 * 214) + (q_m8 * 214)
    rem_domain = dominio - dominio_usado

    q_m7 = [0, 0, 0, 0]
    costs_m7 = [45, 44, 43, 42]
    salud_m8_max = 2010000 * q_m8 * MULT_BESTIA_MONSTRUO

    for i in range(4):
        while rem_domain >= costs_m7[i] * 10:
            salud_actual_m7 = (monsters_db[7][i][1] * q_m7[i]) * MULT_BESTIA_MONSTRUO
            if salud_actual_m7 >= salud_m8_max:
                break
            q_m7[i] += 10
            rem_domain -= costs_m7[i] * 10

    if q_m9 > 0:
        for nombre, _, _ in monsters_db[9]: print(f"{nombre}: {q_m9:,}")
    if q_m8 > 0:
        for nombre, _, _ in monsters_db[8]: print(f"{nombre}: {q_m8:,}")
    for i, (nombre, _, _) in enumerate(monsters_db[7]):
        if q_m7[i] > 0: print(f"{nombre}: {q_m7[i]:,}")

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
            
    entrada_dom = input("Ingresa tu Dominio máximo (opcional): ")
    dominio = int(entrada_dom) if entrada_dom.strip().isdigit() else 0
    
    techo_g9 = generar_tropas(liderazgo)
    generar_monstruos(dominio, techo_g9)