export function mensajeDeError(error) {
    if (!error?.response) {
        return "No pudimos conectar con el servidor. Intenta más tarde.";
    }

    const estado = error.response.status;
    const detail = error.response.data?.detail;

    if (estado === 404) {
        return detail || "Ese turno no existe.";
    }

    if (estado === 409) {
        return detail || "Ese turno ya está ocupado.";
    }

    if (estado === 422) {
        return "Ocurrió un error inesperado. Intenta de nuevo.";
    }

    return "Ocurrió un error inesperado. Intenta de nuevo.";
}
