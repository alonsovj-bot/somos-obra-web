/**
 * Componentes de interfaz generados con DOM (sin innerHTML con datos externos).
 */
import { mensajeProducto, whatsappUrl } from './config.js';
import { icon } from './icons.js';

/** Crea un elemento con atributos e hijos. */
export function el(tag, attrs = {}, ...hijos) {
    const nodo = document.createElement(tag);
    for (const [clave, valor] of Object.entries(attrs)) {
        if (valor === null || valor === undefined || valor === false) continue;
        if (clave === 'class') nodo.className = valor;
        else if (clave === 'text') nodo.textContent = valor;
        else nodo.setAttribute(clave, valor === true ? '' : valor);
    }
    for (const hijo of hijos.flat()) {
        if (hijo === null || hijo === undefined || hijo === false) continue;
        nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
    }
    return nodo;
}

export const urlProducto = (p) => `producto.html?id=${encodeURIComponent(p.id)}`;

function enlaceExterno(attrs, ...hijos) {
    return el('a', { ...attrs, target: '_blank', rel: 'noopener noreferrer' }, ...hijos,
        el('span', { class: 'sr-only', text: ' (se abre en otra pestaña)' }));
}

export function imagenProducto(p, { clase = '', prioridad = false } = {}) {
    if (!p.imagen) {
        return el('div', { class: `media-placeholder ${clase}`, role: 'img', 'aria-label': `${p.nombre} (imagen pendiente)` },
            icon('paquete'), el('span', { text: 'Imagen pendiente' }));
    }
    return el('img', {
        src: p.imagen, alt: p.nombre, class: clase, width: 640, height: 640,
        loading: prioridad ? 'eager' : 'lazy', decoding: 'async',
    });
}

export function enlaceFicha(p, { clase = 'link-ficha' } = {}) {
    if (!p.fichaTecnica) return null;
    const esPdf = p.fichaTecnica.tipo === 'pdf';
    return enlaceExterno(
        { href: p.fichaTecnica.url, class: clase },
        icon(esPdf ? 'ficha' : 'externo'),
        esPdf ? 'Ficha técnica (PDF)' : `Información del fabricante`,
    );
}

/** Tarjeta de producto: sin precio; la acción principal es cotizar por WhatsApp. */
export function tarjetaProducto(p, categorias = new Map()) {
    const cat = categorias.get(p.categoria);
    return el('article', { class: 'product-card' },
        el('div', { class: 'product-media' },
            el('a', { href: urlProducto(p), tabindex: '-1', 'aria-hidden': 'true' }, imagenProducto(p)),
            p.imagenIlustrativa ? el('span', { class: 'badge badge-note', text: 'Imagen ilustrativa' }) : null,
        ),
        el('div', { class: 'product-body' },
            el('div', { class: 'product-meta' },
                p.marca ? el('span', { class: 'brand', text: p.marca }) : null,
                el('span', { class: 'sub', text: p.subcategoria || cat?.nombre || '' }),
            ),
            el('h3', {}, el('a', { href: urlProducto(p), text: p.nombre })),
            el('p', { class: 'desc', text: p.descripcion }),
            el('div', { class: 'product-actions' },
                enlaceExterno(
                    { href: whatsappUrl(mensajeProducto(p)), class: 'btn btn-dark btn-sm btn-block', 'aria-label': `Cotizar ${p.nombre} por WhatsApp (se abre en otra pestaña)` },
                    icon('whatsapp'), 'Cotizar',
                ),
                enlaceFicha(p),
            ),
        ),
    );
}

export function estado(contenedor, { tipo = 'vacio', titulo, descripcion, accion = null }) {
    const error = tipo === 'error';
    contenedor.replaceChildren(
        el('div', { class: `state ${error ? 'state-error' : ''}`, role: error ? 'alert' : 'status' },
            icon(error ? 'alerta' : 'buscar'),
            el('strong', { text: titulo }),
            descripcion ? el('p', { text: descripcion }) : null,
            accion,
        ),
    );
}

export function esqueletos(contenedor, cantidad = 8, clase = 'grid grid-4') {
    const lista = el('div', { class: clase, role: 'status', 'aria-label': 'Cargando productos' });
    for (let i = 0; i < cantidad; i++) lista.append(el('div', { class: 'skeleton skeleton-card' }));
    lista.append(el('span', { class: 'sr-only', text: 'Cargando…' }));
    contenedor.replaceChildren(lista);
}

export function botonReintentar() {
    const b = el('button', { type: 'button', class: 'btn btn-primary', text: 'Reintentar' });
    b.addEventListener('click', () => window.location.reload());
    return b;
}
