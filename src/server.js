import app from './app.js'
import dotenv from 'dotenv';
import * as ventaService from './modules/ventas/venta.service.js';
import { VENCIMIENTO_INTERVALO_MS } from './config/ventas.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
});

if (VENCIMIENTO_INTERVALO_MS > 0) {
  const intervalo = setInterval(() => {
    ventaService.vencerVentas().catch((err) => {
      console.error('No se pudieron vencer las ventas caducadas', err);
    });
  }, VENCIMIENTO_INTERVALO_MS);
  intervalo.unref();
}
