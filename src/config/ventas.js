import dotenv from 'dotenv';

dotenv.config();

function numeroConfig(nombre, valorDefault) {
  const valor = process.env[nombre];
  const numero = valor == null || valor === '' ? valorDefault : Number(valor);
  if (!Number.isFinite(numero) || numero < 0) {
    throw new Error(`Configuracion invalida: ${nombre}`);
  }
  return numero;
}

function booleanoConfig(nombre, valorDefault) {
  const valor = process.env[nombre];
  if (valor == null || valor === '') return valorDefault;
  return String(valor).toLowerCase() === 'true';
}

export const LIMITE_ENTRADAS_TRANSACCION = numeroConfig('LIMITE_ENTRADAS_TRANSACCION', 5);
export const TASA_COMISION_VIGENTE = numeroConfig('TASA_COMISION_VIGENTE', 5);
export const EXIGIR_VERIFICACION = booleanoConfig('EXIGIR_VERIFICACION', true);
export const LIMITE_ENTRADAS_USUARIO_EVENTO = numeroConfig('LIMITE_ENTRADAS_USUARIO_EVENTO', 4);
export const LIMITE_ENTRADAS_USUARIO_TORNEO = numeroConfig('LIMITE_ENTRADAS_USUARIO_TORNEO', 40);
export const MAX_PARTIDOS_POR_DIA = numeroConfig('MAX_PARTIDOS_POR_DIA', 1);
export const VENTA_PENDIENTE_TTL_MIN = numeroConfig('VENTA_PENDIENTE_TTL_MIN', 15);
export const VENTA_CONFIRMADA_TTL_MIN = numeroConfig('VENTA_CONFIRMADA_TTL_MIN', 30);
export const VENCIMIENTO_INTERVALO_MS = numeroConfig('VENCIMIENTO_INTERVALO_MS', 60000);

export function getComisionVigente() {
  return TASA_COMISION_VIGENTE;
}
