/**
 * Página de detalle: producto.html?id=<id>
 */
import { mensajeProducto, whatsappUrl } from './config.js';
import { getCategorias, getProductos } from './data.js';
import { icon } from './icons.js';
import { botonReintentar, el, estado, imagenProducto, tarjetaProducto } from './ui.js';

const $detalle = document.getElementById('producto-detalle');
const $migas = document.getElementById('producto-migas');
const $relacionados = document.getElementById('producto-relacionados');
const $relacionadosLista = document.getElementById('producto-relacionados-lista');

function metaDescripcion(texto) {
    document.querySelector('meta[name="description"]')?.setAttribute('content', texto);
}

function datosEstructurados(p) {
    // Producto sin "offers": el catálogo no publica precios.
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.descripcion };
    if (p.marca) ld.brand = { '@type': 'Brand', name: p.marca };
    if (p.imagen) ld.image = new URL(p.imagen, window.location.href).href;
    const s = el('script', { type: 'application/ld+json' });
    s.textContent = JSON.stringify(ld);
    document.head.append(s);
}

function bloqueFicha(p) {
    if (!p.fichaTecnica) {
        return el('div', { class: 'ficha-box' },
            el('h2', {}, icon('ficha'), 'Ficha técnica'),
            el('p', { text: 'Solicita la ficha técnica de este producto a nuestro equipo por WhatsApp.' }),
        );
    }
    const esPdf = p.fichaTecnica.tipo === 'pdf';
    return el('div', { class: 'ficha-box' },
        el('h2', {}, icon('ficha'), esPdf ? 'Ficha técnica oficial' : 'Información del fabricante'),
        el('p', { text: esPdf
            ? `Documento publicado por ${p.fichaTecnica.fuente}. Se abre en otra pestaña.`
            : `Página oficial de ${p.fichaTecnica.fuente} con la línea de este producto. Confirma la presentación exacta con nuestro equipo.` }),
        el('a', { href: p.fichaTecnica.url, class: 'btn btn-outline', target: '_blank', rel: 'noopener noreferrer' },
            icon(esPdf ? 'ficha' : 'externo'), esPdf ? 'Abrir ficha técnica (PDF)' : 'Ver en sitio del fabricante',
            el('span', { class: 'sr-only', text: ' (se abre en otra pestaña)' })),
    );
}

async function iniciar() {
    const id = new URLSearchParams(window.location.search).get('id');
    const [resP, resC] = await Promise.all([getProductos(), getCategorias()]);

    if (!resP.ok || !resC.ok) {
        estado($detalle, { tipo: 'error', titulo: 'No pudimos cargar el producto', descripcion: resP.error || resC.error, accion: botonReintentar() });
        return;
    }
    const categorias = new Map(resC.data.map((c) => [c.id, c]));
    const p = resP.data.find((x) => x.id === id);

    if (!p) {
        document.title = 'Producto no encontrado | SOMOS OBRA';
        estado($detalle, {
            titulo: 'No encontramos este producto',
            descripcion: 'Es posible que el enlace haya cambiado. Revisa el catálogo o pregúntanos directamente.',
            accion: el('a', { class: 'btn btn-primary', href: 'productos.html', text: 'Ir al catálogo' }),
        });
        return;
    }

    const cat = categorias.get(p.categoria);
    document.title = `${p.nombre} | SOMOS OBRA`;
    metaDescripcion(`${p.nombre}. ${p.descripcion} Cotiza con SOMOS OBRA por WhatsApp.`);
    datosEstructurados(p);

    $migas.replaceChildren(
        el('li', {}, el('a', { href: 'productos.html', text: 'Productos' })),
        cat ? el('li', {}, el('a', { href: `productos.html?categoria=${encodeURIComponent(cat.id)}`, text: cat.nombre })) : null,
        el('li', { 'aria-current': 'page', text: p.subcategoria || p.nombre }),
    );

    const specs = el('dl', { class: 'spec-list' },
        p.marca ? [el('dt', { text: 'Marca' }), el('dd', { text: p.marca })] : null,
        cat ? [el('dt', { text: 'Categoría' }), el('dd', { text: cat.nombre })] : null,
        p.subcategoria ? [el('dt', { text: 'Línea' }), el('dd', { text: p.subcategoria })] : null,
        p.presentacion ? [el('dt', { text: 'Presentación' }), el('dd', { text: p.presentacion })] : null,
        Array.isArray(p.colores) && p.colores.length
            ? [el('dt', { text: 'Colores' }), el('dd', { text: p.colores.join(', ') })] : null,
        [el('dt', { text: 'Precio' }), el('dd', { text: 'Bajo cotización' })],
    );

    $detalle.replaceChildren(
        el('div', { class: 'product-detail' },
            el('div', {},
                el('div', { class: 'product-detail-media' }, imagenProducto(p, { prioridad: true })),
                p.imagenIlustrativa ? el('p', { class: 'catalog-disclaimer', text: 'Imagen ilustrativa de la línea de producto.' }) : null,
            ),
            el('div', { class: 'product-detail-info' },
                el('h1', { text: p.nombre }),
                el('p', { class: 'lead', text: p.descripcion }),
                specs,
                el('div', { class: 'detail-actions' },
                    el('a', { href: whatsappUrl(mensajeProducto(p)), class: 'btn btn-whatsapp btn-lg', target: '_blank', rel: 'noopener noreferrer' },
                        icon('whatsapp'), 'Cotizar por WhatsApp', el('span', { class: 'sr-only', text: ' (se abre en otra pestaña)' })),
                    el('a', { href: cat ? `productos.html?categoria=${encodeURIComponent(cat.id)}` : 'productos.html', class: 'btn btn-outline btn-lg', text: 'Ver más productos' }),
                ),
                bloqueFicha(p),
            ),
        ),
    );

    // Relacionados: misma subcategoría, después misma categoría
    const relacionados = resP.data
        .filter((x) => x.id !== p.id && x.categoria === p.categoria)
        .sort((a, b) => (b.subcategoria === p.subcategoria) - (a.subcategoria === p.subcategoria))
        .slice(0, 4);
    if (relacionados.length) {
        $relacionadosLista.replaceChildren(...relacionados.map((r) => el('li', {}, tarjetaProducto(r, categorias))));
        $relacionados.hidden = false;
    }
}

iniciar();
