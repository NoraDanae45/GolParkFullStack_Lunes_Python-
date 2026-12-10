function ListaReservas({ reservas, onCancelar }) {
    return (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reservas.map((reserva) => (
                <article
                    key={reserva.id}
                    className="rounded-lg border border-slate-200 p-4"
                >
                    <h3 className="font-bold">{reserva.equipo}</h3>
                    <p className="text-sm text-slate-600">
                        {reserva.cancha} - {reserva.hora}
                    </p>
                    <button
                        type="button"
                        onClick={() => onCancelar(reserva.id)}
                        className="mt-3 rounded bg-red-600 px-3 py-1 text-white"
                    >
                        Cancelar
                    </button>
                </article>
            ))}
        </section>
    );
}

export default ListaReservas;
