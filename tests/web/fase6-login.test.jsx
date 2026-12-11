// Fase 6 · Los capitanes ingresan
import { beforeEach, expect, test } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AxiosError } from "axios";
import { cargar, codigoSinComentarios, componente, funcion, servidorFalso } from "./ayudas.js";

const LLAVE = "golpark_token";
const RUTA_SESION = "frontend/src/context/SesionContext.jsx";
const errorConEstado = (status, data = {}) => new AxiosError("error", "ERR_BAD_REQUEST", {}, {}, { status, data });

beforeEach(() => localStorage.clear());

async function sesion() {
  const modulo = await cargar(RUTA_SESION);
  if (typeof modulo.SesionProvider !== "function") throw new Error(`${RUTA_SESION} debería exportar SesionProvider`);
  if (typeof modulo.useSesion !== "function") throw new Error(`${RUTA_SESION} debería exportar el hook useSesion`);
  return modulo;
}

async function abrir(ruta) {
  const { SesionProvider } = await sesion();
  const App = await componente("frontend/src/App.jsx");
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <SesionProvider>
        <App />
      </SesionProvider>
    </MemoryRouter>,
  );
}

async function ingresarEnElFormulario(correo, contrasena) {
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: correo } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: contrasena } });
  fireEvent.click(screen.getByRole("button", { name: /ingresar/i }));
}

test("iniciarSesion envía un formulario a /auth/token y retorna el access_token", async () => {
  const servidor = servidorFalso();
  const iniciarSesion = await funcion("frontend/src/services/authService.js", "iniciarSesion");
  const token = await iniciarSesion("laura@golpark.co", "Cancha2026");
  const login = servidor.peticiones.find((p) => p.url.endsWith("/auth/token"));
  expect(login && login.metodo, "iniciarSesion debería enviar POST a http://localhost:8000/auth/token").toBe("POST");
  expect(login.formulario, "El login va como formulario: envía new URLSearchParams({ username, password }), no un objeto JSON").toBe(true);
  expect(login.cuerpo, "El formulario debería llevar username (el correo) y password").toEqual({ username: "laura@golpark.co", password: "Cancha2026" });
  expect(token, "iniciarSesion debería retornar el access_token de la respuesta").toBe("token-de-laura");
  expect(codigoSinComentarios("frontend/src/services/authService.js"), "authService.js no debería importar axios: usa el cliente").not.toMatch(/from\s+["']axios["']/);
});

test("obtenerPerfil envía el token en el encabezado Authorization y retorna el perfil", async () => {
  const servidor = servidorFalso();
  const obtenerPerfil = await funcion("frontend/src/services/authService.js", "obtenerPerfil");
  const perfil = await obtenerPerfil("token-de-laura");
  const yo = servidor.peticiones.find((p) => p.url.endsWith("/auth/yo"));
  expect(yo && yo.metodo, "obtenerPerfil debería enviar GET a http://localhost:8000/auth/yo").toBe("GET");
  expect(yo.autorizacion, 'obtenerPerfil(token) debería enviar el encabezado Authorization: "Bearer " + token').toBe("Bearer token-de-laura");
  expect(perfil, "obtenerPerfil debería retornar el perfil (id, nombre y correo)").toEqual({ id: 1, nombre: "Laura Pérez", correo: "laura@golpark.co" });
});

test("useSesion: iniciarSesion guarda el token en localStorage y deja el usuario en la sesión", async () => {
  servidorFalso();
  const { SesionProvider, useSesion } = await sesion();
  let valor;
  function Espia() {
    valor = useSesion();
    return <p>{valor?.usuario ? `Usuario: ${valor.usuario.nombre}` : "Sin sesión"}</p>;
  }
  render(<SesionProvider><Espia /></SesionProvider>);
  expect(screen.queryByText("Sin sesión"), "Al empezar sin token guardado, usuario debería ser null").not.toBeNull();
  expect(typeof valor?.iniciarSesion, "useSesion() debería entregar la función iniciarSesion").toBe("function");
  await act(() => valor.iniciarSesion("laura@golpark.co", "Cancha2026"));
  await waitFor(() => expect(screen.queryByText("Usuario: Laura Pérez"), "Después de iniciarSesion, usuario debería ser el perfil de Laura").not.toBeNull());
  expect(localStorage.getItem(LLAVE), `El token debería guardarse en localStorage con la llave ${LLAVE}`).toBe("token-de-laura");
  expect(codigoSinComentarios("frontend/src/main.jsx"), "main.jsx debería envolver la app con <SesionProvider>").toMatch(/<SesionProvider>/);
});

test("useSesion: cerrarSesion borra el token y deja el usuario en null", async () => {
  servidorFalso();
  localStorage.setItem(LLAVE, "token-de-laura");
  const { SesionProvider, useSesion } = await sesion();
  let valor;
  function Espia() {
    valor = useSesion();
    return <p>{valor?.usuario ? `Usuario: ${valor.usuario.nombre}` : "Sin sesión"}</p>;
  }
  render(<SesionProvider><Espia /></SesionProvider>);
  await waitFor(() => expect(screen.queryByText("Usuario: Laura Pérez"), "Con un token guardado, la sesión debería cargar el perfil con /auth/yo").not.toBeNull());
  expect(typeof valor.cerrarSesion, "useSesion() debería entregar la función cerrarSesion").toBe("function");
  act(() => valor.cerrarSesion());
  await waitFor(() => expect(screen.queryByText("Sin sesión"), "Después de cerrarSesion, usuario debería ser null").not.toBeNull());
  expect(localStorage.getItem(LLAVE), `cerrarSesion debería borrar la llave ${LLAVE} de localStorage`).toBeNull();
});

test("el login correcto lleva a /turnos y el encabezado saluda", async () => {
  servidorFalso();
  await abrir("/login");
  await ingresarEnElFormulario("laura@golpark.co", "Cancha2026");
  await waitFor(() => expect(screen.queryByText("Turnos de hoy") || screen.queryAllByText(/Cancha 1/)[0], "Después de ingresar, la app debería ir a /turnos").toBeTruthy());
  await waitFor(() => expect(screen.queryByText("Hola, Laura"), 'Después de ingresar, el encabezado debería decir "Hola, Laura"').not.toBeNull());
  expect(localStorage.getItem(LLAVE), `Después de ingresar, el token debería estar en localStorage (${LLAVE})`).toBe("token-de-laura");
});

test("el login con datos incorrectos muestra el mensaje y no guarda nada", async () => {
  servidorFalso();
  await abrir("/login");
  await ingresarEnElFormulario("laura@golpark.co", "otra-clave");
  await waitFor(() => expect(screen.queryByText("Correo o contraseña incorrectos."), 'Con datos incorrectos debería verse "Correo o contraseña incorrectos."').not.toBeNull());
  expect(localStorage.getItem(LLAVE), "Con datos incorrectos no debería guardarse ningún token").toBeNull();
  expect(screen.queryByText("Hola, Laura"), "Con datos incorrectos nadie debería quedar con sesión").toBeNull();
});

test("mensajeDeError traduce el 401 con el detail del servidor", async () => {
  const mensajeDeError = await funcion("frontend/src/utils/errores.js", "mensajeDeError");
  expect(mensajeDeError(errorConEstado(401, { detail: "Correo o contraseña incorrectos." })), "Con 401 y detail, debería retornar el detail de la API").toBe("Correo o contraseña incorrectos.");
  expect(mensajeDeError(errorConEstado(401)), 'Con 401 sin detail, debería retornar "Correo o contraseña incorrectos."').toBe("Correo o contraseña incorrectos.");
});

test("sin sesión, el encabezado muestra Ingresar y no muestra Salir", async () => {
  servidorFalso();
  await abrir("/");
  expect(screen.queryByRole("link", { name: "Ingresar" }), 'Sin sesión, el encabezado debería tener el enlace "Ingresar"').not.toBeNull();
  expect(screen.queryByRole("button", { name: "Salir" }), 'Sin sesión no debería verse el botón "Salir"').toBeNull();
});

test("con un token guardado la sesión sigue al recargar, y Salir la cierra", async () => {
  servidorFalso();
  localStorage.setItem(LLAVE, "token-de-laura");
  await abrir("/");
  await waitFor(() => expect(screen.queryByText("Hola, Laura"), 'Con golpark_token guardado, al cargar la app el encabezado debería decir "Hola, Laura"').not.toBeNull());
  expect(screen.queryByRole("link", { name: "Ingresar" }), 'Con sesión no debería verse el enlace "Ingresar"').toBeNull();
  const salir = screen.queryByRole("button", { name: "Salir" });
  expect(salir, 'Con sesión debería verse un botón "Salir"').not.toBeNull();
  fireEvent.click(salir);
  await waitFor(() => expect(screen.queryByRole("link", { name: "Ingresar" }), 'Después de Salir debería volver el enlace "Ingresar"').not.toBeNull());
  expect(localStorage.getItem(LLAVE), "Salir debería borrar golpark_token de localStorage").toBeNull();
});
