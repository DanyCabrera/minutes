/** Longitud mínima exigida por ERS para contraseñas nuevas. */
export const PASSWORD_MIN_LENGTH = 12;

/** Caracteres permitidos en correo (filtrado en tiempo real). */
const EMAIL_INPUT_FILTER = /[^a-zA-Z0-9._%+-@]/g;

/** Caracteres permitidos en contraseña (filtrado en tiempo real). */
const PASSWORD_INPUT_FILTER = /[^A-Za-z0-9!@#$%^&*()_+\-=[\]{}|;:,.<>?]/g;

/** Formato estricto de correo. */
const EMAIL_FORMAT = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/** Contraseña nueva: ≥12, mayúscula, minúscula, número y símbolo permitido. */
const PASSWORD_STRENGTH =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[A-Za-z0-9!@#$%^&*()_+\-=[\]{}|;:,.<>?]{12,}$/;

export function sanitizeEmailInput(value: string): string {
  return value.replace(EMAIL_INPUT_FILTER, "");
}

export function sanitizePasswordInput(value: string): string {
  return value.replace(PASSWORD_INPUT_FILTER, "");
}

export function isValidEmail(value: string): boolean {
  return EMAIL_FORMAT.test(value.trim());
}

export function isValidNewPassword(value: string): boolean {
  return PASSWORD_STRENGTH.test(value);
}

export function isValidLoginPassword(value: string): boolean {
  return value.length > 0 && sanitizePasswordInput(value) === value;
}
