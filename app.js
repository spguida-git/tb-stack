// ==========================================
// CONFIGURACIÓN GLOBAL
// ==========================================
const MULT_GUARDIA_ESP_NORMAL = 12.96;
const MULT_BESTIA_MONSTRUO = 13.96;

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

function calcularSalud(saludBase, cantidad, esBestia) {
    const multiplicador = esBestia ? MULT_BESTIA_MONSTRUO : MULT_GUARDIA_ESP_NORMAL;
    return saludBase * cantidad * multiplicador;
}

// ==========================================
// PERSISTENCIA DE INPUTS (localStorage)
// ==========================================
const STORAGE_KEYS = {
    LIDERAZGO: 'tb_calculator_liderazgo',
    DOMINIO:   'tb_calculator_dominio'
};

function saveInputs() {
    try {
        localStorage.setItem(STORAGE_KEYS.LIDERAZGO, document.getElementById('liderazgo').value);
        localStorage.setItem(STORAGE_KEYS.DOMINIO,   document.getElementById('dominio').value);
    } catch (e) {
        console.warn('No se pudo guardar en localStorage:', e);
    }
}

function loadInputs() {
    try {
        const liderazgo = localStorage.getItem(STORAGE_KEYS.LIDERAZGO);
        const dominio   = localStorage.getItem(STORAGE_KEYS.DOMINIO);
        if (liderazgo !== null) document.getElementById('liderazgo').value = liderazgo;
        if (dominio   !== null) document.getElementById('dominio').value   = dominio;
    } catch (e) {
        console.warn('No se pudo cargar desde localStorage:', e);
    }
}

// ==========================================
// LÓGICA DE CÁLCULO
// ==========================================
function generarTropas(liderazgo) {
    let low = 0, high = liderazgo;
    let mejorAsignacion = [], mejorSlotsUsados = 0;

    for (let iter = 0; iter < 40; iter++) {
        const mid = (low + high) / 2;
        let asignacion = jerarquiaTropas.map(t => {
            const cant = Math.floor((mid / t.slots) / 10) * 10;
            return { tropa: t, cantidad: cant, salud: 0 };
        });

        asignacion.forEach(a => {
            a.salud = calcularSalud(a.tropa.saludBase, a.cantidad, a.tropa.esBestia);
        });

        for (let i = 1; i < asignacion.length; i++) {
            while (asignacion[i].salud >= asignacion[i-1].salud && asignacion[i].cantidad >= 10) {
                asignacion[i].cantidad -= 10;
                const a = asignacion[i];
                a.salud = calcularSalud(a.tropa.saludBase, a.cantidad, a.tropa.esBestia);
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

    const res = {};
    mejorAsignacion.forEach(a => res[a.tropa.nombre] = a.cantidad);
    return res;
}

function generarMonstruos(dominio, techoSaludG9) {
    if (dominio <= 0) return { m9: 0, m8: 0, m7: [0,0,0,0] };

    const maxSaludM7 = techoSaludG9 * 0.99;
    const maxM7Viento = Math.floor(maxSaludM7 / (930000 * MULT_BESTIA_MONSTRUO));
    
    const maxSaludM8 = (maxM7Viento * 930000 * MULT_BESTIA_MONSTRUO) * 0.99;
    const maxM8 = Math.floor(maxSaludM8 / (2010000 * MULT_BESTIA_MONSTRUO));
    
    // CORRECCIÓN: Usamos M8 Embaucador (1,920,000) como el eslabón más débil de M8
    // para asegurar que TODOS los M8 mueran antes que el M9 más fuerte (Kraken 3,630,000).
    const maxSaludM9 = (maxM8 * 1920000 * MULT_BESTIA_MONSTRUO) * 0.99;
    let maxM9 = Math.floor(maxSaludM9 / (3630000 * MULT_BESTIA_MONSTRUO));
    
    let qM9 = maxM9;
    let qM8 = maxM8;
    
    let reqDom = (qM9 * 214) + (qM8 * 214);
    while (reqDom > dominio) {
        if (qM9 > 0) qM9--;
        else if (qM8 > 0) qM8--;
        else break;
        reqDom = (qM9 * 214) + (qM8 * 214);
    }

    let remDominio = dominio - reqDom;
    
    const saludM8 = 2010000 * qM8 * MULT_BESTIA_MONSTRUO;
    
    const minM7 = [
        Math.ceil(saludM8 / (930000 * MULT_BESTIA_MONSTRUO)),
        Math.ceil(saludM8 / (900000 * MULT_BESTIA_MONSTRUO)),
        Math.ceil(saludM8 / (870000 * MULT_BESTIA_MONSTRUO)),
        Math.ceil(saludM8 / (840000 * MULT_BESTIA_MONSTRUO))
    ];
    
    const costsM7 = [45, 44, 43, 42];
    let qM7 = [0, 0, 0, 0];
    
    for (let i = 0; i < 4; i++) {
        const maxPosible = Math.floor(remDominio / costsM7[i]);
        qM7[i] = Math.min(minM7[i], maxPosible);
        remDominio -= qM7[i] * costsM7[i];
    }
    
    if (remDominio > 0) {
        let added = true;
        while (added) {
            added = false;
            for (let i = 0; i < 4; i++) {
                if (remDominio >= costsM7[i]) {
                    qM7[i]++;
                    remDominio -= costsM7[i];
                    added = true;
                }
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
    if (nombre.includes("S8")) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700";
    if (nombre.includes("G8")) return "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300 border-teal-300 dark:border-teal-700";
    if (nombre.includes("S9")) return "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-300 dark:border-amber-700";
    if (nombre.includes("G9")) return "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 border-orange-300 dark:border-orange-700";
    if (nombre.includes("M7")) return "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 border-rose-300 dark:border-rose-700";
    if (nombre.includes("M8")) return "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-700";
    if (nombre.includes("M9")) return "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 border-purple-300 dark:border-purple-700";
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

    monstersDB[9].forEach(m => { html += crearFilaMonstruo(m[0], monstruosRes.m9); });
    monstersDB[8].forEach(m => { html += crearFilaMonstruo(m[0], monstruosRes.m8); });
    monstersDB[7].forEach((m, i) => { html += crearFilaMonstruo(m[0], monstruosRes.m7[i]); });
    
    html += '</div>';
    html += '</div>';

    container.innerHTML = html;
}

// ==========================================
// FLUJO PRINCIPAL
// ==========================================
function generarStack() {
    const liderazgo = parseInt(document.getElementById('liderazgo').value) || 0;
    const dominio = parseInt(document.getElementById('dominio').value) || 0;

    if (liderazgo <= 0 || dominio <= 0) {
        alert(currentLang === 'es' ? "Por favor, ingresa Liderazgo y Dominio válidos." : "Please enter valid Leadership and Dominance values.");
        return;
    }

    saveInputs();

    const tropasRes = generarTropas(liderazgo);
    const techoG9 = calcularSalud(330600, tropasRes['G9 VOLADORA'] || 0, false);
    const monstruosRes = generarMonstruos(dominio, techoG9);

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
        calculate_button: "Calcular Ejército", 
        results_header: "Tu Ejército",
        disclaimer: "Nota: Calculadora optimizada exclusivamente para tropas T8, T9 y monstruos de Nivel 7, 8 y 9.",
        summary_title: "¿Cómo funciona el Stacking?",
        summary_text: "El juego ataca al escuadrón con la mayor cantidad de salud total. Para proteger tus tropas más fuertes y hacer que las más débiles absorban el daño primero, esta calculadora ajusta las cantidades matemáticamente para forzar un orden de muerte específico. Además, optimiza los monstruos usando la salud de tu G9 Voladora como techo máximo para garantizar que mueran en el orden correcto (M7 > M8 > M9) antes de afectar a tus tropas."
    },
    en: { 
        title: "Stacking Calculator", 
        leadership_label: "Leadership", 
        dominance_label: "Dominance", 
        calculate_button: "Calculate Army", 
        results_header: "Your Army",
        disclaimer: "Note: Calculator optimized exclusively for T8, T9 troops, and Level 7, 8, and 9 monsters.",
        summary_title: "How does Stacking work?",
        summary_text: "The game targets the squad with the highest total health. To protect your strongest troops and let weaker ones absorb the damage first, this calculator mathematically adjusts quantities to force a specific death order. It also optimizes monsters by using your G9 Flyer's health as the maximum cap to ensure they die in the correct order (M7 > M8 > M9) before affecting your troops."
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
    if (html.classList.contains('dark')) {
        html.classList.remove('dark');
    } else {
        html.classList.add('dark');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    applyLanguage('es');
    loadInputs();

    document.getElementById('lang-toggle').addEventListener('click', toggleLanguage);
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    document.getElementById('liderazgo').addEventListener('change', saveInputs);
    document.getElementById('dominio').addEventListener('change', saveInputs);
});