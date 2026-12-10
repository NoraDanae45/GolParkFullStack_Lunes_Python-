import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import ListaTurnos from "../components/ListaTurnos.jsx";
import { listarTurnos } from "../services/turnosService.js";
import { mensajeDeError } from "../utils/errores.js";

function Turnos() {
    const [turnos, setTurnos] = useState(null);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        async function cargarTurnos() {
            try {
                const datos = await listarTurnos();
                setTurnos(datos);
            } catch (falla) {
                setError(mensajeDeError(falla));
            }
        }
        cargarTurnos();
    }, []);

    if (error) {
        return <p className="font-bold text-red-600">{error}</p>;
    }

    if (turnos === null) {
        return <p className="mb-4 text-xl font-bold">Cargando turnos...</p>;
    }
    return (
        <div>
            <h2 className="mb-4 text-xl font-bold">Turnos de hoy</h2>
            <ListaTurnos
                turnos={turnos}
                onReservar={(id) => navigate(`/turnos/${id}`)}
            />
        </div>
    );
}

export default Turnos;