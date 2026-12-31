// ==========================================
// CONFIGURACIÓN GLOBAL
// ==========================================
const MARGEN = 0.9995;

// ORDEN REAL PARA EL ALGORITMO DE CASCADA (Por bloques: S8 -> G8 -> S9 -> G9)
// tipoBonus: "normal" | "monstruo" | "catapulta"
const jerarquiaTropas = [
    { nombre: "S8 LANCERO",   saludBase: 9180,   slots: 1,  tipoBonus: "normal" },
    { nombre: "S8 ARQUERO",   saludBase: 9180,   slots: 1,  tipoBonus: "normal" },
    { nombre: "S8 CABALLO",   saludBase: 18360,  slots: 2,  tipoBonus: "normal" },
    { nombre: "S8 VOLADORA",  saludBase: 183600, slots: 20, tipoBonus: "monstruo" },
    { nombre: "G8 LANCERO",   saludBase: 9180,   slots: 1,  tipoBonus: "normal" },
    { nombre: "G8 ARQUERO",   saludBase: 9180,   slots: 1,  tipoBonus: "normal" },
    { nombre: "G8 CABALLO",   saludBase: 18360,  slots: 2,  tipoBonus: "normal" },
    { nombre: "G8 VOLADORA",  saludBase: 183600, slots: 20, tipoBonus: "normal" },
    { nombre: "S9 LANCERO",   saludBase: 16530,  slots: 1,  tipoBonus: "normal" },
    { nombre: "S9 ARQUERO",   saludBase: 16530,  slots: 1,  tipoBonus: "normal" },
    { nombre: "S9 CABALLO",   saludBase: 33060,  slots: 2,  tipoBonus: "normal" },
    { nombre: "S9 VOLADORA",  saludBase: 330600, slots: 20, tipoBonus: "monstruo" },
    { nombre: "G9 LANCERO",   saludBase: 16530,  slots: 1,  tipoBonus: "normal" },
    { nombre: "G9 ARQUERO",   saludBase: 16530,  slots: 1,  tipoBonus: "normal" },
    { nombre: "G9 CABALLO",   saludBase: 33060,  slots: 2,  tipoBonus: "normal" },
    { nombre: "G9 VOLADORA",  saludBase: 330600, slots: 20, tipoBonus: "normal" }
];

// Catapultas: colchón de ataque, siempre primero (si activas)
const jerarquiaCatapultas = [
    { nombre: "C8 CATAPULTA", saludBase: 91800,  slots: 10, tipoBonus: "catapulta", nivel: 8 },
    { nombre: "C9 CATAPULTA", saludBase: 165300, slots: 10, tipoBonus: "catapulta", nivel: 9 }
];

const monstersDB = {
    9: [["M9 KRAKEN", 3630000, 55], ["M9 FENIX", 3570000, 54], ["M9 DEVASTADOR", 3510000, 53], ["M9 EMBAUCADOR", 3450000, 52]],
    8: [["M8 KRAKEN", 2010000, 55], ["M8 FENIX", 1980000, 54], ["M8 DESVASTADOR", 1950000, 53], ["M8 EMBAUCADOR", 1920000, 52]],
    7: [["M7 VIENTO", 930000, 45], ["M7 DRAGON", 900000, 44], ["M7 COLOSO", 870000, 43], ["M7 ELEFANTE", 840000, 42]]
};

const SALUD_BASE_M7 = [930000, 900000, 870000, 840000];
const COSTS_M7 = [45, 44, 43, 42];
const COSTS_M8 = [55, 54, 53, 52];
const COSTS_M9 = [55, 54, 53, 52];

// ==========================================
// MULTIPLICADORES DINÁMICOS
// ==========================================
function getMultiplicadores() {
    const bonusNormal = parseFloat(document.getElementById('bonus-normal').value);
    const bonusMonstruo = parseFloat(document.getElementById('bonus-monstruos').value);
    if (isNaN(bonusNormal) || bonusNormal < 0 || isNaN(bonusMonstruo) || bonusMonstruo < 0) {
        return null;
    }

    const toggle = document.getElementById('catapulta-toggle').checked;
    let catapulta = 1;
    if (toggle) {
        const bonusCatapulta = parseFloat(document.getElementById('bonus-catapulta').value);
        if (isNaN(bonusCatapulta) || bonusCatapulta < 0) return null;
        catapulta = 1 + bonusCatapulta / 100;
    }

    return {
        normal: 1 + bonusNormal / 100,
        monstruo: 1 + bonusMonstruo / 100,
        catapulta
    };
}

function calcularSalud(saludBase, cantidad, tipoBonus, mults) {
    return saludBase * cantidad * mults[tipoBonus];
}

// ==========================================
// PERSISTENCIA DE INPUTS (localStorage)
// ==========================================
const STORAGE_KEYS = {
    LIDERAZGO:       'tb_calculator_liderazgo',
    DOMINIO:         'tb_calculator_dominio',
    BONUS_NORMAL:    'tb_calculator_bonus_normal',
    BONUS_MONSTRUOS: 'tb_calculator_bonus_monstruos'
};

const CATAPULTA_KEYS = {
    TOGGLE:    'tb_calculator_catapulta_toggle',
    ESCENARIO: 'tb_calculator_catapulta_escenario',
    BONUS:     'tb_calculator_bonus_catapulta'
};

function saveInputs() {
    try {
        localStorage.setItem(STORAGE_KEYS.LIDERAZGO,       document.getElementById('liderazgo').value);
        localStorage.setItem(STORAGE_KEYS.DOMINIO,         document.getElementById('dominio').value);
        localStorage.setItem(STORAGE_KEYS.BONUS_NORMAL,    document.getElementById('bonus-normal').value);
        localStorage.setItem(STORAGE_KEYS.BONUS_MONSTRUOS, document.getElementById('bonus-monstruos').value);
    } catch (e) {
        console.warn('No se pudo guardar en localStorage:', e);
    }
}

function loadInputs() {
    try {
        const lid = localStorage.getItem(STORAGE_KEYS.LIDERAZGO);
        const dom = localStorage.getItem(STORAGE_KEYS.DOMINIO);
        const bn  = localStorage.getItem(STORAGE_KEYS.BONUS_NORMAL);

        // Migración defensiva: bonus_bestia -> bonus_monstruos
        let bm = localStorage.getItem(STORAGE_KEYS.BONUS_MONSTRUOS);
        if (bm === null) {
            const oldBm = localStorage.getItem('tb_calculator_bonus_bestia');
            if (oldBm !== null) {
                localStorage.setItem(STORAGE_KEYS.BONUS_MONSTRUOS, oldBm);
                localStorage.removeItem('tb_calculator_bonus_bestia');
                bm = oldBm;
            }
        }

        if (lid !== null) document.getElementById('liderazgo').value = lid;
        if (dom !== null) document.getElementById('dominio').value = dom;
        if (bn  !== null) document.getElementById('bonus-normal').value = bn;
        if (bm  !== null) document.getElementById('bonus-monstruos').value = bm;
    } catch (e) {
        console.warn('No se pudo cargar desde localStorage:', e);
    }
}

function saveCatapultaConfig() {
    try {
        const toggle = document.getElementById('catapulta-toggle').checked;
        const c8 = document.getElementById('catapulta-c8').checked;
        const c9 = document.getElementById('catapulta-c9').checked;
        const bonus = document.getElementById('bonus-catapulta').value;

        let escenario = "none";
        if (c8 && c9) escenario = "both";
        else if (c8) escenario = "c8";
        else if (c9) escenario = "c9";

        localStorage.setItem(CATAPULTA_KEYS.TOGGLE, toggle ? "1" : "0");
        localStorage.setItem(CATAPULTA_KEYS.ESCENARIO, escenario);
        localStorage.setItem(CATAPULTA_KEYS.BONUS, bonus);
    } catch (e) {
        console.warn('No se pudo guardar config catapultas:', e);
    }
}

function loadCatapultaConfig() {
    try {
        const toggle = localStorage.getItem(CATAPULTA_KEYS.TOGGLE) === "1";
        const escenario = localStorage.getItem(CATAPULTA_KEYS.ESCENARIO) || "none";
        const bonus = localStorage.getItem(CATAPULTA_KEYS.BONUS);

        document.getElementById('catapulta-toggle').checked = toggle;
        document.getElementById('catapulta-c8').checked = (escenario === 'c8' || escenario === 'both');
        document.getElementById('catapulta-c9').checked = (escenario === 'c9' || escenario === 'both');
        if (bonus !== null) document.getElementById('bonus-catapulta').value = bonus;

        updateCatapultaDisabledState();
    } catch (e) {
        console.warn('No se pudo cargar config catapultas:', e);
    }
}

function updateCatapultaDisabledState() {
    const toggle = document.getElementById('catapulta-toggle').checked;
    document.getElementById('catapulta-c8').disabled = !toggle;
    document.getElementById('catapulta-c9').disabled = !toggle;
}

// ==========================================
// JERARQUÍA ACTIVA (según escenario de catapultas)
// ==========================================
function getJerarquiaActiva() {
    const toggle = document.getElementById('catapulta-toggle').checked;
    if (!toggle) return jerarquiaTropas;

    const c8 = document.getElementById('catapulta-c8').checked;
    const c9 = document.getElementById('catapulta-c9').checked;

    const catapultas = jerarquiaCatapultas.filter(c => {
        if (c.nivel === 8 && c8) return true;
        if (c.nivel === 9 && c9) return true;
        return false;
    });

    return [...catapultas, ...jerarquiaTropas];
}

// ==========================================
// LÓGICA DE TROPAS
// ==========================================
function generarTropas(liderazgo, mults, jerarquiaActiva) {
    let low = 0, high = liderazgo;
    let mejorAsignacion = [], mejorSlotsUsados = 0;

    for (let iter = 0; iter < 40; iter++) {
        const mid = (low + high) / 2;
        let asignacion = jerarquiaActiva.map(t => {
            const cant = Math.floor((mid / t.slots) / 10) * 10;
            return { tropa: t, cantidad: cant, salud: 0 };
        });

        asignacion.forEach(a => {
            a.salud = calcularSalud(a.tropa.saludBase, a.cantidad, a.tropa.tipoBonus, mults);
        });

        // Cascada interna: cada bloque debe ser estrictamente menor que el anterior
        for (let i = 1; i < asignacion.length; i++) {
            while (asignacion[i].salud >= asignacion[i-1].salud && asignacion[i].cantidad >= 10) {
                asignacion[i].cantidad -= 10;
                asignacion[i].salud = calcularSalud(
                    asignacion[i].tropa.saludBase,
                    asignacion[i].cantidad,
                    asignacion[i].tropa.tipoBonus,
                    mults
                );
            }
        }

        const slotsUsados = asignacion.reduce((sum, a) => sum + (a.cantidad * a.tropa.slots), 0);
        if (slotsUsados <= liderazgo) {
            if (slotsUsados > mejorSlotsUsados) {
                mejorSlotsUsados = slotsUsados;
                mejorAsignacion = JSON.parse(JSON.stringify(asignacion));
            }
            low = mid;
        } else {
            high = mid;
        }
    }

    // Validación post-cálculo (defensiva): garantizar orden estricto
    validarOrdenTropas(mejorAsignacion, mults);

    const res = {};
    mejorAsignacion.forEach(a => res[a.tropa.nombre] = a.cantidad);
    return res;
}

function validarOrdenTropas(asignacion, mults) {
    for (let i = 1; i < asignacion.length; i++) {
        let guard = 0;
        while (
            asignacion[i].salud >= asignacion[i-1].salud &&
            asignacion[i-1].cantidad >= 10 &&
            guard < 100000
        ) {
            asignacion[i-1].cantidad -= 10;
            asignacion[i-1].salud = calcularSalud(
                asignacion[i-1].tropa.saludBase,
                asignacion[i-1].cantidad,
                asignacion[i-1].tropa.tipoBonus,
                mults
            );
            guard++;
        }
    }
}

// ==========================================
// LÓGICA DE MONSTRUOS
// ==========================================
function generarMonstruos(dominio, techoG9, mults) {
    if (dominio <= 0) return { m9: [0,0,0,0], m8: [0,0,0,0], m7: [0,0,0,0] };

    const multMonstruo = mults.monstruo;

    // 1. Techo M7 (basado en G9 Voladora)
    const maxSaludM7 = techoG9 * MARGEN;
    const maxM7 = SALUD_BASE_M7.map(sb =>
        Math.floor(maxSaludM7 / (sb * multMonstruo) / 10) * 10
    );

    // 2. Techo M8 (basado en M7 Viento real)
    const saludM7Viento = maxM7[0] * SALUD_BASE_M7[0] * multMonstruo;
    const maxSaludM8 = saludM7Viento * MARGEN;
    const maxM8 = monstersDB[8].map(m =>
        Math.floor(maxSaludM8 / (m[1] * multMonstruo) / 10) * 10
    );

    // 3. Techo M9 (basado en M8 Embaucador real)
    const saludM8Embaucador = maxM8[3] * 1920000 * multMonstruo;
    const maxSaludM9 = saludM8Embaucador * MARGEN;
    const maxM9 = monstersDB[9].map(m =>
        Math.floor(maxSaludM9 / (m[1] * multMonstruo) / 10) * 10
    );

    // 4. Llenar M9 y M8 (completos, máxima cantidad)
    let qM9 = [...maxM9];
    let qM8 = [...maxM8];

    let reqDom = 0;
    for (let i = 0; i < 4; i++) reqDom += (qM9[i] + qM8[i]) * COSTS_M9[i];

    while (reqDom > dominio) {
        let reduced = false;
        for (let i = 0; i < 4; i++) {
            if (qM9[i] >= 10) { qM9[i] -= 10; reqDom -= 10 * COSTS_M9[i]; reduced = true; break; }
        }
        if (!reduced) {
            for (let i = 0; i < 4; i++) {
                if (qM8[i] >= 10) { qM8[i] -= 10; reqDom -= 10 * COSTS_M8[i]; reduced = true; break; }
            }
        }
        if (!reduced) break;
    }

    let remDominio = dominio - reqDom;

    // 5. Llenar M7 SIN cascada: cada tipo hasta su techo (maxM7[i]), limitado por dominio.
    // Orden de llenado: Viento -> Dragon -> Coloso -> Elefante (mejor ratio salud/dominio).
    let qM7 = [0, 0, 0, 0];
    for (let i = 0; i < 4 && remDominio > 0; i++) {
        const maxAffordable = Math.floor(remDominio / COSTS_M7[i] / 10) * 10;
        const units = Math.min(maxM7[i], maxAffordable);
        qM7[i] = units;
        remDominio -= units * COSTS_M7[i];
    }

    return { m9: qM9, m8: qM8, m7: qM7 };
}

// ==========================================
// TRADUCCIONES Y ESTILOS
// ==========================================
function traducirTexto(texto, lang) {
    if (lang !== 'en') return texto;
    const mapa = {
        "LANCERO": "SPEARMAN", "ARQUERO": "ARCHER", "CABALLO": "CAVALRY",
        "VOLADORA": "FLYER", "CATAPULTA": "CATAPULT",
        "FENIX": "PHOENIX", "DEVASTADOR": "DEVASTATOR",
        "EMBAUCADOR": "ENCHANTER", "VIENTO": "WIND", "COLOSO": "COLOSSUS", "ELEFANTE": "ELEPHANT"
    };
    let traducido = texto;
    for (const [es, en] of Object.entries(mapa)) {
        traducido = traducido.replace(new RegExp(es, 'g'), en);
    }
    return traducido;
}

function getBadgeClass(nombre) {
    if (nombre.includes("C8 ")) return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700";
    if (nombre.includes("C9 ")) return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700";
    if (nombre.includes("S8 ")) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700";
    if (nombre.includes("G8 ")) return "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300 border-teal-300 dark:border-teal-700";
    if (nombre.includes("S9 ")) return "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-300 dark:border-amber-700";
    if (nombre.includes("G9 ")) return "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 border-orange-300 dark:border-orange-700";
    if (nombre.includes("M7 ")) return "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 border-rose-300 dark:border-rose-700";
    if (nombre.includes("M8 ")) return "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-700";
    if (nombre.includes("M9 ")) return "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 border-purple-300 dark:border-purple-700";
    return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
}

function formatSalud(n) {
    if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
    if (n >= 1e9)  return (n / 1e9).toFixed(2)  + 'B';
    if (n >= 1e6)  return (n / 1e6).toFixed(2)  + 'M';
    if (n >= 1e3)  return (n / 1e3).toFixed(2)  + 'K';
    return n.toLocaleString();
}

// ==========================================
// RENDERIZADO VISUAL (HTML)
// ==========================================
function renderizarResultados(tropasRes, monstruosRes, mults, liderazgo, dominio, jerarquiaActiva) {
    const container = document.getElementById('contenido-resultados');

    // --- Uso de Liderazgo y Dominio ---
    let usedLiderazgo = 0;
    jerarquiaActiva.forEach(t => {
        usedLiderazgo += (tropasRes[t.nombre] || 0) * t.slots;
    });

    let usedDominio = 0;
    monstruosRes.m9.forEach((c, i) => usedDominio += c * COSTS_M9[i]);
    monstruosRes.m8.forEach((c, i) => usedDominio += c * COSTS_M8[i]);
    monstruosRes.m7.forEach((c, i) => usedDominio += c * COSTS_M7[i]);

    const pctLiderazgo = liderazgo > 0 ? Math.round((usedLiderazgo / liderazgo) * 100) : 0;
    const pctDominio   = dominio   > 0 ? Math.round((usedDominio   / dominio)   * 100) : 0;

    const labelLiderazgo = currentLang === 'es' ? 'Liderazgo usado' : 'Leadership used';
    const labelDominio   = currentLang === 'es' ? 'Dominio usado'  : 'Dominance used';

    let html = '';

    // --- Barra de uso de recursos ---
    html += `<div class="mb-6 space-y-3">`;
    html += `
        <div>
            <div class="flex justify-between text-sm mb-1">
                <span class="font-semibold text-gray-700 dark:text-gray-300">${labelLiderazgo}</span>
                <span class="font-mono text-gray-700 dark:text-gray-300">${pctLiderazgo}% — ${usedLiderazgo.toLocaleString()} / ${liderazgo.toLocaleString()}</span>
            </div>
            <div class="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div class="h-full bg-amber-500 dark:bg-amber-400 rounded-full transition-all" style="width: ${pctLiderazgo}%"></div>
            </div>
        </div>
        <div>
            <div class="flex justify-between text-sm mb-1">
                <span class="font-semibold text-gray-700 dark:text-gray-300">${labelDominio}</span>
                <span class="font-mono text-gray-700 dark:text-gray-300">${pctDominio}% — ${usedDominio.toLocaleString()} / ${dominio.toLocaleString()}</span>
            </div>
            <div class="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div class="h-full bg-purple-500 dark:bg-purple-400 rounded-full transition-all" style="width: ${pctDominio}%"></div>
            </div>
        </div>
    `;
    html += `</div>`;

    // --- Grid de resultados ---
    html += '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">';

    html += '<div class="space-y-2">';
    const crearFila = (nombre, cantidad) => {
        if (cantidad <= 0) return '';
        const t = jerarquiaActiva.find(x => x.nombre === nombre);
        if (!t) return '';
        const salud = calcularSalud(t.saludBase, cantidad, t.tipoBonus, mults);
        const nombreTrad = traducirTexto(nombre, currentLang);
        const partes = nombreTrad.split(' ');
        const tier = partes[0];
        const tipo = partes.slice(1).join(' ');
        return `
            <div class="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors">
                <div class="flex items-center gap-3">
                    <span class="text-xs font-bold px-2 py-1 rounded border ${getBadgeClass(nombre)}">${tier}</span>
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300">${tipo}</span>
                </div>
                <div class="flex items-center gap-4 text-right">
                    <span class="font-mono text-xs text-gray-500 dark:text-gray-400" title="${salud.toLocaleString()}">${formatSalud(salud)}</span>
                    <span class="font-mono font-bold text-lg text-emerald-600 dark:text-emerald-400">${cantidad.toLocaleString()}</span>
                </div>
            </div>
        `;
    };

    const ordenVisualTropas = [
        "C8 CATAPULTA", "C9 CATAPULTA",
        "S8 LANCERO", "S8 ARQUERO", "G8 LANCERO", "G8 ARQUERO",
        "S9 LANCERO", "S9 ARQUERO", "G9 LANCERO", "G9 ARQUERO",
        "S8 CABALLO", "G8 CABALLO", "S9 CABALLO", "G9 CABALLO",
        "S8 VOLADORA", "G8 VOLADORA", "S9 VOLADORA", "G9 VOLADORA"
    ];
    ordenVisualTropas.forEach(t => { html += crearFila(t, tropasRes[t] || 0); });
    html += '</div>';

    html += '<div class="space-y-2">';
    const crearFilaMonstruo = (nombre, cantidad, saludBase) => {
        if (cantidad <= 0) return '';
        const salud = saludBase * cantidad * mults.monstruo;
        const nombreTrad = traducirTexto(nombre, currentLang);
        const partes = nombreTrad.split(' ');
        const tier = partes[0];
        const tipo = partes.slice(1).join(' ');
        return `
            <div class="flex justify-between items-center p-3 rounded-lg bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/30 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">
                <div class="flex items-center gap-3">
                    <span class="text-xs font-bold px-2 py-1 rounded border ${getBadgeClass(nombre)}">${tier}</span>
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300">${tipo}</span>
                </div>
                <div class="flex items-center gap-4 text-right">
                    <span class="font-mono text-xs text-gray-500 dark:text-gray-400" title="${salud.toLocaleString()}">${formatSalud(salud)}</span>
                    <span class="font-mono font-bold text-lg text-purple-600 dark:text-purple-400">${cantidad.toLocaleString()}</span>
                </div>
            </div>
        `;
    };

    monstersDB[9].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m9[i], m[1]); });
    monstersDB[8].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m8[i], m[1]); });
    monstersDB[7].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m7[i], m[1]); });
    html += '</div>';

    html += '</div>';
    container.innerHTML = html;

    const textoResultados = generarTextoResultados(tropasRes, monstruosRes);
    document.getElementById('texto-resultados').value = textoResultados;
    document.getElementById('exportar-resultados').classList.remove('hidden');
}

// ==========================================
// FLUJO PRINCIPAL
// ==========================================
function generarStack() {
    const liderazgo = parseInt(document.getElementById('liderazgo').value) || 0;
    const dominio = parseInt(document.getElementById('dominio').value) || 0;

    if (liderazgo <= 0 || dominio <= 0) {
        alert(currentLang === 'es'
            ? "Por favor, ingresa Liderazgo y Dominio válidos."
            : "Please enter valid Leadership and Dominance values.");
        return;
    }

    const toggle = document.getElementById('catapulta-toggle').checked;
    if (toggle) {
        const c8 = document.getElementById('catapulta-c8').checked;
        const c9 = document.getElementById('catapulta-c9').checked;
        if (!c8 && !c9) {
            alert(currentLang === 'es'
                ? "Seleccioná al menos una catapulta (C8 o C9)."
                : "Select at least one catapult (C8 or C9).");
            return;
        }
        const bc = parseFloat(document.getElementById('bonus-catapulta').value);
        if (isNaN(bc) || bc < 0) {
            alert(currentLang === 'es'
                ? "Ingresá un bonus de catapultas válido (≥ 0)."
                : "Enter a valid catapult bonus (≥ 0).");
            return;
        }
    }

    const mults = getMultiplicadores();
    if (!mults) {
        alert(currentLang === 'es'
            ? "Por favor, ingresa los bonus de salud válidos (mayores o iguales a 0)."
            : "Please enter valid health bonuses (greater than or equal to 0).");
        return;
    }

    saveInputs();
    saveCatapultaConfig();

    const jerarquiaActiva = getJerarquiaActiva();
    const tropasRes = generarTropas(liderazgo, mults, jerarquiaActiva);
    const techoG9 = calcularSalud(330600, tropasRes['G9 VOLADORA'] || 0, 'normal', mults);
    const monstruosRes = generarMonstruos(dominio, techoG9, mults);

    renderizarResultados(tropasRes, monstruosRes, mults, liderazgo, dominio, jerarquiaActiva);
    document.getElementById('resultados').classList.remove('hidden');
    document.getElementById('resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================================
// INTERNACIONALIZACIÓN Y TEMA
// ==========================================
const translations = {
    es: {
        title: "Calculadora de Stacking",
        leadership_label: "Liderazgo",
        dominance_label: "Dominio",
        bonus_normal_label: "Bonus salud tropas normales (%)",
        bonus_monstruos_label: "Bonus salud monstruos (%)",
        catapult_toggle_label: "Usar catapultas",
        catapult_scenario_label: "Escenario catapultas",
        catapult_c8_label: "C8 Catapulta",
        catapult_c9_label: "C9 Catapulta",
        bonus_catapulta_label: "Bonus catapultas (%)",
        calculate_button: "Calcular Ejército",
        results_header: "Tu Ejército",
        export_label: "Resultados en texto (copiar y pegar):",
        copy_button: "Copiar al portapapeles",
        disclaimer: "Nota: Calculadora optimizada para tropas T8, T9, catapultas C8/C9 y monstruos de Nivel 7, 8 y 9. Los bonus de salud son configurables y se guardan en tu navegador.",
        summary_title: "¿Cómo funciona el Stacking?",
        summary_text: "El juego ataca al escuadrón con la mayor cantidad de salud total. Para proteger tus tropas más fuertes y hacer que las más débiles absorban el daño primero, esta calculadora ajusta las cantidades matemáticamente para forzar un orden de muerte específico. Además, optimiza los monstruos usando la salud de tu G9 Voladora como techo máximo para garantizar que mueran en el orden correcto (M7 > M8 > M9) antes de afectar a tus tropas. Las catapultas, si se activan, son el techo del stack y mueren primero."
    },
    en: {
        title: "Stacking Calculator",
        leadership_label: "Leadership",
        dominance_label: "Dominance",
        bonus_normal_label: "Health bonus normal troops (%)",
        bonus_monstruos_label: "Health bonus monsters (%)",
        catapult_toggle_label: "Use catapults",
        catapult_scenario_label: "Catapult scenario",
        catapult_c8_label: "C8 Catapult",
        catapult_c9_label: "C9 Catapult",
        bonus_catapulta_label: "Bonus catapults (%)",
        calculate_button: "Calculate Army",
        results_header: "Your Army",
        export_label: "Text results (copy & paste):",
        copy_button: "Copy to clipboard",
        disclaimer: "Note: Calculator optimized for T8, T9 troops, C8/C9 catapults and Level 7, 8, 9 monsters. Health bonuses are configurable and saved in your browser.",
        summary_title: "How does Stacking work?",
        summary_text: "The game targets the squad with the highest total health. To protect your strongest troops and let weaker ones absorb damage first, this calculator mathematically adjusts quantities to force a specific death order. It also optimizes monsters using your G9 Flyer's health as the maximum cap to ensure they die in the correct order (M7 > M8 > M9) before affecting your troops. Catapults, if enabled, are the top of the stack and die first."
    }
};

let currentLang = 'es';

function applyLanguage(lang) {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
            el.textContent = translations[lang][key];
        }
    });
    if (!document.getElementById('resultados').classList.contains('hidden')) {
        generarStack();
    }
}

function toggleLanguage() {
    currentLang = currentLang === 'es' ? 'en' : 'es';
    applyLanguage(currentLang);
}

function toggleTheme() {
    const html = document.documentElement;
    if (html.classList.contains('dark')) html.classList.remove('dark');
    else html.classList.add('dark');
}

// ==========================================
// EXPORTAR RESULTADOS A TEXTO
// ==========================================
function generarTextoResultados(tropasRes, monstruosRes) {
    const liderazgo = document.getElementById('liderazgo').value;
    const dominio = document.getElementById('dominio').value;
    const bn = document.getElementById('bonus-normal').value;
    const bm = document.getElementById('bonus-monstruos').value;
    const toggle = document.getElementById('catapulta-toggle').checked;
    const bc = document.getElementById('bonus-catapulta').value;

    let texto = `=== CALCULADORA STACKING TOTAL BATTLE ===\n`;
    texto += `Liderazgo: ${liderazgo} | Dominio: ${dominio}\n`;
    texto += `Bonus normal: +${bn}% | Bonus monstruos: +${bm}%`;
    if (toggle) texto += ` | Bonus catapultas: +${bc}%`;
    texto += `\n`;
    texto += `Fecha: ${new Date().toLocaleString()}\n`;
    texto += `=========================================\n\n`;

    texto += `--- TROPAS ---\n`;
    const ordenVisual = [
        "C8 CATAPULTA", "C9 CATAPULTA",
        "S8 LANCERO", "S8 ARQUERO", "G8 LANCERO", "G8 ARQUERO",
        "S9 LANCERO", "S9 ARQUERO", "G9 LANCERO", "G9 ARQUERO",
        "S8 CABALLO", "G8 CABALLO", "S9 CABALLO", "G9 CABALLO",
        "S8 VOLADORA", "G8 VOLADORA", "S9 VOLADORA", "G9 VOLADORA"
    ];
    ordenVisual.forEach(t => {
        if (tropasRes[t] && tropasRes[t] > 0) texto += `${t}: ${tropasRes[t].toLocaleString()}\n`;
    });

    texto += `\n--- MONSTRUOS M9 ---\n`;
    monstersDB[9].forEach((m, i) => {
        if (monstruosRes.m9[i] > 0) texto += `${m[0]}: ${monstruosRes.m9[i]}\n`;
    });

    texto += `\n--- MONSTRUOS M8 ---\n`;
    monstersDB[8].forEach((m, i) => {
        if (monstruosRes.m8[i] > 0) texto += `${m[0]}: ${monstruosRes.m8[i]}\n`;
    });

    texto += `\n--- MONSTRUOS M7 ---\n`;
    monstersDB[7].forEach((m, i) => {
        if (monstruosRes.m7[i] > 0) texto += `${m[0]}: ${monstruosRes.m7[i]}\n`;
    });

    return texto;
}

function copiarResultados() {
    const textarea = document.getElementById('texto-resultados');
    textarea.select();
    textarea.setSelectionRange(0, 99999);
    navigator.clipboard.writeText(textarea.value).then(() => {
        const btn = document.getElementById('btn-copiar');
        const textoOriginal = btn.innerHTML;
        btn.innerHTML = '✓ Copiado!';
        btn.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
        btn.classList.add('bg-green-600');
        setTimeout(() => {
            btn.innerHTML = textoOriginal;
            btn.classList.remove('bg-green-600');
            btn.classList.add('bg-emerald-600', 'hover:bg-emerald-700');
        }, 2000);
    }).catch(err => {
        console.error('Error al copiar:', err);
        alert('No se pudo copiar. Seleccioná el texto manualmente.');
    });
}

document.addEventListener('DOMContentLoaded', () => {
    applyLanguage('es');
    loadInputs();
    loadCatapultaConfig();

    document.getElementById('lang-toggle').addEventListener('click', toggleLanguage);
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    ['liderazgo', 'dominio', 'bonus-normal', 'bonus-monstruos'].forEach(id => {
        document.getElementById(id).addEventListener('change', saveInputs);
    });

    ['catapulta-toggle', 'catapulta-c8', 'catapulta-c9', 'bonus-catapulta'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            if (id === 'catapulta-toggle') updateCatapultaDisabledState();
            saveCatapultaConfig();
        });
    });
});