export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CheckoutInput {
  nombre: string;
  telefono: string;
  direccion: string;
  tipoEntrega: string;
}

export function isEmail(value: string): boolean {
  return EMAIL_REGEX.test(String(value ?? "").trim());
}

export function isPhonePE(value: string): boolean {
  return /^9\d{8}$/.test(String(value ?? "").trim());
}

export function required(value: string): boolean {
  return String(value ?? "").trim().length > 0;
}

export function maxLength(value: string, max: number): boolean {
  return String(value ?? "").trim().length <= max;
}

/**
 * Valida los datos mínimos del checkout del catálogo.
 * Devuelve un objeto { campo: mensaje } vacío cuando todo es correcto.
 */
export function validateCheckout({
  nombre,
  telefono,
  direccion,
  tipoEntrega,
}: CheckoutInput): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!required(nombre)) {
    errores.nombre = "Ingresa tu nombre completo.";
  } else if (!maxLength(nombre, 100)) {
    errores.nombre = "El nombre no debe superar los 100 caracteres.";
  }

  if (!required(telefono)) {
    errores.telefono = "Ingresa tu teléfono.";
  } else if (!isPhonePE(telefono)) {
    errores.telefono = "Ingresa un celular válido de 9 dígitos (empieza con 9).";
  }

  if (!required(tipoEntrega)) {
    errores.tipoEntrega = "Elige cómo quieres recibir tu pedido.";
  }

  if (tipoEntrega === "DELIVERY" && !required(direccion)) {
    errores.direccion = "Ingresa la dirección de entrega.";
  }

  if (!maxLength(direccion, 200)) {
    errores.direccion = "La dirección no debe superar los 200 caracteres.";
  }

  return errores;
}
