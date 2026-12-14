import math

# ==========================================
# CONFIGURACIÓN GLOBAL
# ==========================================
MULT_GUARDIA_ESP_NORMAL = 12.96
MULT_BESTIA_MONSTRUO = 13.96

jerarquia_tropas = [
    {"nombre": "S8 LANCERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "S8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "S8 CABALLO",   "salud_base": 18360,  "slots": 2,  "es_bestia": False},
    {"nombre": "S8 VOLADORA",  "salud_base": 183600, "slots": 20, "es_bestia": True},
    {"nombre": "G8 LANCERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "G8 ARQUERO",   "salud_base": 9180,   "slots": 1,  "es_bestia": False},
    {"nombre": "G8 CABALLO",   "salud_base": 18360,  "slots": 2,  "es_bestia": False},
    {"nombre": "G8 VOLADORA",  "salud_base": 183600, "slots": 20, "es_bestia": False},
    {"nombre": "S9 LANCERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "S9 ARQUERO",   "salud_base": 16530,  "slots": 1,  "es_bestia": False},
    {"nombre": "S9 CABALLO",   "salud_base": 33060,  "slots": 2,  "es_bestia": False},
    {"nombre": "S9 VOLADORA",  "salud_base": 330600, "slots": 20, "es_bestia": True},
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
# GENERADOR DE TROPAS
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

        for a in asignacion:
            a["salud"] = calcular_salud(a["tropa"]["salud_base"], a["cantidad"], a["tropa"]["es_bestia"])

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
# GENERADOR DE MONSTRUOS (LÓGICA CORREGIDA)
# ==========================================
def generar_monstruos(dominio, techo_salud_g9):
    if dominio <= 0: return
    print(f"\n--- MONSTRUOS ---")
    print(f"(Techo máximo G9 Voladora: {techo_salud_g9:,.0f})")
    
    # 1. Calcular límites máximos en cascada
    max_salud_m7 = techo_salud_g9 * 0.99
    max_m7_viento = int(max_salud_m7 / (930000 * MULT_BESTIA_MONSTRUO))
    
    max_salud_m8 = (max_m7_viento * 930000 * MULT_BESTIA_MONSTRUO) * 0.99
    max_m8 = int(max_salud_m8 / (2010000 * MULT_BESTIA_MONSTRUO))
    
    max_salud_m9 = (max_m8 * 2010000 * MULT_BESTIA_MONSTRUO) * 0.99
    max_m9 = int(max_salud_m9 / (3630000 * MULT_BESTIA_MONSTRUO))
    
    q_m9 = max_m9
    q_m8 = max_m8
    
    # Verificar que el dominio alcance
    req_dom = (q_m9 * 214) + (q_m8 * 214)
    while req_dom > dominio:
        if q_m9 > 0:
            q_m9 -= 1
        elif q_m8 > 0:
            q_m8 -= 1
        else:
            break
        req_dom = (q_m9 * 214) + (q_m8 * 214)

    rem_domain = dominio - req_dom
    
    # 2. Calcular la salud del M8 actual para usarla como objetivo
    salud_m8 = 2010000 * q_m8 * MULT_BESTIA_MONSTRUO
    
    # 3. Calcular el MÍNIMO de cada M7 para superar al M8
    min_m7 = [
        math.ceil(salud_m8 / (930000 * MULT_BESTIA_MONSTRUO)),
        math.ceil(salud_m8 / (900000 * MULT_BESTIA_MONSTRUO)),
        math.ceil(salud_m8 / (870000 * MULT_BESTIA_MONSTRUO)),
        math.ceil(salud_m8 / (840000 * MULT_BESTIA_MONSTRUO))
    ]
    
    costs_m7 = [45, 44, 43, 42]
    q_m7 = [0, 0, 0, 0]
    
    # 4. Llenar secuencialmente hasta cumplir el mínimo o acabarse el dominio
    for i in range(4):
        max_posible = rem_domain // costs_m7[i]
        # Tomamos el mínimo necesario, o el máximo que podamos pagar
        q_m7[i] = min(min_m7[i], max_posible)
        rem_domain -= q_m7[i] * costs_m7[i]
        
    # 5. Si después de cumplir los mínimos sobra dominio, se reparte
    if rem_domain > 0:
        added = True
        while added:
            added = False
            for i in range(4):
                if rem_domain >= costs_m7[i]:
                    q_m7[i] += 1
                    rem_domain -= costs_m7[i]
                    added = True

    # Imprimir resultados
    if q_m9 > 0:
        for nombre, _, _ in monsters_db[9]: print(f"{nombre}: {q_m9:,}")
    if q_m8 > 0:
        for nombre, _, _ in monsters_db[8]: print(f"{nombre}: {q_m8:,}")
        
    print(f"M7 VIENTO: {q_m7[0]:,}")
    print(f"M7 DRAGON: {q_m7[1]:,}")
    print(f"M7 COLOSO: {q_m7[2]:,}")
    print(f"M7 ELEFANTE: {q_m7[3]:,}")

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