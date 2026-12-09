/**
 * Capa de datos.
 *
 * FASE ACTUAL: lee archivos JSON de la carpeta /data.
 * SIGUIENTE FASE: reemplazar el cuerpo de estas funciones por consultas a Supabase.
 * Las páginas solo usan getProductos / getCategorias / getMarcas y el formato
 * { ok, data } | { ok, error }, así que no necesitarán cambios.
 */
import { CONFIG } from './config.js';

const cache = new Map();

async function cargarJSON(ruta, { timeoutMs = 10000 } = {}) {
    if (cache.has(ruta)) return cache.get(ruta);

    const peticion = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(ruta, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return { ok: true, data: await res.json() };
        } catch (error) {
            console.error(`[datos] No se pudo cargar ${ruta}:`, error);
            cache.delete(ruta); // permite reintentar
            const mensaje = error.name === 'AbortError'
                ? 'La carga tardó demasiado. Revisa tu conexión e inténtalo de nuevo.'
                : 'No fue posible cargar la información en este momento.';
            return { ok: false, error: mensaje };
        } finally {
            clearTimeout(timer);
        }
    })();

    cache.set(ruta, peticion);
    return peticion;
}

export const getProductos = () => cargarJSON(CONFIG.rutas.productos);
export const getCategorias = () => cargarJSON(CONFIG.rutas.categorias);
export const getMarcas = () => cargarJSON(CONFIG.rutas.marcas);

/** Normaliza texto para búsquedas: minúsculas y sin acentos. */
export function normalizar(texto = '') {
    return texto.toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
