import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { INGRESAR, leerAdmin } from "./auth";

/**
 * El candado del panel. Va al principio de cada página y de cada acción:
 * las acciones se pueden llamar directo, sin pasar por la página.
 */
export const exigirAdmin = cache(async () => {
  const admin = await leerAdmin(await headers());
  if (!admin) redirect(INGRESAR);
  return admin;
});
