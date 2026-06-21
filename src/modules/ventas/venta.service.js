import * as ventaRepo from './venta.repository.js';
import * as eventoService from '../eventos/evento.service.js';
import {
  EXIGIR_VERIFICACION,
  LIMITE_ENTRADAS_TRANSACCION,
  LIMITE_ENTRADAS_USUARIO_EVENTO,
  LIMITE_ENTRADAS_USUARIO_TORNEO,
  MAX_PARTIDOS_POR_DIA,
  VENTA_CONFIRMADA_TTL_MIN,
  VENTA_PENDIENTE_TTL_MIN,
  getComisionVigente,
} from '../../config/ventas.js';

const reglasConfirmacion = {
  exigirVerificacion: EXIGIR_VERIFICACION,
  limiteEvento: LIMITE_ENTRADAS_USUARIO_EVENTO,
  limiteTorneo: LIMITE_ENTRADAS_USUARIO_TORNEO,
  maxPartidosDia: MAX_PARTIDOS_POR_DIA,
};

export async function crear(datos = {}, emailUsuario) {
  const idEvento = normalizarId(datos.id_evento, 'El evento es obligatorio');
  const items = normalizarItems(datos.items);
  const cantidadTotal = items.reduce((total, item) => total + item.cantidad, 0);
  if (cantidadTotal > LIMITE_ENTRADAS_TRANSACCION) {
    lanzarError('LIMITE_TRANSACCION', `No puedes comprar mas de ${LIMITE_ENTRADAS_TRANSACCION} entradas`, 400);
  }

  const comprador = await ventaRepo.obtenerComprador(emailUsuario);
  if (!comprador) lanzarError('USUARIO_NO_GEN', 'El comprador no es un Usuario General', 403);
  if (EXIGIR_VERIFICACION && !comprador.estado_verificacion) {
    lanzarError('USUARIO_NO_VERIFICADO', 'Debes verificar tu identidad para comprar', 403);
  }

  const sectores = await Promise.all(
    items.map((item) => eventoService.obtenerSectorHabilitado(idEvento, item.id_sector))
  );
  if (sectores.some((sector) => !sector)) {
    lanzarError('SECTOR_NO_HABILITADO', 'Todos los sectores deben estar habilitados para el evento', 400);
  }

  const resumen = await ventaRepo.obtenerResumenTopes(emailUsuario, idEvento);
  if (!resumen) lanzarError('EVENTO_INVALIDO', 'Evento no encontrado', 400);
  validarTopesFailFast(resumen, cantidadTotal);

  const itemsConPrecio = items.map((item, indice) => ({
    ...item,
    precio_unitario: Number(sectores[indice].costo_entrada),
  }));
  const subtotalCentavos = itemsConPrecio.reduce(
    (total, item) => total + Math.round(item.precio_unitario * 100) * item.cantidad,
    0
  );
  const comision = getComisionVigente();
  const comisionPuntosBase = Math.round(comision * 100);
  const totalCentavos = Math.round(subtotalCentavos * (10000 + comisionPuntosBase) / 10000);

  return ventaRepo.crearVentaConDetalle({
    emailUsuario,
    idEvento,
    items: itemsConPrecio,
    montoTotal: totalCentavos / 100,
    comisionAplicada: comision,
  });
}

export async function confirmar(id, emailUsuario) {
  await vencerVentas();
  return ventaRepo.confirmarVenta(normalizarId(id, 'Id de venta invalido'), emailUsuario, reglasConfirmacion);
}

export async function pagar(id, emailUsuario) {
  await vencerVentas();
  return ventaRepo.pagarVenta(normalizarId(id, 'Id de venta invalido'), emailUsuario);
}

export async function completar(id, emailUsuario) {
  await vencerVentas();
  return ventaRepo.completarVenta(
    normalizarId(id, 'Id de venta invalido'),
    emailUsuario,
    reglasConfirmacion
  );
}

export async function cancelar(id, emailUsuario) {
  return ventaRepo.cancelarVenta(normalizarId(id, 'Id de venta invalido'), emailUsuario);
}

export async function listarMias(emailUsuario) {
  return ventaRepo.listarVentasPorUsuario(emailUsuario);
}

export async function obtener(id, emailUsuario) {
  const venta = await ventaRepo.obtenerVentaConDetalle(normalizarId(id, 'Id de venta invalido'));
  if (!venta) lanzarError('VENTA_NO_ENCONTRADA', 'Venta no encontrada', 404);
  if (venta.email_usuario !== emailUsuario) lanzarError('VENTA_AJENA', 'La venta pertenece a otro usuario', 403);
  return venta;
}

export async function rankingCompradores() {
  return ventaRepo.rankingCompradores();
}

export function configuracion() {
  return {
    comision_vigente: getComisionVigente(),
    limite_transaccion: LIMITE_ENTRADAS_TRANSACCION,
    limite_evento: LIMITE_ENTRADAS_USUARIO_EVENTO,
    limite_torneo: LIMITE_ENTRADAS_USUARIO_TORNEO,
    max_partidos_dia: MAX_PARTIDOS_POR_DIA,
    exigir_verificacion: EXIGIR_VERIFICACION,
  };
}

export async function vencerVentas() {
  const ahora = Date.now();
  const limitePendiente = new Date(ahora - VENTA_PENDIENTE_TTL_MIN * 60000);
  const limiteConfirmada = new Date(ahora - VENTA_CONFIRMADA_TTL_MIN * 60000);
  return ventaRepo.vencerVentas(limitePendiente, limiteConfirmada);
}

function normalizarItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    lanzarError('ITEMS_INVALIDOS', 'Debes seleccionar al menos una entrada', 400);
  }
  const normalizados = items.map((item) => ({
    id_sector: normalizarId(item?.id_sector, 'Id de sector invalido'),
    cantidad: Number(item?.cantidad),
  }));
  if (normalizados.some((item) => !Number.isInteger(item.cantidad) || item.cantidad < 1)) {
    lanzarError('ITEMS_INVALIDOS', 'La cantidad de cada sector debe ser un entero positivo', 400);
  }
  const ids = normalizados.map((item) => item.id_sector);
  if (new Set(ids).size !== ids.length) {
    lanzarError('ITEM_DUPLICADO', 'No puedes repetir un sector en la misma venta', 400);
  }
  return normalizados;
}

function validarTopesFailFast(resumen, solicitadas) {
  if (resumen.entradas_evento + solicitadas > LIMITE_ENTRADAS_USUARIO_EVENTO) {
    lanzarError('LIMITE_USUARIO_EVENTO', 'Superas el limite de entradas para este evento', 409);
  }
  if (resumen.entradas_torneo + solicitadas > LIMITE_ENTRADAS_USUARIO_TORNEO) {
    lanzarError('LIMITE_USUARIO_TORNEO', 'Superas el limite total de entradas del torneo', 409);
  }
  if (resumen.otros_partidos_dia + 1 > MAX_PARTIDOS_POR_DIA) {
    lanzarError('LIMITE_PARTIDOS_DIA', 'Solo puedes comprar entradas para un partido por dia', 409);
  }
}

function normalizarId(valor, mensaje) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) lanzarError('ID_INVALIDO', mensaje, 400);
  return id;
}

function lanzarError(code, message, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  throw err;
}
