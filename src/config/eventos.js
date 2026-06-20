import dotenv from 'dotenv';

dotenv.config();

// Ventana operativa que reserva el estadio para contemplar el partido,
// alargue, penales y salida del publico. No representa la duracion deportiva.
const duracionConfigurada = Number(process.env.DURACION_RESERVA_EVENTO_MINUTOS);

export const DURACION_RESERVA_EVENTO_MINUTOS =
  Number.isInteger(duracionConfigurada) && duracionConfigurada > 0
    ? duracionConfigurada
    : 240;
