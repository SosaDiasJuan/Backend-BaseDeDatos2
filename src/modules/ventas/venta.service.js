// Logica de negocio de ventas:
//   - Maximo 5 entradas por transaccion.
//   - Calculo de monto con comision (default 5%, tasa variable en el tiempo).
//   - Validar capacidad por sector contra evento_sector.
import * as ventaRepo from './venta.repository.js';

const COMISION_DEFAULT = 5.0;

export async function listarDeUsuario(email) {
  return ventaRepo.listarVentasPorUsuario(email);
}

export function calcularTotal(subtotal, comision = COMISION_DEFAULT) {
  return Number((subtotal * (1 + comision / 100)).toFixed(2));
}

// TODO: crearVenta(email, itemsEntradas) -> valida limite, calcula total,
// inserta venta + entradas en transaccion.
