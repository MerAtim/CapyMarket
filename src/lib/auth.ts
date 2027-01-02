import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { variable } from "./entorno";

// Números de usuario de GitHub que pueden entrar al panel. Son públicos.
// Se usa el número y no el nombre: el nombre se puede cambiar y lo puede tomar otra persona.
const ADMINS = ["127444671"]; // MerAtim

export const INGRESAR = "/admin/ingresar";
const HORAS_DE_SESION = 8;

function crearAuth() {
  const duracion = 60 * 60 * HORAS_DE_SESION;
  return betterAuth({
    baseURL: variable("APP_URL"),
    secret: variable("BETTER_AUTH_SECRET"),
    socialProviders: {
      github: {
        clientId: variable("GITHUB_CLIENT_ID"),
        clientSecret: variable("GITHUB_CLIENT_SECRET"),
        mapProfileToUser: (perfil) => ({ githubId: String(perfil.id) }),
      },
    },
    user: {
      // Lo completa mapProfileToUser. Con "input: false" la librería también lo descarta ahí.
      additionalFields: { githubId: { type: "string", required: false } },
      // GitHub dice quién es. Acá se decide si puede entrar.
      validateUserInfo: ({ source }) => {
        const id = source.oauth?.profile?.id;
        if (source.oauth?.providerId === "github" && ADMINS.includes(String(id))) return;
        return { error: "sin_permiso" };
      },
    },
    // Sin base: la sesión viaja cifrada en una cookie y vence a las 8 horas.
    session: {
      expiresIn: duracion,
      cookieCache: { enabled: true, strategy: "jwe", maxAge: duracion, refreshCache: false },
    },
    account: { storeStateStrategy: "cookie", storeAccountCookie: false }, // No guarda el token de GitHub.
    disabledPaths: ["/update-user"], // Nadie puede cambiar su githubId después de entrar.
    onAPIError: { errorURL: INGRESAR },
    telemetry: { enabled: false },
    plugins: [nextCookies()], // Tiene que ser el último.
  });
}

let auth: ReturnType<typeof crearAuth> | undefined;

/** Se crea al usarla: así la tienda compila y funciona aunque falten las claves del panel. */
export function obtenerAuth() {
  return (auth ??= crearAuth());
}

/** Devuelve quién administra, o null. Vuelve a mirar la lista en cada pedido. */
export async function leerAdmin(cabeceras: Headers): Promise<{ nombre: string } | null> {
  const sesion = await obtenerAuth().api.getSession({ headers: cabeceras });
  if (!sesion || !ADMINS.includes(sesion.user.githubId ?? "")) return null;
  return { nombre: sesion.user.name };
}
