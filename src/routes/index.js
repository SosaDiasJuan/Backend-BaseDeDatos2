import { Router } from 'express';
import entradaRoutes from './entrada.routes.js';

const router = Router();
router.use('/entradas', entradaRoutes);
export default router;