# CapyMarket

Tienda online de fruta, frutos secos y huevos, hecha con Next.js, TypeScript, Tailwind y PostgreSQL.
Reescritura de un proyecto académico de la UTN, originalmente en HTML, JavaScript y Express.

**[Ver la tienda online](https://capymarketnext.vercel.app)**

Es una demostración: los pagos usan el modo de prueba de Mercado Pago y no se entregan productos.

## Estado

- [x] Catálogo desde PostgreSQL
- [x] Carrito
- [x] Pedidos y control de stock
- [x] Pago con Mercado Pago (Checkout Pro, API de Orders)

## Cómo correrla

Necesitás Node 22 o superior y Docker.

```bash
npm install
cp .env.example .env.local
docker compose up -d
npm run db:migrar
npm run dev
```

Abrí http://localhost:3000

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run db:migrar` | Aplica las migraciones SQL pendientes |
| `npm test` | Corre los tests rápidos, sin base |
| `npm run test:db` | Corre los tests de pedidos contra PostgreSQL, en un esquema aparte |
| `npm run lint` | Revisa el código |
| `npm run build` | Compila para producción |

## Bases de datos

| Entorno | Base | Migraciones |
|---|---|---|
| Local | PostgreSQL en Docker | `npm run db:migrar` |
| Versión de prueba (preview) | Una copia propia en Neon | Solas, al compilar en Vercel |
| Producción | La principal en Neon | A mano, antes de mergear el código que las necesita |

Para producción, con las variables de Neon en `.env.nube` (Git lo ignora):

```bash
node --env-file=.env.nube db/migrar.mjs
```

Si una versión de prueba recibe la base de producción, la compilación se corta.

## Datos personales

El nombre, el teléfono, la dirección y el token del comprador se borran después de 30 días. La venta queda.
Lo hace una tarea diaria de Vercel (`vercel.json`), que necesita la variable `CRON_SECRET` en producción.

## Panel de administración

Está en `/admin` y se entra con GitHub. Las cuentas permitidas están en `src/lib/auth.ts`, por número de usuario.

Necesita una OAuth App de GitHub por entorno, con `<APP_URL>/api/auth/callback/github` como dirección de regreso, y las variables `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `BETTER_AUTH_SECRET`. En las versiones de prueba de Vercel no funciona, porque cada una tiene otra dirección.

## Probar los pagos

1. En Mercado Pago, creá una aplicación de prueba con Checkout Pro y copiá su Access Token en `MP_ACCESS_TOKEN`.
2. Pagá con el email del comprador de prueba (`test_user_...@testuser.com`), no con el tuyo.
3. En local, al terminar volvé a la tienda y tocá "Ya pagué, verificar".

Para recibir webhooks hace falta una dirección pública. Con la tienda publicada:

1. Poné esa dirección en `APP_URL`.
2. En la configuración de Webhooks de la aplicación, registrá `<APP_URL>/api/mercadopago/webhook` con el evento **Order**.
3. Copiá la clave secreta en `MP_WEBHOOK_SECRET`.

## Uso de IA

Desarrollado con asistencia de Claude Code (IA). Las decisiones, la revisión y las pruebas de pago son mías.
