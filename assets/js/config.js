/**
 * Configuración central del sitio.
 * Datos de contacto tomados del catálogo oficial de SOMOS OBRA.
 */
export const CONFIG = {
    nombre: 'SOMOS OBRA',
    whatsapp: '524432649828',          // Formato internacional, sin "+" ni espacios (requerido por wa.me)
    telefonoVisible: '443 264 9828',
    telefonoHref: 'tel:+524432649828',
    correo: 'publicidadso@outlook.com',
    mensajeGeneral: 'Hola, quiero información sobre SOMOS OBRA.',
    rutas: {
        productos: 'data/productos.json',
        categorias: 'data/categorias.json',
        marcas: 'data/marcas.json',
    },
};

/** Crea un enlace de WhatsApp con mensaje prellenado. */
export function whatsappUrl(mensaje = CONFIG.mensajeGeneral) {
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensaje.trim())}`;
}

/** Mensaje estándar para cotizar un producto. */
export function mensajeProducto(producto) {
    return `Hola, quiero cotizar: ${producto.nombre}.`;
}
