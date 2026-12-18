-- Catálogo público: categorías, marcas y productos.
-- Lectura pública (anon) solo de registros activos; sin escritura pública.

create table public.categorias (
  id          text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre      text not null,
  descripcion text,
  imagen      text,
  orden       integer not null default 0,
  activo      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.marcas (
  id         text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre     text not null,
  logo       text,
  orden      integer not null default 0,
  activo     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.productos (
  id                 text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre             text not null,
  descripcion        text not null default '',
  categoria_id       text not null references public.categorias (id) on update cascade,
  subcategoria       text,
  marca              text,
  imagen             text,
  imagen_ilustrativa boolean not null default false,
  ficha_url          text,
  ficha_tipo         text check (ficha_tipo in ('pdf', 'pagina')),
  ficha_fuente       text,
  colores            text[],
  presentacion       text,
  destacado          boolean not null default false,
  orden              integer not null default 0,
  activo             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint ficha_completa check ((ficha_url is null) = (ficha_tipo is null))
);

create index productos_categoria_idx on public.productos (categoria_id);
create index productos_orden_idx on public.productos (orden);

create function public.tocar_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger categorias_updated before update on public.categorias for each row execute function public.tocar_updated_at();
create trigger marcas_updated     before update on public.marcas     for each row execute function public.tocar_updated_at();
create trigger productos_updated  before update on public.productos  for each row execute function public.tocar_updated_at();

alter table public.categorias enable row level security;
alter table public.marcas     enable row level security;
alter table public.productos  enable row level security;

create policy "Lectura pública de categorías activas" on public.categorias for select to anon, authenticated using (activo);
create policy "Lectura pública de marcas activas"     on public.marcas     for select to anon, authenticated using (activo);
create policy "Lectura pública de productos activos"  on public.productos  for select to anon, authenticated using (activo);

revoke all on public.categorias, public.marcas, public.productos from anon, authenticated;
grant select on public.categorias, public.marcas, public.productos to anon, authenticated;
