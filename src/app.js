import express from 'express';
import cors from 'cors';
import { errorHandler } from './middlewares/errorHandler.js';

import usuarioRoutes from './modules/usuarios/usuario.routes.js';
import estadioRoutes from './modules/estadios/estadio.routes.js';
import eventoRoutes from './modules/eventos/evento.routes.js';
import equipoRoutes from './modules/equipos/equipo.routes.js';
import ventaRoutes from './modules/ventas/venta.routes.js';
import entradaRoutes from './modules/entradas/entrada.routes.js';
import transferenciaRoutes from './modules/transferencias/transferencia.routes.js';
import validacionRoutes from './modules/validacion/validacion.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/usuarios', usuarioRoutes);
app.use('/api/estadios', estadioRoutes);
app.use('/api/eventos', eventoRoutes);
app.use('/api/equipos', equipoRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/entradas', entradaRoutes);
app.use('/api/transferencias', transferenciaRoutes);
app.use('/api/validacion', validacionRoutes);

app.use(errorHandler);

export default app;
