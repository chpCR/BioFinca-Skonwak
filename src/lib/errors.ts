const messages = [
  "",
  "Sesión vencida. Volvé a ingresar.",
  "Acceso denegado.",
  "Finca sin asignar.",
  "Registro duplicado.",
  "Sin conexión. Reintentá al recuperar la red.",
  "Saldo insuficiente.",
  "Acceso suspendido.",
  "No se pudo guardar.",
  "Acceso pendiente de verificación.",
  "No se pudo completar la operación.",
  "Revisá los datos ingresados.",
];
export class Aviso extends Error {}
export function safeError(e: any) {
  const code =
    Number(/^BF-(00[1-9]|01[01])$/.exec(e?.message)?.[1]) ||
    (
      {
        42501: 2,
        23505: 4,
        23514: 11,
        23503: 11,
        PGRST301: 1,
        invalid_credentials: 2,
        email_not_confirmed: 9,
      } as Record<string, number>
    )[e?.code] ||
    (!navigator.onLine || /failed to fetch/i.test(e?.message)
      ? 5
      : /saldo insuficiente|stock insuficiente/i.test(e?.message)
        ? 6
        : e instanceof Aviso
          ? 11
          : 10);
  return (
    "BF-" +
    String(code).padStart(3, "0") +
    " · " +
    (e instanceof Aviso ? e.message : messages[code]) +
    " · Ref. " +
    crypto.getRandomValues(new Uint32Array(1))[0].toString(16)
  );
}
