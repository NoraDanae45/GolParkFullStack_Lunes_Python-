// Fase 5 · Cancelar un turno y GolPark en el celular
import { expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AxiosError } from "axios";
import { codigoSinComentarios, componente, funcion, servidorFalso } from "./ayudas.js";

const RESERVAS = [
  { id: 1, turno_id: 1, equipo: "Los Cracks", celular: "3001234567", cancha: "Cancha 1", hora: "6:00 p. m." },
  { id: 2, turno_id: 4, equipo: "La Máquina", celular: "3109876543", cancha: "Cancha 2", hora: "6:00 p. m." },
];

const TURNOS = [
  { id: 1, cancha: "Cancha 1", hora: "6:00 p. m.", precio: 120000, disponible: true },
  { id: 2, cancha: "Cancha 1", hora: "7:00 p. m.", precio: 150000, disponible: false },
];

const errorConEstado = (status, data = {}) => new AxiosError("error", "ERR_BAD_REQUEST", {}, {}, { status, data });
const clases = (elemento) => String(elemento.getAttribute("class") || "").split(/\s+/);
const todos = (contenedor) => [contenedor.firstElementChild, ...contenedor.querySelectorAll("*")].filter(Boolean);

async function abrirMisReservas() {
  const App = await componente("frontend/src/App.jsx");
  render(<MemoryRouter initialEntries={["/mis-reservas"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.queryByText(/Los Cracks/), "Mis reservas debería mostrar las reservas que trae la API").not.toBeNull());
}

test("cancelarReserva envía DELETE /reservas/{id} con el cliente", async () => {
  const servidor = servidorFalso({ reservas: RESERVAS });
  const cancelarReserva = await funcion("frontend/src/services/reservasService.js", "cancelarReserva");
  await cancelarReserva(1);
  const borrado = servidor.peticiones.find((p) => p.metodo === "DELETE");
  expect(borrado && borrado.url, "cancelarReserva(1) debería enviar DELETE a http://localhost:8000/reservas/1").toBe("http://localhost:8000/reservas/1");
  expect(codigoSinComentarios("frontend/src/services/reservasService.js"), "reservasService.js no debería importar axios: usa el cliente").not.toMatch(/from\s+["']axios["']/);
});

test("ListaReservas pinta un botón Cancelar por reserva", async () => {
  const ListaReservas = await componente("frontend/src/components/ListaReservas.jsx");
  render(<ListaReservas reservas={RESERVAS} onCancelar={() => {}} />);
  expect(screen.queryAllByRole("button", { name: "Cancelar" }).length, 'Con 2 reservas debería haber 2 botones "Cancelar"').toBe(2);
});

test("al tocar Cancelar, ListaReservas avisa con el id de esa reserva", async () => {
  const ListaReservas = await componente("frontend/src/components/ListaReservas.jsx");
  const onCancelar = vi.fn();
  render(<ListaReservas reservas={RESERVAS} onCancelar={onCancelar} />);
  const botones = screen.queryAllByRole("button", { name: "Cancelar" });
  expect(botones.length, 'Debería haber un botón "Cancelar" por reserva').toBe(2);
  fireEvent.click(botones[1]);
  expect(onCancelar, "Al tocar Cancelar en la segunda reserva, debería llamar onCancelar(2)").toHaveBeenCalledWith(2);
});

test("Mis reservas quita la reserva cuando el servidor confirma", async () => {
  const servidor = servidorFalso({ reservas: RESERVAS });
  await abrirMisReservas();
  fireEvent.click(screen.getAllByRole("button", { name: "Cancelar" })[0]);
  await waitFor(() => expect(screen.queryByText(/Los Cracks/), "Después de cancelar, la reserva de Los Cracks debería desaparecer").toBeNull());
  expect(screen.queryByText(/La Máquina/), "Las demás reservas deberían seguir en pantalla").not.toBeNull();
  expect(servidor.peticiones.some((p) => p.metodo === "DELETE" && p.url.endsWith("/reservas/1")), "Al cancelar, debería llamar a la API con DELETE /reservas/1").toBe(true);
});

test("si la reserva ya no existe en el servidor, se queda y aparece el mensaje", async () => {
  const servidor = servidorFalso({ reservas: RESERVAS });
  await abrirMisReservas();
  servidor.reservas.shift();
  fireEvent.click(screen.getAllByRole("button", { name: "Cancelar" })[0]);
  await waitFor(() => expect(screen.queryByText("Esa reserva no existe."), 'Si la API responde 404, debería verse "Esa reserva no existe."').not.toBeNull());
  expect(screen.queryByText(/Los Cracks/), "Si el servidor no confirmó, la reserva no debería desaparecer de la pantalla").not.toBeNull();
});

test("si el servidor no responde al cancelar, la reserva se queda y aparece el mensaje", async () => {
  const servidor = servidorFalso({ reservas: RESERVAS });
  await abrirMisReservas();
  servidor.apagado = true;
  fireEvent.click(screen.getAllByRole("button", { name: "Cancelar" })[0]);
  await waitFor(() => expect(screen.queryByText("No pudimos conectar con el servidor. Intenta más tarde."), "Si el servidor no responde, debería verse el mensaje de conexión").not.toBeNull());
  expect(screen.queryByText(/Los Cracks/), "Si el servidor no respondió, la reserva no debería desaparecer de la pantalla").not.toBeNull();
});

test("mensajeDeError usa el detail del servidor en el 404", async () => {
  const mensajeDeError = await funcion("frontend/src/utils/errores.js", "mensajeDeError");
  expect(mensajeDeError(errorConEstado(404, { detail: "Esa reserva no existe." })), "Con 404 y detail, debería retornar el detail que manda la API").toBe("Esa reserva no existe.");
  expect(mensajeDeError(errorConEstado(404)), 'Con 404 sin detail, debería seguir retornando "Ese turno no existe."').toBe("Ese turno no existe.");
});

test("el encabezado va en columna en el celular y en fila en pantallas grandes", async () => {
  const Encabezado = await componente("frontend/src/components/Encabezado.jsx");
  const { container } = render(<MemoryRouter><Encabezado /></MemoryRouter>);
  const adaptable = todos(container).some((el) => {
    const c = clases(el);
    return c.includes("flex-col") && c.some((x) => /^(sm|md|lg):flex-row$/.test(x));
  });
  expect(adaptable, "El encabezado debería tener flex-col (celular) y sm:flex-row (o md:/lg:) en el mismo elemento").toBe(true);
});

test("los turnos van en una cuadrícula que cambia de columnas y las tarjetas no tienen ancho fijo", async () => {
  const ListaTurnos = await componente("frontend/src/components/ListaTurnos.jsx");
  const { container } = render(<MemoryRouter><ListaTurnos turnos={TURNOS} onReservar={() => {}} /></MemoryRouter>);
  const elementos = todos(container);
  const cuadricula = elementos.some((el) => {
    const c = clases(el);
    return c.includes("grid") && c.some((x) => /^(sm|md|lg|xl):grid-cols-\d+$/.test(x));
  });
  expect(cuadricula, "ListaTurnos debería usar grid y cambiar las columnas con un prefijo de pantalla (por ejemplo sm:grid-cols-2)").toBe(true);
  const fijos = elementos.flatMap(clases).filter((x) => /^w-(\d|\[)/.test(x));
  expect(fijos, "Las tarjetas no deberían tener ancho fijo: la columna de la cuadrícula decide el ancho").toEqual([]);
});
