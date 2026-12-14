// Cose comuni ai monumenti costruiti a mano (un file per monumento: web/mon-*.js).
// quota in metri della scena (0 = punto più basso del terreno) di un edificio della carta tecnica
export const suolo = (t, e) => e.b - t.zMin + 0.5;
export const gronda = (t, e) => e.g - t.zMin;
// direzione (angolo matematico, antiorario da est) da un azimut (gradi da nord, in senso orario)
export const daAzimut = (az) => Math.atan2(Math.cos((az * Math.PI) / 180), Math.sin((az * Math.PI) / 180));
