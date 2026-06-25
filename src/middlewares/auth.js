import jwt from 'jsonwebtoken';

export function autenticar(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 'TOKEN_REQUERIDO',
      error: 'Token de autenticacion requerido',
    });
  }

  try {
    const token = authorization.slice('Bearer '.length);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.email || !payload.rol) throw new Error('Payload incompleto');
    req.usuario = payload;
    next();
  } catch {
    return res.status(401).json({
      code: 'TOKEN_INVALIDO',
      error: 'Token de autenticacion invalido',
    });
  }
}

export function autenticarOpcional(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization) return next();

  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 'TOKEN_INVALIDO',
      error: 'Token de autenticacion invalido',
    });
  }

  try {
    const token = authorization.slice('Bearer '.length);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.email || !payload.rol) throw new Error('Payload incompleto');
    req.usuario = payload;
    next();
  } catch {
    return res.status(401).json({
      code: 'TOKEN_INVALIDO',
      error: 'Token de autenticacion invalido',
    });
  }
}

export function requiereRol(rol) {
  return (req, res, next) => {
    if (req.usuario?.rol !== rol) {
      return res.status(403).json({
        code: 'SIN_PERMISO',
        error: 'No tiene permisos para realizar esta operacion',
      });
    }
    next();
  };
}

export function requiereUnoDeLosRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario?.rol)) {
      return res.status(403).json({
        code: 'SIN_PERMISO',
        error: 'No tiene permisos para realizar esta operacion',
      });
    }
    next();
  };
}
