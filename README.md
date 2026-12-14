# EduClaret

Inglés paso a paso para estudiantes del Colegio Claret de Cali: un camino de 8 etapas (A1 a C1),
lecciones de 16 ejercicios, práctica, duelos con ranking por salón y grado, tienda y panel docente.

Producción: https://educlaret.vercel.app

## Stack

- Next.js 16 (App Router, Cache Components) con TypeScript
- Tailwind CSS 4 y Framer Motion
- Supabase (Auth, Postgres con RLS y funciones RPC)

## Desarrollo

```bash
npm install
npm run dev
```

Variables necesarias en `.env.local` (y en Vercel para producción):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Antes de publicar, todo esto debe pasar sin errores ni avisos:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Estructura

- `src/lib`: lógica de datos y reglas (sesión, roles, progreso, lecciones, ranking, tienda, códigos de salón).
- `src/components`: vistas por área (`camino`, `leccion`, `practica`, `ranked`, `tienda`, `perfil`, `salto`, `docente`, `acceso`, `portada`).
- `src/app`: rutas. `(app)` lleva la navegación principal, `(enfoque)` las pantallas sin distracciones y `(acceso)` el ingreso.
- `src/proxy.ts`: primera barrera de rutas; la autorización real la hacen RLS y las funciones de Supabase.
- `supabase/`: SQL histórico del esquema y `migrations/` con los cambios de la v2.
