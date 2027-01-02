"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { INGRESAR, obtenerAuth } from "./auth";

/** Manda a GitHub a identificarse. */
export async function ingresar(): Promise<void> {
  const { url } = await obtenerAuth().api.signInSocial({
    body: { provider: "github", callbackURL: "/admin", errorCallbackURL: INGRESAR },
    headers: await headers(),
  });
  if (!url) throw new Error("No se pudo iniciar el ingreso con GitHub");
  redirect(url);
}

export async function salir(): Promise<void> {
  await obtenerAuth().api.signOut({ headers: await headers() });
  redirect(INGRESAR);
}
