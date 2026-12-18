/**
 * Capa de datos.
 *
 * Lee el catálogo de Supabase (API REST, sin librerías). Si Supabase no responde,
 * usa los archivos JSON de /data como respaldo para que el catálogo siga visible.
 * Las páginas solo usan getProductos / getCategorias / getMarcas y el formato
 * { ok, data } | { ok, error }.
 */
import { CONFIG } from './config.js';

const cache = new Map();

const MENSAJE_ERROR = 'No fue posible cargar la información en este momento.';
const MENSAJE_TIEMPO = 'La carga tardó demasiado. Revisa tu conexión e inténtalo de nuevo.';

async function pedirJSON(url, { headers = {}, timeoutMs = 10000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { headers, signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

/** Consulta una tabla de Supabase vía PostgREST. */
function consultarSupabase(tabla, consulta) {
    const { url, clavePublica } = CONFIG.supabase;
    return pedirJSON(`${url}/rest/v1/${tabla}?${consulta}`, {
        headers: { apikey: clavePublica, Accept: 'application/json' },
    });
}

/** Carga desde Supabase; si falla, desde el respaldo local. Guarda en caché la promesa. */
function cargar(clave, desdeSupabase, desdeRespaldo) {
    if (cache.has(clave)) return cache.get(clave);

    const peticion = (async () => {
        try {
            return { ok: true, data: await desdeSupabase() };
        } catch (error) {
            console.warn(`[datos] Supabase no respondió para "${clave}"; uso el respaldo local.`, error);
        }
        try {
            return { ok: true, data: await desdeRespaldo() };
        } catch (error) {
            console.error(`[datos] No se pudo cargar "${clave}":`, error);
            cache.delete(clave); // permite reintentar
            return { ok: false, error: error.name === 'AbortError' ? MENSAJE_TIEMPO : MENSAJE_ERROR };
        }
    })();

    cache.set(clave, peticion);
    return peticion;
}

/** Convierte una fila de Supabase al formato que usan las páginas. */
function aProducto(f) {
    return {
        id: f.id,
        nombre: f.nombre,
        descripcion: f.descripcion,
        categoria: f.categoria_id,
        subcategoria: f.subcategoria,
        marca: f.marca,
        imagen: f.imagen,
        imagenIlustrativa: f.imagen_ilustrativa,
        fichaTecnica: f.ficha_url ? { url: f.ficha_url, tipo: f.ficha_tipo, fuente: f.ficha_fuente } : null,
        ...(f.colores?.length ? { colores: f.colores } : {}),
        ...(f.presentacion ? { presentacion: f.presentacion } : {}),
        destacado: f.destacado,
        orden: f.orden,
    };
}

/** En el respaldo JSON, "activo": false oculta el registro igual que en Supabase. */
const activos = (lista) => lista.filter((x) => x.activo !== false).map(({ activo, ...resto }) => resto);

export const getProductos = () => cargar('productos',
    async () => (await consultarSupabase('productos', 'select=*&order=orden.asc,id.asc')).map(aProducto),
    async () => activos(await pedirJSON(CONFIG.rutas.productos)));

/** Agrega "total" con los productos visibles, así nunca queda desactualizado. */
async function conTotales(categorias) {
    const resP = await getProductos();
    if (!resP.ok) throw new Error(resP.error);
    const conteo = new Map();
    for (const p of resP.data) conteo.set(p.categoria, (conteo.get(p.categoria) ?? 0) + 1);
    return categorias.map((c) => ({ ...c, total: conteo.get(c.id) ?? 0 }));
}

export const getCategorias = () => cargar('categorias',
    async () => conTotales(await consultarSupabase('categorias', 'select=id,nombre,descripcion,imagen,orden&order=orden.asc')),
    async () => conTotales(activos(await pedirJSON(CONFIG.rutas.categorias)).sort((a, b) => a.orden - b.orden)));

export const getMarcas = () => cargar('marcas',
    () => consultarSupabase('marcas', 'select=id,nombre,logo&order=orden.asc'),
    async () => activos(await pedirJSON(CONFIG.rutas.marcas)).map(({ orden, ...m }) => m));

/** Normaliza texto para búsquedas: minúsculas y sin acentos. */
export function normalizar(texto = '') {
    return texto.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
