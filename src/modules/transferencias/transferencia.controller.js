import * as transferenciaService from './transferencia.service.js';

export async function listarPorUsuario(req, res, next) {
  try {
    const { email } = req.params;
    res.json(await transferenciaService.listarDeUsuario(email));
  } catch (err) { next(err); }
}

export async function solicitar(req, res, next) {
  try {
    const { id_entrada, email_receptor } = req.body;
    if (!id_entrada || !email_receptor) {
      return res.status(400).json({ error: 'Se requiere id_entrada y email_receptor' });
    }
    const emailEmisor = req.usuario.email;
    const resultado = await transferenciaService.solicitarTransferencia(id_entrada, emailEmisor, email_receptor);
    res.status(201).json(resultado);
  } catch (err) { next(err); }
}

export async function aceptar(req, res, next) {
  try {
    const { id } = req.params;
    const emailReceptor = req.usuario.email;
    const resultado = await transferenciaService.responderTransferencia(Number(id), emailReceptor, 'aceptar');
    res.json(resultado);
  } catch (err) { next(err); }
}

export async function rechazar(req, res, next) {
  try {
    const { id } = req.params;
    const emailReceptor = req.usuario.email;
    const resultado = await transferenciaService.responderTransferencia(Number(id), emailReceptor, 'rechazar');
    res.json(resultado);
  } catch (err) { next(err); }
}
