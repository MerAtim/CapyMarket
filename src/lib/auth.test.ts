import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { leerAdmin, obtenerAuth } from "./auth";

const TIENDA = "https://tienda.test";
const ADMIN = 127444671;

beforeEach(() => {
  vi.stubEnv("APP_URL", TIENDA);
  vi.stubEnv("BETTER_AUTH_SECRET", "x9".repeat(32));
  vi.stubEnv("GITHUB_CLIENT_ID", "id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "secreto");
});
afterEach(() => vi.unstubAllGlobals());

// GitHub simulado: responde como si se hubiera identificado esa persona.
function simularGitHub(id: number) {
  vi.stubGlobal("fetch", async (entrada: string | URL | Request) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada);
    const email = `${id}@test.com`;
    if (url.endsWith("/login/oauth/access_token")) {
      return Response.json({ access_token: "token", token_type: "bearer", scope: "read:user" });
    }
    if (url.endsWith("/user")) return Response.json({ id, login: "MerAtim", name: "Mer", email });
    if (url.endsWith("/user/emails")) {
      return Response.json([{ email, primary: true, verified: true }]);
    }
    throw new Error(`Pedido inesperado: ${url}`);
  });
}

const aCookies = (cabeceras: Headers) =>
  cabeceras
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .filter((c) => !c.endsWith("="))
    .join("; ");

/** Hace todo el recorrido: sale a GitHub y vuelve. */
async function entrar(id: number, estado?: string) {
  simularGitHub(id);
  const { headers, response } = await obtenerAuth().api.signInSocial({
    body: { provider: "github", callbackURL: "/admin", errorCallbackURL: "/admin/ingresar" },
    returnHeaders: true,
  });
  const state = estado ?? new URL(response.url!).searchParams.get("state");
  const vuelta = await obtenerAuth().handler(
    new Request(`${TIENDA}/api/auth/callback/github?code=c&state=${state}`, {
      headers: { cookie: aCookies(headers) },
    }),
  );
  return {
    destino: vuelta.headers.get("location"),
    setCookie: vuelta.headers.getSetCookie(),
    cookie: aCookies(vuelta.headers),
  };
}

const quien = (cookie: string) => leerAdmin(new Headers({ cookie }));

test("quien administra entra y la sesión lo reconoce", async () => {
  const { destino, cookie, setCookie } = await entrar(ADMIN);
  expect(destino).toMatch(/\/admin$/);
  expect(await quien(cookie)).toEqual({ nombre: "Mer" });
  for (const c of setCookie.filter((c) => c.includes("session"))) {
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/Secure/i);
  }
});

test("otra cuenta de GitHub no entra, aunque tenga el mismo nombre", async () => {
  const { destino, cookie } = await entrar(999);
  expect(destino).toContain("/admin/ingresar");
  expect(destino).toContain("error=sin_permiso");
  expect(await quien(cookie)).toBeNull();
});

test("sin sesión, con una cookie inventada o una alterada, no hay acceso", async () => {
  const { cookie } = await entrar(ADMIN);
  expect(await quien(cookie)).not.toBeNull(); // Sin tocarla, sirve.
  expect(await quien("")).toBeNull();
  expect(await quien("__Secure-better-auth.session_token=inventada")).toBeNull();
  expect(await quien(cookie.replace(/=(.{8})/g, "=AAAAAAAA"))).toBeNull();
});

test("no acepta una vuelta de GitHub que no se pidió desde acá", async () => {
  const { destino, cookie } = await entrar(ADMIN, "estado-inventado");
  expect(destino).toContain("error=");
  expect(await quien(cookie)).toBeNull();
});

test("la sesión vence a las 8 horas", async () => {
  const { cookie } = await entrar(ADMIN);
  const horas = (n: number) => n * 60 * 60 * 1000;
  const inicio = Date.now();
  vi.useFakeTimers({ toFake: ["Date"], now: inicio + horas(7.9) });
  try {
    expect(await quien(cookie)).not.toBeNull();
    vi.setSystemTime(inicio + horas(8.1));
    expect(await quien(cookie)).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test("una sesión válida de alguien que salió de la lista deja de servir", async () => {
  const sesion = await obtenerAuth().api.getSession({
    headers: new Headers({ cookie: (await entrar(ADMIN)).cookie }),
  });
  vi.spyOn(obtenerAuth().api, "getSession").mockResolvedValueOnce({
    ...sesion!,
    user: { ...sesion!.user, githubId: "999" },
  } as never);
  expect(await quien("")).toBeNull();
});

test("no se puede cambiar el número de usuario después de entrar", async () => {
  const { cookie } = await entrar(ADMIN);
  const respuesta = await obtenerAuth().handler(
    new Request(`${TIENDA}/api/auth/update-user`, {
      method: "POST",
      headers: { cookie, origin: TIENDA, "content-type": "application/json" },
      body: JSON.stringify({ githubId: "999" }),
    }),
  );
  expect(respuesta.status).toBe(404);
});
