/**
 * Página de catálogo: filtro por categoría, búsqueda y "solo con ficha técnica".
 * El estado se guarda en la URL (?categoria=&q=&ficha=1) para poder compartir enlaces.
 */
import { getCategorias, getProductos, normalizar } from './data.js';
import { botonReintentar, el, esqueletos, estado, tarjetaProducto } from './ui.js';

const $resultados = document.getElementById('catalogo-resultados');
const $chips = document.getElementById('catalogo-categorias');
const $buscar = document.getElementById('catalogo-buscar');
const $ficha = document.getElementById('catalogo-ficha');
const $resumen = document.getElementById('catalogo-resumen');
const $titulo = document.getElementById('catalogo-titulo');

let productos = [];
let categorias = [];
let mapaCategorias = new Map();

function leerURL() {
    const params = new URLSearchParams(window.location.search);
    return {
        categoria: params.get('categoria') || '',
        q: params.get('q') || '',
        ficha: params.get('ficha') === '1',
    };
}

function escribirURL(filtros, { push = false } = {}) {
    const params = new URLSearchParams();
    if (filtros.categoria) params.set('categoria', filtros.categoria);
    if (filtros.q) params.set('q', filtros.q);
    if (filtros.ficha) params.set('ficha', '1');
    const url = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`;
    history[push ? 'pushState' : 'replaceState'](null, '', url);
}

function filtrar({ categoria, q, ficha }) {
    const termino = normalizar(q);
    return productos.filter((p) => {
        if (categoria && p.categoria !== categoria) return false;
        if (ficha && !p.fichaTecnica) return false;
        if (!termino) return true;
        const texto = normalizar(`${p.nombre} ${p.descripcion} ${p.marca ?? ''} ${p.subcategoria} ${mapaCategorias.get(p.categoria)?.nombre ?? ''} ${(p.colores ?? []).join(' ')}`);
        return termino.split(/\s+/).every((palabra) => texto.includes(palabra));
    });
}

function agrupar(lista, clave) {
    const grupos = new Map();
    for (const p of lista) {
        const k = clave(p);
        if (!grupos.has(k)) grupos.set(k, []);
        grupos.get(k).push(p);
    }
    return grupos;
}

function pintarChips(activa) {
    const total = productos.length;
    const items = [{ id: '', nombre: 'Todas', total }, ...categorias];
    $chips.replaceChildren(...items.map((c) => {
        const href = c.id ? `productos.html?categoria=${encodeURIComponent(c.id)}` : 'productos.html';
        const a = el('a', { class: 'chip', href, 'aria-current': c.id === activa ? 'true' : 'false', 'data-categoria': c.id },
            c.nombre, ' ', el('small', { text: String(c.total) }));
        return el('li', {}, a);
    }));
}

function grid(lista) {
    return el('ul', { class: 'grid grid-4' }, lista.map((p) => el('li', {}, tarjetaProducto(p, mapaCategorias))));
}

function pintar(filtros) {
    pintarChips(filtros.categoria);
    const cat = mapaCategorias.get(filtros.categoria);
    $titulo.textContent = cat ? cat.nombre : 'Todos los productos';
    document.title = `${cat ? cat.nombre : 'Productos'} | SOMOS OBRA`;

    const lista = filtrar(filtros);
    $resumen.replaceChildren(el('span', {}, el('strong', { text: String(lista.length) }), lista.length === 1 ? ' producto' : ' productos'));

    if (lista.length === 0) {
        estado($resultados, {
            titulo: 'No encontramos productos con esos filtros',
            descripcion: 'Prueba con otra palabra o categoría. Si no lo ves, pregúntanos: este catálogo muestra solo los más vendidos.',
            accion: el('a', { class: 'btn btn-primary', href: 'productos.html', text: 'Ver todo el catálogo' }),
        });
        return;
    }

    // Con búsqueda: lista plana. Sin búsqueda: agrupado por subcategoría (o por categoría si son todas).
    if (filtros.q) {
        $resultados.replaceChildren(grid(lista));
        return;
    }
    const grupos = filtros.categoria
        ? agrupar(lista, (p) => p.subcategoria || 'Otros')
        : agrupar(lista, (p) => mapaCategorias.get(p.categoria)?.nombre ?? 'Otros');

    $resultados.replaceChildren(...[...grupos].map(([nombre, items]) =>
        el('section', { class: 'subcategory', 'aria-label': nombre },
            el('h3', { class: 'subcategory-title' }, nombre, el('small', { text: `${items.length} ${items.length === 1 ? 'producto' : 'productos'}` })),
            grid(items),
        ),
    ));
}

function estadoActual() {
    return { categoria: leerURL().categoria, q: $buscar.value.trim(), ficha: $ficha.checked };
}

async function iniciar() {
    esqueletos($resultados);
    const [resP, resC] = await Promise.all([getProductos(), getCategorias()]);
    if (!resP.ok || !resC.ok) {
        estado($resultados, { tipo: 'error', titulo: 'No pudimos cargar el catálogo', descripcion: (resP.error || resC.error), accion: botonReintentar() });
        return;
    }
    productos = resP.data;
    categorias = [...resC.data].sort((a, b) => a.orden - b.orden);
    mapaCategorias = new Map(categorias.map((c) => [c.id, c]));

    const filtros = leerURL();
    if (filtros.categoria && !mapaCategorias.has(filtros.categoria)) filtros.categoria = '';
    $buscar.value = filtros.q;
    $ficha.checked = filtros.ficha;
    pintar(filtros);

    // Chips: filtrar sin recargar la página
    $chips.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-categoria]');
        if (!a || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        const f = { ...estadoActual(), categoria: a.dataset.categoria };
        escribirURL(f, { push: true });
        pintar(f);
        $titulo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    let espera;
    $buscar.addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(() => { const f = estadoActual(); escribirURL(f); pintar(f); }, 200);
    });
    $buscar.form?.addEventListener('submit', (e) => e.preventDefault());

    $ficha.addEventListener('change', () => { const f = estadoActual(); escribirURL(f); pintar(f); });

    window.addEventListener('popstate', () => {
        const f = leerURL();
        $buscar.value = f.q;
        $ficha.checked = f.ficha;
        pintar(f);
    });
}

iniciar();
