import { formatearPrecio } from "../utils/formato";

function TarjetaTurno({ turno, onReservar }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-lg font-bold">{turno.cancha}</h3>
      <p>Precio: {formatearPrecio(turno.precio)}</p>
      <p>Hora: {turno.hora}</p>
      {turno.disponible ? (
        <button
          type="button"
          onClick={() => onReservar(turno.id)}
          className="mt-3 block w-full rounded-md bg-orange-600 py-2 font-bold text-white hover:bg-orange-700"
        >
          Reservar
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="mt-3 block w-full rounded-md bg-slate-300 py-2 font-bold text-slate-600"
        >
          Ocupado
        </button>
      )}
    </article>
  );
}

export default TarjetaTurno;