import type { Perfil, Rol } from "./types";

/** Los docentes y administradores comparten las mismas herramientas. */
export function esStaff(perfil: Pick<Perfil, "rol"> | null | undefined): boolean {
  return perfil?.rol === "docente" || perfil?.rol === "admin";
}

/**
 * Las cuentas creadas antes de la migración no tenían código y siguen activas:
 * `acceso_activo` no existe en su fila, por eso undefined cuenta como activo.
 */
export function accesoActivo(
  perfil: Pick<Perfil, "acceso_activo"> | null | undefined
): boolean {
  return perfil?.acceso_activo !== false;
}

export function destinoSegunRol(perfil: Pick<Perfil, "rol"> | null | undefined): string {
  return esStaff(perfil) ? "/docente" : "/dashboard";
}

export function rolesPermitidos(rol: Rol | Rol[] | undefined): Rol[] | null {
  if (!rol) return null;
  return Array.isArray(rol) ? rol : [rol];
}
