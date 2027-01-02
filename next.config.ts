import type { NextConfig } from "next";

const esDesarrollo = process.env.NODE_ENV === "development";

// CSP: la lista de lo que el navegador puede cargar. Lo que no está acá, lo bloquea.
// 'unsafe-inline' hace falta porque las páginas se arman por adelantado (cacheComponents)
// y no pueden llevar un nonce, que cambia en cada visita.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  // Sin JavaScript, los formularios de pago y de ingreso redirigen directo a estos sitios.
  "form-action 'self' https://*.mercadopago.com https://*.mercadopago.com.ar https://github.com",
  "frame-ancestors 'none'", // Nadie puede meter la tienda dentro de otra página.
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
