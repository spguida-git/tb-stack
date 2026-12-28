// ==========================================
// CONFIGURACIÓN GLOBAL
// ==========================================
const MARGEN = 0.9995;

// ORDEN REAL PARA EL ALGORITMO DE CASCADA (Por bloques: S8 -> G8 -> S9 -> G9)
const jerarquiaTropas = [
    { nombre: "S8 LANCERO",   saludBase: 9180,   slots: 1,  esBestia: false },
    { nombre: "S8 ARQUERO",   saludBase: 9180,   slots: 1,  esBestia: false },
    { nombre: "S8 CABALLO",   saludBase: 18360,  slots: 2,  esBestia: false },
    { nombre: "S8 VOLADORA",  saludBase: 183600, slots: 20, esBestia: true },
    { nombre: "G8 LANCERO",   saludBase: 9180,   slots: 1,  esBestia: false },
    { nombre: "G8 ARQUERO",   saludBase: 9180,   slots: 1,  esBestia: false },
    { nombre: "G8 CABALLO",   saludBase: 18360,  slots: 2,  esBestia: false },
    { nombre: "G8 VOLADORA",  saludBase: 183600, slots: 20, esBestia: false },
    { nombre: "S9 LANCERO",   saludBase: 16530,  slots: 1,  esBestia: false },
    { nombre: "S9 ARQUERO",   saludBase: 16530,  slots: 1,  esBestia: false },
    { nombre: "S9 CABALLO",   saludBase: 33060,  slots: 2,  esBestia: false },
    { nombre: "S9 VOLADORA",  saludBase: 330600, slots: 20, esBestia: true },
    { nombre: "G9 LANCERO",   saludBase: 16530,  slots: 1,  esBestia: false },
    { nombre: "G9 ARQUERO",   saludBase: 16530,  slots: 1,  esBestia: false },
    { nombre: "G9 CABALLO",   saludBase: 33060,  slots: 2,  esBestia: false },
    { nombre: "G9 VOLADORA",  saludBase: 330600, slots: 20, esBestia: false }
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
    const bonusBestia = parseFloat(document.getElementById('bonus-bestia').value);
    if (isNaN(bonusNormal) || bonusNormal < 0 || isNaN(bonusBestia) || bonusBestia < 0) {
        return null;
    }
    return {
        normal: 1 + bonusNormal / 100,
        bestia: 1 + bonusBestia / 100
    };
}

function calcularSalud(saludBase, cantidad, esBestia, mults) {
    const mult = esBestia ? mults.bestia : mults.normal;
    return saludBase * cantidad * mult;
}

// ==========================================
// PERSISTENCIA DE INPUTS (localStorage)
// ==========================================
const STORAGE_KEYS = {
    LIDERAZGO:    'tb_calculator_liderazgo',
    DOMINIO:      'tb_calculator_dominio',
    BONUS_NORMAL: 'tb_calculator_bonus_normal',
    BONUS_BESTIA: 'tb_calculator_bonus_bestia'
};

function saveInputs() {
    try {
        localStorage.setItem(STORAGE_KEYS.LIDERAZGO,    document.getElementById('liderazgo').value);
        localStorage.setItem(STORAGE_KEYS.DOMINIO,      document.getElementById('dominio').value);
        localStorage.setItem(STORAGE_KEYS.BONUS_NORMAL, document.getElementById('bonus-normal').value);
        localStorage.setItem(STORAGE_KEYS.BONUS_BESTIA, document.getElementById('bonus-bestia').value);
    } catch (e) {
        console.warn('No se pudo guardar en localStorage:', e);
    }
}

function loadInputs() {
    try {
        const lid   = localStorage.getItem(STORAGE_KEYS.LIDERAZGO);
        const dom   = localStorage.getItem(STORAGE_KEYS.DOMINIO);
        const bn    = localStorage.getItem(STORAGE_KEYS.BONUS_NORMAL);
        const bb    = localStorage.getItem(STORAGE_KEYS.BONUS_BESTIA);
        if (lid !== null) document.getElementById('liderazgo').value    = lid;
        if (dom !== null) document.getElementById('dominio').value      = dom;
        if (bn  !== null) document.getElementById('bonus-normal').value = bn;
        if (bb  !== null) document.getElementById('bonus-bestia').value = bb;
    } catch (e) {
        console.warn('No se pudo cargar desde localStorage:', e);
    }
}

// ==========================================
// LÓGICA DE TROPAS
// ==========================================
function generarTropas(liderazgo, mults) {
    let low = 0, high = liderazgo;
    let mejorAsignacion = [], mejorSlotsUsados = 0;

    for (let iter = 0; iter < 40; iter++) {
        const mid = (low + high) / 2;
        let asignacion = jerarquiaTropas.map(t => {
            const cant = Math.floor((mid / t.slots) / 10) * 10;
            return { tropa: t, cantidad: cant, salud: 0 };
        });

        asignacion.forEach(a => {
            a.salud = calcularSalud(a.tropa.saludBase, a.cantidad, a.tropa.esBestia, mults);
        });

        // Cascada interna: cada bloque debe ser estrictamente menor que el anterior
        for (let i = 1; i < asignacion.length; i++) {
            while (asignacion[i].salud >= asignacion[i-1].salud && asignacion[i].cantidad >= 10) {
                asignacion[i].cantidad -= 10;
                asignacion[i].salud = calcularSalud(
                    asignacion[i].tropa.saludBase,
                    asignacion[i].cantidad,
                    asignacion[i].tropa.esBestia,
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
                asignacion[i-1].tropa.esBestia,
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

    const multBestia = mults.bestia;

    // 1. Techo M7 (basado en G9 Voladora)
    const maxSaludM7 = techoG9 * MARGEN;
    const maxM7 = SALUD_BASE_M7.map(sb =>
        Math.floor(maxSaludM7 / (sb * multBestia) / 10) * 10
    );

    // 2. Techo M8 (basado en M7 Viento real)
    const saludM7Viento = maxM7[0] * SALUD_BASE_M7[0] * multBestia;
    const maxSaludM8 = saludM7Viento * MARGEN;
    const maxM8 = monstersDB[8].map(m =>
        Math.floor(maxSaludM8 / (m[1] * multBestia) / 10) * 10
    );

    // 3. Techo M9 (basado en M8 Embaucador real)
    const saludM8Embaucador = maxM8[3] * 1920000 * multBestia;
    const maxSaludM9 = saludM8Embaucador * MARGEN;
    const maxM9 = monstersDB[9].map(m =>
        Math.floor(maxSaludM9 / (m[1] * multBestia) / 10) * 10
    );

    // 4. Llenar M9 y M8 (completos, máxima cantidad)
    let qM9 = [...maxM9];
    let qM8 = [...maxM8];

    let reqDom = 0;
    for (let i = 0; i < 4; i++) reqDom += (qM9[i] + qM8[i]) * COSTS_M9[i];

    while (reqDom > dominio) {
        let reduced = false;
        // Reducir M9 primero (empezando por el más caro: Kraken)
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

    // 5. Calcular minM7 (mínimo para superar al M8 Kraken)
    const saludM8Kraken = qM8[0] * 2010000 * multBestia;
    const minM7 = SALUD_BASE_M7.map(sb =>
        Math.ceil(saludM8Kraken / (sb * multBestia) / 10) * 10
    );

    // 6. Determinar cuántos tipos de M7 pueden alcanzar el mínimo
    let validCount = 4;
    while (validCount > 0) {
        let needed = 0;
        for (let i = 0; i < validCount; i++) needed += minM7[i] * COSTS_M7[i];
        if (needed <= remDominio) break;
        validCount--;
    }

    // 7. Llenar tipos válidos hasta el mínimo
    let qM7 = [0, 0, 0, 0];
    for (let i = 0; i < validCount; i++) {
        qM7[i] = minM7[i];
        remDominio -= minM7[i] * COSTS_M7[i];
    }

        // 8. Sobrante al último tipo válido (hasta su techo)
    if (validCount > 0 && remDominio > 0) {
        const lastType = validCount - 1;
        let capHealth;
        if (lastType === 0) {
            capHealth = techoG9 * MARGEN;
        } else {
            capHealth = qM7[lastType - 1] * SALUD_BASE_M7[lastType - 1] * multBestia;
        }
        const capUnits = Math.floor(capHealth / (SALUD_BASE_M7[lastType] * multBestia) / 10) * 10;
        const capFinal = Math.min(maxM7[lastType], capUnits);

        while (remDominio >= COSTS_M7[lastType] && qM7[lastType] < capFinal) {
            qM7[lastType] += 10;
            remDominio -= 10 * COSTS_M7[lastType];
        }

        // Distribuir hacia atrás si aún sobra
        for (let i = lastType - 1; i >= 0 && remDominio > 0; i--) {
            let capH;
            if (i === 0) {
                capH = techoG9 * MARGEN;
            } else {
                capH = qM7[i - 1] * SALUD_BASE_M7[i - 1] * multBestia;
            }
            const capU = Math.floor(capH / (SALUD_BASE_M7[i] * multBestia) / 10) * 10;
            const capF = Math.min(maxM7[i], capU);
            while (remDominio >= COSTS_M7[i] && qM7[i] < capF) {
                qM7[i] += 10;
                remDominio -= 10 * COSTS_M7[i];
            }
        }
    }

    // 8b. NUEVO: Si aún sobra dominio, agregar M7 "sobrantes" (Coloso, Elefante)
    // aunque no superen al M8 Kraken. Respetan cascada interna (menor que el anterior).
    for (let i = validCount; i < 4 && remDominio > 0; i++) {
        // Techo por cascada interna: menor que el anterior con unidades
        let j = i - 1;
        while (j >= 0 && qM7[j] === 0) j--;
        let capHealth;
        if (j >= 0) {
            capHealth = qM7[j] * SALUD_BASE_M7[j] * multBestia;
        } else {
            capHealth = techoG9 * MARGEN;
        }
        const capUnits = Math.floor(capHealth / (SALUD_BASE_M7[i] * multBestia) / 10) * 10;
        const capFinal = Math.min(maxM7[i], capUnits);

        while (remDominio >= COSTS_M7[i] && qM7[i] < capFinal) {
            qM7[i] += 10;
            remDominio -= 10 * COSTS_M7[i];
        }
    }

    // 9. Validación post-cálculo: cascada interna M7 (Viento > Dragón > Coloso > Elefante)
    for (let i = 1; i < 4; i++) {
        if (qM7[i] === 0) continue;
        let j = i - 1;
        while (j >= 0 && qM7[j] === 0) j--;
        let prevHealth = (j >= 0)
            ? qM7[j] * SALUD_BASE_M7[j] * multBestia
            : techoG9;
        let currHealth = qM7[i] * SALUD_BASE_M7[i] * multBestia;
        let guard = 0;
        while (currHealth >= prevHealth && qM7[i] >= 10 && guard < 100000) {
            qM7[i] -= 10;
            currHealth = qM7[i] * SALUD_BASE_M7[i] * multBestia;
            guard++;
        }
        // Solo eliminar si es un M7 "válido" (índice < validCount) y quedó bajo el mínimo.
        // Los sobrantes (índice >= validCount) se mantienen aunque no superen al M8.
        if (i < validCount && qM7[i] < minM7[i]) qM7[i] = 0;
    }

    // 10. Validación post-cálculo: M8 Kraken < M7 más débil con unidades.
    // Solo aplicar a los M7 "válidos" (índices < validCount).
    // Los sobrantes se aceptan explícitamente aunque no superen al M8.
    const saludM8KrakenActual = qM8[0] * 2010000 * multBestia;
    for (let i = validCount - 1; i >= 0; i--) {
        if (qM7[i] > 0) {
            const saludM7Actual = qM7[i] * SALUD_BASE_M7[i] * multBestia;
            if (saludM7Actual <= saludM8KrakenActual) {
                qM7[i] = 0;
            }
        }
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
        "VOLADORA": "FLYER", "FENIX": "PHOENIX", "DEVASTADOR": "DEVASTATOR",
        "EMBAUCADOR": "ENCHANTER", "VIENTO": "WIND", "COLOSO": "COLOSSUS", "ELEFANTE": "ELEPHANT"
    };
    let traducido = texto;
    for (const [es, en] of Object.entries(mapa)) {
        traducido = traducido.replace(new RegExp(es, 'g'), en);
    }
    return traducido;
}

function getBadgeClass(nombre) {
    if (nombre.includes("S8 ")) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700";
    if (nombre.includes("G8 ")) return "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300 border-teal-300 dark:border-teal-700";
    if (nombre.includes("S9 ")) return "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-300 dark:border-amber-700";
    if (nombre.includes("G9 ")) return "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 border-orange-300 dark:border-orange-700";
    if (nombre.includes("M7 ")) return "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 border-rose-300 dark:border-rose-700";
    if (nombre.includes("M8 ")) return "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-700";
    if (nombre.includes("M9 ")) return "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 border-purple-300 dark:border-purple-700";
    return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
}

// ==========================================
// RENDERIZADO VISUAL (HTML)
// ==========================================
function renderizarResultados(tropasRes, monstruosRes) {
    const container = document.getElementById('contenido-resultados');
    let html = '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">';

    html += '<div class="space-y-2">';
    const crearFila = (nombre, cantidad) => {
        if (cantidad <= 0) return '';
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
                <span class="font-mono font-bold text-lg text-emerald-600 dark:text-emerald-400">${cantidad.toLocaleString()}</span>
            </div>
        `;
    };

    const ordenVisualTropas = [
        "S8 LANCERO", "S8 ARQUERO", "G8 LANCERO", "G8 ARQUERO",
        "S9 LANCERO", "S9 ARQUERO", "G9 LANCERO", "G9 ARQUERO",
        "S8 CABALLO", "G8 CABALLO", "S9 CABALLO", "G9 CABALLO",
        "S8 VOLADORA", "G8 VOLADORA", "S9 VOLADORA", "G9 VOLADORA"
    ];

    ordenVisualTropas.forEach(t => { html += crearFila(t, tropasRes[t] || 0); });
    html += '</div>';

    html += '<div class="space-y-2">';
    const crearFilaMonstruo = (nombre, cantidad) => {
        if (cantidad <= 0) return '';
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
                <span class="font-mono font-bold text-lg text-purple-600 dark:text-purple-400">${cantidad.toLocaleString()}</span>
            </div>
        `;
    };

    monstersDB[9].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m9[i]); });
    monstersDB[8].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m8[i]); });
    monstersDB[7].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m7[i]); });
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
    const mults = getMultiplicadores();

    if (liderazgo <= 0 || dominio <= 0) {
        alert(currentLang === 'es'
            ? "Por favor, ingresa Liderazgo y Dominio válidos."
            : "Please enter valid Leadership and Dominance values.");
        return;
    }
    if (!mults) {
        alert(currentLang === 'es'
            ? "Por favor, ingresa los bonus de salud válidos (mayores o iguales a 0)."
            : "Please enter valid health bonuses (greater than or equal to 0).");
        return;
    }

    saveInputs();

    const tropasRes = generarTropas(liderazgo, mults);
    const techoG9 = calcularSalud(330600, tropasRes['G9 VOLADORA'] || 0, false, mults);
    const monstruosRes = generarMonstruos(dominio, techoG9, mults);

    renderizarResultados(tropasRes, monstruosRes);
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
        bonus_bestia_label: "Bonus salud monstruos/bestias (%)",
        calculate_button: "Calcular Ejército",
        results_header: "Tu Ejército",
        export_label: "Resultados en texto (copiar y pegar):",
        copy_button: "Copiar al portapapeles",
        disclaimer: "Nota: Calculadora optimizada para tropas T8, T9 y monstruos de Nivel 7, 8 y 9. Los bonus de salud son configurables y se guardan en tu navegador.",
        summary_title: "¿Cómo funciona el Stacking?",
        summary_text: "El juego ataca al escuadrón con la mayor cantidad de salud total. Para proteger tus tropas más fuertes y hacer que las más débiles absorban el daño primero, esta calculadora ajusta las cantidades matemáticamente para forzar un orden de muerte específico. Además, optimiza los monstruos usando la salud de tu G9 Voladora como techo máximo para garantizar que mueran en el orden correcto (M7 > M8 > M9) antes de afectar a tus tropas."
    },
    en: {
        title: "Stacking Calculator",
        leadership_label: "Leadership",
        dominance_label: "Dominance",
        bonus_normal_label: "Health bonus normal troops (%)",
        bonus_bestia_label: "Health bonus monsters/beasts (%)",
        calculate_button: "Calculate Army",
        results_header: "Your Army",
        export_label: "Text results (copy & paste):",
        copy_button: "Copy to clipboard",
        disclaimer: "Note: Calculator optimized for T8, T9 troops and Level 7, 8, 9 monsters. Health bonuses are configurable and saved in your browser.",
        summary_title: "How does Stacking work?",
        summary_text: "The game targets the squad with the highest total health. To protect your strongest troops and let weaker ones absorb damage first, this calculator mathematically adjusts quantities to force a specific death order. It also optimizes monsters using your G9 Flyer's health as the maximum cap to ensure they die in the correct order (M7 > M8 > M9) before affecting your troops."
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
    const bb = document.getElementById('bonus-bestia').value;

    let texto = `=== CALCULADORA STACKING TOTAL BATTLE ===\n`;
    texto += `Liderazgo: ${liderazgo} | Dominio: ${dominio}\n`;
    texto += `Bonus normal: +${bn}% | Bonus bestia: +${bb}%\n`;
    texto += `Fecha: ${new Date().toLocaleString()}\n`;
    texto += `=========================================\n\n`;

    texto += `--- TROPAS ---\n`;
    const ordenVisual = [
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
    document.getElementById('lang-toggle').addEventListener('click', toggleLanguage);
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    ['liderazgo', 'dominio', 'bonus-normal', 'bonus-bestia'].forEach(id => {
        document.getElementById(id).addEventListener('change', saveInputs);
    });
});