// Manejo centralizado de errores. Cualquier next(err) cae aca.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    code: err.code || 'ERROR',
    error: err.message || 'Error interno del servidor',
  });
}
