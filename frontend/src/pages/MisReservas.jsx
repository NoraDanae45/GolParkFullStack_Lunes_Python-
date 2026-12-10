import { useEffect, useState } from "react";
import ListaReservas from "../components/ListaReservas.jsx";
import { cancelarReserva,listarReservas } from "../services/reservasService.js";
import { mensajeDeError } from "../utils/errores.js";

function MisReservas() {
    const [reservas, setReservas] = useState(null);
    const [errorCarga, setErrorCarga] = useState("");
    const [errorCancelar, setErrorCancelar] = useState("");

    useEffect(() => {
        async function cargarReservas() {
            try {
                const datos = await listarReservas();
                setReservas(datos);
            } catch (falla) {
                setErrorCarga(mensajeDeError(falla));
            }
        }

        cargarReservas();
    }, []);

    async function cancelar(id) {
        setErrorCancelar("");

        try {
            await cancelarReserva(id);
            setReservas((actuales) =>
                actuales.filter((reserva) => reserva.id !== id)
            );
        } catch (falla) {
            setErrorCancelar(mensajeDeError(falla));
        }
    }

    if (errorCarga) {
        return (
            <p className="font-bold text-red-600">
                {errorCarga}
            </p>
        );
    }

    if (reservas === null) {
        return <p>Cargando reservas...</p>;
    }

    return (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-xl font-bold">
                Mis Reservas ({reservas.length})
            </h2>

            {errorCancelar && (
                <p className="mb-3 font-bold text-red-600">
                    {errorCancelar}
                </p>
            )}

            {reservas.length === 0 ? (
                <p className="text-slate-600">
                    No tienes reservas activas.
                </p>
            ) : (
                <ListaReservas
                    reservas={reservas}
                    onCancelar={cancelar}
                />
            )}
        </section>
    );
}

export default MisReservas;