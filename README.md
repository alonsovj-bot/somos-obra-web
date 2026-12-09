# SOMOS OBRA — Sitio web

Sitio en **HTML, CSS y JavaScript puro**, sin frameworks, sin npm y sin compilación.
Se publica en **Cloudflare Pages** desde **GitHub**. Supabase se conectará en la siguiente fase.

## Ejecutar en tu computadora

El catálogo lee archivos JSON, así que necesita un servidor local (abrir el HTML con doble clic no funciona):

```bash
cd somos-obra-web
python -m http.server 5500        # en Windows también: py -m http.server 5500
```

Abre `http://localhost:5500`. Para detener: `Ctrl + C`.

## Publicar en Cloudflare Pages

1. Sube esta carpeta a un repositorio de GitHub.
2. En Cloudflare → Workers & Pages → Create → Pages → *Connect to Git* → elige el repositorio.
3. Configuración de compilación: **Framework preset: None**, **Build command: (vacío)**, **Build output directory: `/`**.
4. Cada `git push` publica automáticamente. `_headers` (seguridad y caché) y `404.html` funcionan solos.

## Estructura

```text
somos-obra-web/
├── index.html            Inicio
├── productos.html        Catálogo (filtro por categoría, búsqueda, "solo con ficha técnica")
├── producto.html         Detalle: producto.html?id=<id>
├── servicios.html · nosotros.html · contacto.html · 404.html
├── admin/index.html      Panel (estructura; se habilita con Supabase)
├── data/
│   ├── productos.json    168 productos
│   ├── categorias.json   10 categorías
│   └── marcas.json
├── assets/
│   ├── css/  variables.css · base.css · components.css · pages.css
│   ├── js/   config.js · data.js · ui.js · icons.js · main.js · inicio.js · catalogo.js · producto.js
│   └── img/  productos/ · categorias/ · logo/ · marcas/
├── _headers · robots.txt · favicon.ico
```

## Editar productos (mientras no exista el panel)

Cada producto en `data/productos.json`:

```json
{
  "id": "thermotek-max-10-anos-blanco-y-rojo-19-lt",
  "nombre": "THERMOTEK MAX 10 AÑOS BLANCO Y ROJO 19 LT",
  "descripcion": "Impermeabilizante de máxima duración…",
  "categoria": "thermotek",
  "subcategoria": "Impermeabilizantes acrílicos",
  "marca": "Thermotek",
  "imagen": "assets/img/productos/….webp",
  "imagenIlustrativa": false,
  "fichaTecnica": { "url": "https://…pdf", "tipo": "pdf", "fuente": "Thermotek" },
  "destacado": true,
  "orden": 10
}
```

- `id`: único, sin espacios ni acentos (es la dirección del producto).
- `imagen`: `null` muestra "Imagen pendiente".
- `imagenIlustrativa: true` muestra la etiqueta "Imagen ilustrativa" (foto compartida por varias medidas).
- `fichaTecnica.tipo`: `"pdf"` (ficha directa) o `"pagina"` (página del fabricante). `null` si no hay.
- `destacado: true`: aparece en "Más vendidos" de la página de inicio (máx. 8).
- No hay campo de precio a propósito.

## Logotipos de marcas

En `assets/img/marcas/`: Berel, Thermotek, PASA, FTP, Sika, Chovatek y Truper.

## Datos de contacto

- WhatsApp general: 443 264 9828 · publicidadso@outlook.com (`assets/js/config.js` y pie de página).
- Horario (ambas sucursales): lunes a viernes 8:00–18:00 · sábado 9:00–14:00.
- Sucursal Periodismo: Avenida Periodismo 2110, Morelia, Mich. · 443 264 9828 · s_opedidos@hotmail.com
- Sucursal Morelos Sur: Morelos Sur 1650, Morelia, Mich. · 443 314 2205 · moreloss@hotmail.com
- Facebook: https://www.facebook.com/profile.php?id=61586407107184

## Pendientes

- **Dominio**: al tenerlo, agregar `<link rel="canonical">`, Open Graph con URL absoluta y `sitemap.xml`.
- **Fichas técnicas sin localizar** (se muestra "Solicita la ficha por WhatsApp"): Berelex, Rekolor, Esmalte Summa Brillante 6002, Thermotek Fiber Max 10, Max 7, Fiber Max 7, Fiber Max 3.
- **Fichas a nivel línea** (enlace a la página del fabricante, no al PDF exacto): PASA Instalador (3) y PASA Emul. Asf. Fibratada; silletas FTP excepto piramidal. Confirmar variante exacta.
- **Supabase**: tablas `productos`, `categorias`, `marcas`, `solicitudes` con RLS; reemplazar `assets/js/data.js`. Usar solo la clave pública (anon). Nunca la `service_role` en el sitio.
- **Panel administrativo** con Supabase Auth.
- **SEO de productos**: el detalle se genera con JavaScript; con Supabase se puede evaluar generar páginas estáticas por producto.
