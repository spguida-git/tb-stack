// ==========================================
// CONFIGURACIÓN GLOBAL
// ==========================================
const MULT_GUARDIA_ESP_NORMAL = 12.96;
const MULT_BESTIA_MONSTRUO = 13.96;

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

// ==========================================
// FUNCIONES DE CÁLCULO
// ==========================================
function calcularSalud(saludBase, cantidad, esBestia) {
    const multiplicador = esBestia ? MULT_BESTIA_MONSTRUO : MULT_GUARDIA_ESP_NORMAL;
    return saludBase * cantidad * multiplicador;
}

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
    if (dominio <= 0) return {};

    let qM9 = 0;
    for (let m = 10; m < 2000; m += 10) {
        if ((3630000 * m * MULT_BESTIA_MONSTRUO) > techoSaludG9) break;
        qM9 = m;
    }

    let qM8 = qM9 * 2;

    while ((qM9 * 214) + (qM8 * 214) > dominio) {
        if (qM8 >= 20) {
            qM8 -= 10;
        } else if (qM9 >= 10) {
            qM9 -= 10;
            qM8 = qM9 * 2;
        } else {
            break;
        }
    }

    const dominioUsado = (qM9 * 214) + (qM8 * 214);
    let remDominio = dominio - dominioUsado;

    const qM7 = [0, 0, 0, 0];
    const costsM7 = [45, 44, 43, 42];
    const saludM8Max = 2010000 * qM8 * MULT_BESTIA_MONSTRUO;

    for (let i = 0; i < 4; i++) {
        while (remDominio >= costsM7[i] * 10) {
            const saludActualM7 = (monstersDB[7][i][1] * qM7[i]) * MULT_BESTIA_MONSTRUO;
            if (saludActualM7 >= saludM8Max) break;
            qM7[i] += 10;
            remDominio -= costsM7[i] * 10;
        }
    }

    const resultado = {};
    if (qM9 > 0) monstersDB[9].forEach(m => resultado[m[0]] = qM9);
    if (qM8 > 0) monstersDB[8].forEach(m => resultado[m[0]] = qM8);
    for (let i = 0; i < 4; i++) {
        if (qM7[i] > 0) resultado[monstersDB[7][i][0]] = qM7[i];
    }
    return resultado;
}

// ==========================================
// TRADUCCIONES DE SALIDA
// ==========================================
function traducirTexto(texto, lang) {
    if (lang !== 'en') return texto;

    const mapa = {
        "LANCERO": "SPEARMAN",
        "ARQUERO": "ARCHER",
        "CABALLO": "CAVALRY",
        "VOLADORA": "FLYER",
        "FENIX": "PHOENIX",
        "DEVASTADOR": "DEVASTATOR",
        "EMBAUCADOR": "ENCHANTER",
        "VIENTO": "WIND",
        "COLOSO": "COLOSSUS",
        "ELEFANTE": "ELEPHANT"
    };

    let traducido = texto;
    for (const [es, en] of Object.entries(mapa)) {
        traducido = traducido.replace(new RegExp(es, 'g'), en);
    }
    return traducido;
}

// ==========================================
// INTERFAZ Y FORMATEO
// ==========================================
function formatearSalidaTropas(res) {
    const orden = [
        "S8 LANCERO", "S8 ARQUERO", "G8 LANCERO", "G8 ARQUERO",
        "S9 LANCERO", "S9 ARQUERO", "G9 LANCERO", "G9 ARQUERO",
        "S8 CABALLO", "G8 CABALLO", "S9 CABALLO", "G9 CABALLO",
        "S8 VOLADORA", "G8 VOLADORA", "S9 VOLADORA", "G9 VOLADORA"
    ];

    let output = "";
    for (let i = 0; i < orden.length; i++) {
        const nombre = orden[i];
        if (res[nombre] > 0) {
            const nombreMostrar = traducirTexto(nombre, currentLang);
            output += `${nombreMostrar}: ${res[nombre].toLocaleString()}\n`;
        }
        if ([ "G8 ARQUERO", "G9 ARQUERO", "G8 CABALLO", "G9 CABALLO", "G8 VOLADORA" ].includes(nombre)) {
            output += "\n";
        }
    }
    return output.trim();
}

function formatearSalidaMonstruos(res) {
    let output = "";
    for (const [nombre, cantidad] of Object.entries(res)) {
        const nombreMostrar = traducirTexto(nombre, currentLang);
        output += `${nombreMostrar}: ${cantidad.toLocaleString()}\n`;
    }
    return output.trim();
}

function generarStack() {
    const liderazgo = parseInt(document.getElementById('liderazgo').value) || 0;
    const dominio = parseInt(document.getElementById('dominio').value) || 0;

    if (liderazgo <= 0) {
        alert(currentLang === 'es' ? "Por favor, ingresa un Liderazgo válido." : "Please enter a valid Leadership value.");
        return;
    }
    if (dominio <= 0) {
        alert(currentLang === 'es' ? "Por favor, ingresa un Dominio válido." : "Please enter a valid Dominance value.");
        return;
    }

    const tropasRes = generarTropas(liderazgo);
    const techoG9 = calcularSalud(330600, tropasRes['G9 VOLADORA'] || 0, false);
    const monstruosRes = generarMonstruos(dominio, techoG9);

    document.getElementById('salida-tropas').textContent = formatearSalidaTropas(tropasRes);
    document.getElementById('salida-monstruos').textContent = formatearSalidaMonstruos(monstruosRes);

    document.getElementById('resultados').classList.remove('hidden');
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
        troops_header: "Tus Tropas", 
        monsters_header: "Tus Monstruos",
        disclaimer: "Nota: Calculadora optimizada exclusivamente para tropas T8, T9 y monstruos de Nivel 7, 8 y 9.",
        summary_title: "¿Cómo funciona el Stacking?",
        summary_text: "El juego ataca al escuadrón con la mayor cantidad de salud total. Para proteger tus tropas más fuertes y hacer que las más débiles absorban el daño primero, esta calculadora ajusta las cantidades matemáticamente para forzar un orden de muerte específico (S8 > G8 > S9 > G9). Además, optimiza los monstruos priorizando los M9 y M8, usando los M7 como escudo protector. Todo se calcula en múltiplos de 10 para facilitar la configuración en el juego."
    },
    en: { 
        title: "Stacking Calculator", 
        leadership_label: "Leadership", 
        dominance_label: "Dominance", 
        calculate_button: "Calculate Army", 
        troops_header: "Your Troops", 
        monsters_header: "Your Monsters",
        disclaimer: "Note: Calculator optimized exclusively for T8, T9 troops, and Level 7, 8, and 9 monsters.",
        summary_title: "How does Stacking work?",
        summary_text: "The game targets the squad with the highest total health. To protect your strongest troops and let weaker ones absorb the damage first, this calculator mathematically adjusts quantities to force a specific death order (S8 > G8 > S9 > G9). It also optimizes monsters by prioritizing M9 and M8, using M7 as a protective shield. Everything is calculated in multiples of 10 to make in-game setup easier."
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
    document.getElementById('lang-toggle').addEventListener('click', toggleLanguage);
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
});