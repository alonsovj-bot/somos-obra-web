/**
 * Sincroniza el catálogo: data/*.json  →  Supabase.
 *
 * Los archivos JSON son la fuente de verdad. Este comando hace que Supabase quede
 * exactamente igual: agrega lo nuevo, actualiza lo que cambió y elimina lo que ya
 * no está en los archivos.
 *
 *   node scripts/sincronizar.mjs            Muestra qué cambiaría (no modifica nada)
 *   node scripts/sincronizar.mjs --aplicar  Aplica los cambios en Supabase
 *
 * Necesita la clave secreta de Supabase (sb_secret_...). Se lee, en este orden, de:
 *   1. La variable de entorno SUPABASE_SECRET_KEY
 *   2. El archivo  <tu carpeta de usuario>/.somos-obra/supabase.env
 *      con una línea:  SUPABASE_SECRET_KEY=sb_secret_...
 * El archivo está fuera del proyecto a propósito: así nunca se sube a GitHub ni al sitio.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPABASE_URL = 'https://psbdgptkqvszcwyfofeh.supabase.co';
const ARCHIVO_CLAVE = path.join(os.homedir(), '.somos-obra', 'supabase.env');
const APLICAR = process.argv.includes('--aplicar');

// ---------- utilidades ----------

function salir(mensaje) {
    console.error(`\n✖ ${mensaje}\n`);
    process.exit(1);
}

function leerJSON(nombre) {
    const ruta = path.join(RAIZ, 'data', nombre);
    try {
        return JSON.parse(fs.readFileSync(ruta, 'utf8'));
    } catch (error) {
        salir(`No pude leer data/${nombre}: ${error.message}\n  Revisa que no falte una coma, comilla o corchete.`);
    }
}

function leerClave() {
    if (process.env.SUPABASE_SECRET_KEY) return process.env.SUPABASE_SECRET_KEY.trim();
    if (fs.existsSync(ARCHIVO_CLAVE)) {
        const linea = fs.readFileSync(ARCHIVO_CLAVE, 'utf8').split(/\r?\n/)
            .find((l) => l.trim().startsWith('SUPABASE_SECRET_KEY='));
        const valor = linea?.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
        if (valor) return valor;
    }
    salir(`Falta la clave secreta de Supabase.\n  Crea el archivo ${ARCHIVO_CLAVE}\n  con una línea:  SUPABASE_SECRET_KEY=sb_secret_...\n  (Supabase → Project Settings → API Keys → Secret keys).`);
}

async function api(clave, metodo, ruta, cuerpo, extra = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, {
        method: metodo,
        headers: { apikey: clave, 'Content-Type': 'application/json', Accept: 'application/json', ...extra },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const texto = await res.text();
    if (!res.ok) {
        let detalle = texto;
        try { const j = JSON.parse(texto); detalle = j.message || j.msg || texto; } catch { /* texto plano */ }
        if (res.status === 401 || res.status === 403) detalle += '\n  ¿La clave es la secreta (sb_secret_...) y no la pública?';
        throw new Error(`${metodo} ${ruta.split('?')[0]} → HTTP ${res.status}: ${detalle}`);
    }
    return texto ? JSON.parse(texto) : null;
}

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- de JSON a filas de Supabase ----------

const SLUG = /^[a-z0-9-]+$/;

function aFilaCategoria(c) {
    return { id: c.id, nombre: c.nombre, descripcion: c.descripcion ?? null, imagen: c.imagen ?? null, orden: c.orden ?? 0, activo: c.activo ?? true };
}

function aFilaMarca(m, i) {
    return { id: m.id, nombre: m.nombre, logo: m.logo ?? null, orden: m.orden ?? i + 1, activo: m.activo ?? true };
}

function aFilaProducto(p) {
    return {
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcion ?? '',
        categoria_id: p.categoria,
        subcategoria: p.subcategoria ?? null,
        marca: p.marca ?? null,
        imagen: p.imagen ?? null,
        imagen_ilustrativa: Boolean(p.imagenIlustrativa),
        ficha_url: p.fichaTecnica?.url ?? null,
        ficha_tipo: p.fichaTecnica?.tipo ?? null,
        ficha_fuente: p.fichaTecnica?.fuente ?? null,
        colores: p.colores?.length ? p.colores : null,
        presentacion: p.presentacion ?? null,
        destacado: Boolean(p.destacado),
        orden: p.orden ?? 0,
        activo: p.activo ?? true,
    };
}

// ---------- validación ----------

function validar(categorias, marcas, productos) {
    const errores = [];
    const avisos = [];

    const revisarIds = (lista, tipo) => {
        const vistos = new Set();
        lista.forEach((x, i) => {
            const donde = `${tipo} #${i + 1}${x.id ? ` (${x.id})` : ''}`;
            if (!x.id || !SLUG.test(x.id)) errores.push(`${donde}: "id" debe tener solo minúsculas, números y guiones (sin espacios ni acentos).`);
            if (vistos.has(x.id)) errores.push(`${donde}: el id está repetido.`);
            vistos.add(x.id);
            if (!x.nombre || !String(x.nombre).trim()) errores.push(`${donde}: falta "nombre".`);
        });
        return vistos;
    };

    const idsCategorias = revisarIds(categorias, 'Categoría');
    revisarIds(marcas, 'Marca');
    revisarIds(productos, 'Producto');

    for (const p of productos) {
        if (!idsCategorias.has(p.categoria)) errores.push(`Producto ${p.id}: la categoría "${p.categoria}" no existe en categorias.json.`);
        const f = p.fichaTecnica;
        if (f && (!f.url || !['pdf', 'pagina'].includes(f.tipo))) errores.push(`Producto ${p.id}: "fichaTecnica" necesita "url" y "tipo" ("pdf" o "pagina"), o ser null.`);
        if (p.colores !== undefined && p.colores !== null && !Array.isArray(p.colores)) errores.push(`Producto ${p.id}: "colores" debe ser una lista, por ejemplo ["Negro", "Blanco"].`);
        if (p.imagen && !fs.existsSync(path.join(RAIZ, p.imagen))) avisos.push(`Producto ${p.id}: no encuentro la imagen ${p.imagen}.`);
    }
    for (const c of categorias) {
        if (c.imagen && !fs.existsSync(path.join(RAIZ, c.imagen))) avisos.push(`Categoría ${c.id}: no encuentro la imagen ${c.imagen}.`);
    }
    const destacados = productos.filter((p) => p.destacado && p.activo !== false).length;
    if (destacados > 8) avisos.push(`Hay ${destacados} productos destacados; el inicio solo muestra los primeros 8.`);

    return { errores, avisos };
}

// ---------- comparación ----------

function comparar(actuales, deseadas) {
    const mapa = new Map(actuales.map((f) => [f.id, f]));
    const idsDeseados = new Set(deseadas.map((f) => f.id));
    const nuevos = [];
    const cambiados = [];
    for (const f of deseadas) {
        const actual = mapa.get(f.id);
        if (!actual) { nuevos.push(f); continue; }
        const campos = Object.keys(f).filter((k) => !igual(actual[k], f[k]));
        if (campos.length) cambiados.push({ fila: f, campos });
    }
    const eliminados = actuales.filter((f) => !idsDeseados.has(f.id)).map((f) => f.id);
    return { nuevos, cambiados, eliminados };
}

function resumir(tabla, d) {
    const total = d.nuevos.length + d.cambiados.length + d.eliminados.length;
    console.log(`\n${tabla}: ${total ? `${d.nuevos.length} nuevos, ${d.cambiados.length} cambiados, ${d.eliminados.length} eliminados` : 'sin cambios'}`);
    for (const f of d.nuevos) console.log(`  + ${f.id}`);
    for (const c of d.cambiados) console.log(`  ~ ${c.fila.id}  (${c.campos.join(', ')})`);
    for (const id of d.eliminados) console.log(`  - ${id}`);
    return total;
}

// ---------- programa ----------

const COLUMNAS = {
    categorias: 'id,nombre,descripcion,imagen,orden,activo',
    marcas: 'id,nombre,logo,orden,activo',
    productos: 'id,nombre,descripcion,categoria_id,subcategoria,marca,imagen,imagen_ilustrativa,ficha_url,ficha_tipo,ficha_fuente,colores,presentacion,destacado,orden,activo',
};

async function main() {
    const categoriasJSON = leerJSON('categorias.json');
    const marcasJSON = leerJSON('marcas.json');
    const productosJSON = leerJSON('productos.json');

    const { errores, avisos } = validar(categoriasJSON, marcasJSON, productosJSON);
    for (const a of avisos) console.warn(`⚠ ${a}`);
    if (errores.length) salir(`Corrige esto en data/ antes de sincronizar:\n  - ${errores.join('\n  - ')}`);

    const deseado = {
        categorias: categoriasJSON.map(aFilaCategoria),
        marcas: marcasJSON.map(aFilaMarca),
        productos: productosJSON.map(aFilaProducto),
    };

    const clave = leerClave();
    if (APLICAR && !clave.startsWith('sb_secret_')) salir('Para aplicar cambios se necesita la clave secreta (empieza con sb_secret_).');

    const diferencias = {};
    let total = 0;
    for (const tabla of ['categorias', 'marcas', 'productos']) {
        const actuales = await api(clave, 'GET', `${tabla}?select=${COLUMNAS[tabla]}&order=id.asc`);
        diferencias[tabla] = comparar(actuales, deseado[tabla]);
        total += resumir(tabla, diferencias[tabla]);
    }

    if (!total) { console.log('\n✔ Supabase ya está igual que data/. No hay nada que hacer.\n'); return; }
    if (!APLICAR) {
        console.log('\nNo se modificó nada. Para aplicar estos cambios:\n  node scripts/sincronizar.mjs --aplicar\n');
        return;
    }

    // Orden: primero lo que otros usan (categorías), al final las eliminaciones de productos y luego de categorías.
    for (const tabla of ['categorias', 'marcas', 'productos']) {
        const d = diferencias[tabla];
        const filas = [...d.nuevos, ...d.cambiados.map((c) => c.fila)];
        if (filas.length) {
            await api(clave, 'POST', `${tabla}?on_conflict=id`, filas, { Prefer: 'resolution=merge-duplicates,return=minimal' });
        }
    }
    for (const tabla of ['productos', 'marcas', 'categorias']) {
        const ids = diferencias[tabla].eliminados;
        if (ids.length) {
            const lista = ids.map((id) => `"${id}"`).join(',');
            await api(clave, 'DELETE', `${tabla}?id=in.(${encodeURIComponent(lista)})`, undefined, { Prefer: 'return=minimal' });
        }
    }
    console.log('\n✔ Listo: Supabase quedó igual que data/. Recarga el sitio para ver los cambios.\n');
}

main().catch((error) => salir(error.message));
