/**
 * Página de inicio: productos destacados (campo "destacado" en data/productos.json).
 */
import { getCategorias, getProductos } from './data.js';
import { botonReintentar, el, esqueletos, estado, tarjetaProducto } from './ui.js';

const $destacados = document.getElementById('destacados-lista');

async function iniciar() {
    if (!$destacados) return;
    esqueletos($destacados, 8);
    const [resP, resC] = await Promise.all([getProductos(), getCategorias()]);
    if (!resP.ok || !resC.ok) {
        estado($destacados, { tipo: 'error', titulo: 'No pudimos cargar los productos', descripcion: resP.error || resC.error, accion: botonReintentar() });
        return;
    }
    const categorias = new Map(resC.data.map((c) => [c.id, c]));
    const lista = resP.data.filter((p) => p.destacado).slice(0, 8);
    if (!lista.length) {
        $destacados.closest('section').hidden = true;
        return;
    }
    $destacados.replaceChildren(el('ul', { class: 'grid grid-4' }, lista.map((p) => el('li', {}, tarjetaProducto(p, categorias)))));
}

iniciar();
