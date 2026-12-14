import Chart from "chart.js/auto";
import type { FilaEstimacion } from "./estimaciones";

export type FiltroPanel = "todo" | "30d" | "7d" | `anio:${string}` | `mes:${string}`;

export interface OpcionMesPanel {
    numero: string;
    etiqueta: string;
}

export interface ResumenOperativo {
    total: number;
    febrero: number;
    diciembre: number;
    ultimaFecha: string | null;
    porcentajeUtil: number | null;
    utiles: number;
    noUtiles: number;
    sinEvaluar: number;
    fechasActividad: string[];
    conteoTotalPorDia: number[];
}

let graficoEvolucion: Chart | null = null;
let graficoDispersion: Chart | null = null;
let graficoUtilidad: Chart | null = null;

const NOMBRES_MESES: Record<string, string> = {
    "01": "Enero",
    "02": "Febrero",
    "03": "Marzo",
    "04": "Abril",
    "05": "Mayo",
    "06": "Junio",
    "07": "Julio",
    "08": "Agosto",
    "09": "Septiembre",
    "10": "Octubre",
    "11": "Noviembre",
    "12": "Diciembre",
};

export function extraerCatalogoFechas(registros: FilaEstimacion[]): {
    anios: string[];
    mesesPorAnio: Record<string, OpcionMesPanel[]>;
} {
    const setAnios = new Set<string>();
    const mapaMeses: Record<string, Set<string>> = {};

    for (const r of registros) {
        const fecha = new Date(r.creado_en);
        if (Number.isNaN(fecha.getTime())) continue;
        const anio = String(fecha.getFullYear());
        const mes = String(fecha.getMonth() + 1).padStart(2, "0");

        setAnios.add(anio);
        if (!mapaMeses[anio]) mapaMeses[anio] = new Set<string>();
        mapaMeses[anio].add(mes);
    }

    const anios = Array.from(setAnios).sort((a, b) => Number(b) - Number(a));
    const mesesPorAnio: Record<string, OpcionMesPanel[]> = {};

    for (const anio of anios) {
        mesesPorAnio[anio] = Array.from(mapaMeses[anio])
            .sort((a, b) => Number(a) - Number(b))
            .map(num => ({
                numero: num,
                etiqueta: NOMBRES_MESES[num] ?? num,
            }));
    }

    return { anios, mesesPorAnio };
}

export function filtrarRegistrosPorPeriodo(registros: FilaEstimacion[], filtro: FiltroPanel): FilaEstimacion[] {
    if (filtro === "todo") return registros;

    const ahora = Date.now();
    if (filtro === "7d") {
        const limite = ahora - 7 * 24 * 60 * 60 * 1000;
        return registros.filter(r => new Date(r.creado_en).getTime() >= limite);
    }
    if (filtro === "30d") {
        const limite = ahora - 30 * 24 * 60 * 60 * 1000;
        return registros.filter(r => new Date(r.creado_en).getTime() >= limite);
    }
    if (filtro.startsWith("anio:")) {
        const anio = filtro.slice(5);
        return registros.filter(r => String(new Date(r.creado_en).getFullYear()) === anio);
    }
    if (filtro.startsWith("mes:")) {
        const [anio, mes] = filtro.slice(4).split("-");
        return registros.filter(r => {
            const f = new Date(r.creado_en);
            return String(f.getFullYear()) === anio && String(f.getMonth() + 1).padStart(2, "0") === mes;
        });
    }

    return registros;
}

export function calcularResumenOperativo(registros: FilaEstimacion[]): ResumenOperativo {
    const total = registros.length;
    const febrero = registros.filter(r => r.mes === 2).length;
    const diciembre = registros.filter(r => r.mes === 12).length;

    const utiles = registros.filter(r => r.util === true).length;
    const noUtiles = registros.filter(r => r.util === false).length;
    const sinEvaluar = registros.filter(r => r.util === null).length;
    const evaluadas = utiles + noUtiles;

    const porcentajeUtil = evaluadas > 0 ? Math.round((utiles / evaluadas) * 100) : null;

    let ultimaFecha: string | null = null;
    if (total > 0) {
        const ordenada = [...registros].sort(
            (a, b) => new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime(),
        );
        ultimaFecha = new Date(ordenada[0].creado_en).toLocaleDateString("es-CL", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    }

    const mapaDias = new Map<string, { timestamp: number; total: number }>();

    for (const r of registros) {
        const fechaObj = new Date(r.creado_en);
        const clave = fechaObj.toLocaleDateString("es-CL", {
            day: "2-digit",
            month: "short",
        });
        const inicioDia = new Date(fechaObj.getFullYear(), fechaObj.getMonth(), fechaObj.getDate()).getTime();

        const actual = mapaDias.get(clave) ?? { timestamp: inicioDia, total: 0 };
        actual.total += 1;
        mapaDias.set(clave, actual);
    }

    const diasOrdenados = Array.from(mapaDias.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp);

    return {
        total,
        febrero,
        diciembre,
        ultimaFecha,
        porcentajeUtil,
        utiles,
        noUtiles,
        sinEvaluar,
        fechasActividad: diasOrdenados.map(([etiqueta]) => etiqueta),
        conteoTotalPorDia: diasOrdenados.map(([, val]) => val.total),
    };
}

export function renderizarGraficosPanel(
    canvasEvolucion: HTMLCanvasElement,
    canvasDispersion: HTMLCanvasElement,
    canvasUtilidad: HTMLCanvasElement,
    registros: FilaEstimacion[],
): void {
    const colorArbol = "#3f4a31";
    const colorSecundario = "#8c9a8e";
    const colorRojo = "#b91c1c";
    const colorNaranja = "#d97706";

    const resumen = calcularResumenOperativo(registros);

    // 1. Gráfico lineal de historial de uso en el tiempo
    graficoEvolucion?.destroy();
    graficoEvolucion = new Chart(canvasEvolucion, {
        type: "line",
        data: {
            labels: resumen.fechasActividad.length > 0 ? resumen.fechasActividad : ["Sin datos"],
            datasets: [
                {
                    label: "Consultas realizadas",
                    data: resumen.conteoTotalPorDia.length > 0 ? resumen.conteoTotalPorDia : [0],
                    borderColor: colorArbol,
                    backgroundColor: "rgba(63, 74, 49, 0.12)",
                    fill: true,
                    tension: 0.25,
                    pointRadius: 3.5,
                    pointHoverRadius: 5,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { display: false } },
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    title: {
                        display: true,
                        text: "Cantidad de consultas",
                        color: colorArbol,
                        font: { size: 11, weight: "normal" },
                    },
                },
            },
            plugins: {
                legend: { display: false },
            },
        },
    });

    // 2. Gráfico de dispersión: Diámetro vs Mediana P50
    graficoDispersion?.destroy();
    const puntosFeb = registros
        .filter(r => r.mes === 2 && r.mediana !== null)
        .map(r => ({ x: Number(r.diametro), y: Number(r.mediana) }));

    const puntosDic = registros
        .filter(r => r.mes === 12 && r.mediana !== null)
        .map(r => ({ x: Number(r.diametro), y: Number(r.mediana) }));

    graficoDispersion = new Chart(canvasDispersion, {
        type: "scatter",
        data: {
            datasets: [
                {
                    label: "Febrero (P50)",
                    data: puntosFeb,
                    backgroundColor: colorArbol,
                    borderColor: colorArbol,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                },
                {
                    label: "Diciembre (P50)",
                    data: puntosDic,
                    backgroundColor: colorSecundario,
                    borderColor: colorArbol,
                    borderWidth: 1,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const p = ctx.raw as { x: number; y: number };
                            return `${ctx.dataset.label}: ${p.x.toFixed(2)} m → ${p.y.toLocaleString("es-CL")} g/m²`;
                        },
                    },
                },
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Diámetro de copa (m)",
                        color: colorArbol,
                        font: { size: 11, weight: "normal" },
                    },
                    grid: { color: "rgba(63, 74, 49, 0.08)" },
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Mediana P50 (g/m²)",
                        color: colorArbol,
                        font: { size: 11, weight: "normal" },
                    },
                    grid: { color: "rgba(63, 74, 49, 0.08)" },
                },
            },
        },
    });

    // 3. Dona de utilidad
    graficoUtilidad?.destroy();
    graficoUtilidad = new Chart(canvasUtilidad, {
        type: "doughnut",
        data: {
            labels: ["Útil (Sí)", "No útil (No)", "Sin valorar"],
            datasets: [
                {
                    data: [resumen.utiles, resumen.noUtiles, resumen.sinEvaluar],
                    backgroundColor: [colorArbol, colorRojo, colorNaranja],
                    borderWidth: 0,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            plugins: {
                legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
            },
        },
    });
}

export function actualizarGraficoUtilidad(registros: FilaEstimacion[]): void {
    if (!graficoUtilidad) return;
    const resumen = calcularResumenOperativo(registros);
    graficoUtilidad.data.datasets[0].data = [resumen.utiles, resumen.noUtiles, resumen.sinEvaluar];
    graficoUtilidad.update();
}
