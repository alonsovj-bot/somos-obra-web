# SOMOS OBRA — Sitio web

Sitio en **HTML, CSS y JavaScript puro**, sin frameworks, sin npm y sin compilación.
Se publica en **Cloudflare Pages** desde **GitHub**. El catálogo se lee de **Supabase**.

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
├── supabase/migrations/  Tablas, políticas RLS y datos iniciales (ya aplicados)
├── data/                 Catálogo (fuente de verdad; también respaldo del sitio)
├── scripts/sincronizar.mjs  Copia data/*.json a Supabase
│   ├── productos.json    167 productos
│   ├── categorias.json   10 categorías
│   └── marcas.json
├── assets/
│   ├── css/  variables.css · base.css · components.css · pages.css
│   ├── js/   config.js · data.js · ui.js · icons.js · main.js · inicio.js · catalogo.js · producto.js
│   └── img/  productos/ · categorias/ · logo/ · marcas/
├── _headers · robots.txt · favicon.ico
```

## Supabase

- Proyecto: `psbdgptkqvszcwyfofeh` (organización SomosObra-web). URL y clave pública en `assets/js/config.js`.
- Tablas: `productos`, `categorias`, `marcas`. Cualquiera puede **leer** los registros con `activo = true`; nadie puede escribir desde el sitio (RLS).
- La clave del sitio es la *publishable* (pública por diseño). **Nunca** pongas la `service_role` ni la clave secreta en el sitio.
- `assets/js/data.js` consulta la API REST; si Supabase falla, usa `data/*.json`.
- `data/*.json` es la **fuente de verdad**: Supabase se actualiza desde ahí con `scripts/sincronizar.mjs`.
- El total de cada categoría se calcula solo; no hay que mantenerlo.

## Editar productos

1. Edita `data/productos.json` (o `categorias.json` / `marcas.json`) en VS Code. Imágenes nuevas en `assets/img/productos/`.
2. Revisa qué cambiaría (no modifica nada):

   ```bash
   node scripts/sincronizar.mjs
   ```

3. Si el resumen es correcto, aplícalo. El catálogo cambia en el sitio al recargar:

   ```bash
   node scripts/sincronizar.mjs --aplicar
   ```

4. Haz commit y `git push` (guarda el historial, actualiza el respaldo y publica las imágenes nuevas).

El comando deja Supabase **igual** que los archivos: agrega, actualiza y **elimina** lo que ya no esté en ellos.
Por eso no edites el catálogo en el Table Editor de Supabase: la siguiente sincronización lo revertiría.
Antes de enviar nada revisa errores (ids repetidos, categorías que no existen, imágenes que faltan).

**Clave secreta (una sola vez por computadora):** en Supabase → Project Settings → API Keys → *Secret keys*,
crea o copia una clave `sb_secret_…` y guárdala en `C:\Users\<tu usuario>\.somos-obra\supabase.env`:

```text
SUPABASE_SECRET_KEY=sb_secret_...
```

Ese archivo está fuera del proyecto a propósito: nunca se sube a GitHub ni al sitio. No la compartas ni la pegues
en chats. Si se filtra, bórrala en Supabase y crea otra.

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

Opcionales: `"colores": ["Negro", "Blanco"]`, `"presentacion": "Aerosol 425 mL"`, `"activo": false` (oculta el producto sin borrarlo).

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
- **Supabase (siguiente paso)**: imágenes en Supabase Storage y tabla `solicitudes` si se agrega un formulario.
- **Panel administrativo** con Supabase Auth.
- **SEO de productos**: el detalle se genera con JavaScript; con Supabase se puede evaluar generar páginas estáticas por producto.
