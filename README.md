# CapyMarket

Tienda online de fruta, frutos secos y huevos, hecha con Next.js, TypeScript, Tailwind y PostgreSQL.
Reescritura de un proyecto académico de la UTN, originalmente en HTML, JavaScript y Express.

## Estado

- [x] Catálogo desde PostgreSQL
- [x] Carrito
- [x] Pedidos y control de stock
- [ ] Pago con Mercado Pago (modo prueba)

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
