import path from 'node:path';
import express from 'express';
import app from '../../src/app.js';
import * as ventaService from '../../src/modules/ventas/venta.service.js';
import { VENCIMIENTO_INTERVALO_MS } from '../../src/config/ventas.js';

let server;
let intervalo;

export function startServer({ port, frontendPath }) {
  if (server) return Promise.resolve(server);

  app.use(express.static(frontendPath));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(frontendPath, 'index.html'));
  });

  return new Promise((resolve, reject) => {
    server = app.listen(port, '127.0.0.1', () => {
      if (VENCIMIENTO_INTERVALO_MS > 0) {
        intervalo = setInterval(() => {
          ventaService.vencerVentas().catch((error) => {
            console.error('No se pudieron vencer las ventas caducadas', error);
          });
        }, VENCIMIENTO_INTERVALO_MS);
        intervalo.unref();
      }
      resolve(server);
    });
    server.once('error', reject);
  });
}

export function stopServer() {
  if (intervalo) clearInterval(intervalo);
  intervalo = undefined;
  if (!server) return Promise.resolve();
  return new Promise((resolve) => server.close(resolve));
}
