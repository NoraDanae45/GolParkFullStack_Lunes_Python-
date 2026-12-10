# Fase 5 · Cancelar un turno y GolPark en el celular

**Módulo 2** · **Entrega sugerida:** domingo 13 de diciembre de 2026 · 11:59 p. m. · **Se califica con:** `npm test -- F5`

---

## Antes de empezar

Sigues en tu mismo fork y en tu mismo Pull Request: **no abras otro**.

1. En GitHub, abre tu fork y haz **Sync fork → Update branch**.
2. En tu computador: `git pull`.
3. Desde la raíz del repo: `npm install` (por si cambiaron las herramientas de las pruebas).

Desde esta fase, `npm test` califica solo el **Módulo 2** (Fases 5 a 8). Tu nota del Módulo 1 ya quedó guardada en la etiqueta **Nota X.X** de tu PR. La nueva sale en la etiqueta **Nota M2 X.X**.

---

## 📧 Correo del cliente

> **De:** Diego Rojas · diego@golpark.co
> **Asunto:** Ya funciona, pero ahora necesito dos cosas
>
> Un equipo reservó el turno de las 8:00 p. m. y después no pudo venir. No hay forma de liberarlo: tuve que dejarlo vacío.
>
> Quiero que desde "Mis reservas" se pueda cancelar una reserva y que el turno quede libre para otro equipo. Y casi todos me escriben desde el celular: que se vea bien ahí.
>
> Diego

---

## Qué construyes

Un endpoint que **cambia** datos (cancelar), el botón que lo usa desde React y una página que se adapta al celular. Es lo mismo que hicimos en clase con PulsoFit, aplicado a GolPark.

---

## Parte 1 · Backend (carpeta `backend/`)

### El contrato del endpoint

| Método | Ruta | Respuesta | Errores |
|---|---|---|---|
| DELETE | `/reservas/{reserva_id}` | **204** sin cuerpo | 404 · `detail: "Esa reserva no existe."` · 422 si el id no es un número |

- Al cancelar, la reserva sale de la lista `reservas` y su turno vuelve a `disponible: true`.
- Después de cancelar, otro equipo puede reservar ese mismo turno.
- `reserva_id` es `int`.

### Un `id` que nunca se repite

Hoy el `id` de una reserva nueva sale de `len(reservas) + 1`. Con cancelaciones, ese número se repite. Cámbialo por un contador que nunca se devuelve, por ejemplo `itertools.count(1)` y `next(...)`.

### CORS

Tu `main.py` permite solo `GET` y `POST`. Si no agregas `DELETE` en `allow_methods`, el navegador bloquea la cancelación y la página dice "No pudimos conectar con el servidor". Sigue permitiendo **solo** el origen `http://localhost:5173`.

---

## Parte 2 · Frontend (carpeta `frontend/`)

### Servicio · `src/services/reservasService.js`

| Función | Petición |
|---|---|
| `cancelarReserva(id)` | DELETE `…/reservas/{id}` con el `cliente` de `api/cliente.js` |

### Lista · `src/components/ListaReservas.jsx`

- Recibe una prop nueva, `onCancelar`.
- Cada reserva tiene un botón con el texto **Cancelar**. Al tocarlo, llama `onCancelar(reserva.id)`.

### Página · `src/pages/MisReservas.jsx`

- Le pasa a `ListaReservas` una función que cancela.
- **Primero el servidor, después la pantalla:** llama a `cancelarReserva(id)` y, **solo si el servidor respondió bien**, quita esa reserva de la lista (sin volver a pedir todas).
- Si la API responde con error, la reserva **se queda** en pantalla y aparece el mensaje de `mensajeDeError`.

### Errores · `src/utils/errores.js`

| Situación | Mensaje |
|---|---|
| 404 con `detail` | El `detail` que manda la API (por ejemplo **Esa reserva no existe.**) |
| 404 sin `detail` | **Ese turno no existe.** (como antes) |

Los demás casos siguen igual que en la Fase 4.

### GolPark en el celular (Tailwind)

| Componente | Qué pide el contrato |
|---|---|
| `Encabezado.jsx` | En el celular, el título arriba y el menú abajo: `flex-col`. En pantallas grandes, en fila: `sm:flex-row` (o `md:` / `lg:`). Las dos clases en el mismo elemento |
| `ListaTurnos.jsx` | Las tarjetas en una cuadrícula (`grid`) cuyas columnas cambian con un prefijo de pantalla (por ejemplo `sm:grid-cols-2 lg:grid-cols-3`) |
| `TarjetaTurno.jsx` | Sin ancho fijo (`w-56`, `w-64`, `w-[300px]`…): la columna decide el ancho |

Pruébalo en Chrome con **F12 → ícono del celular** (vista de dispositivo), a 390 px de ancho.

---

## Cómo saber que quedó bien

1. Con el backend y el frontend corriendo, reserva un turno, entra a "Mis reservas" y cancélalo.
2. En **F12 → Network** debe aparecer `DELETE … 204`.
3. Vuelve a "Turnos": ese turno dice **Reservar** otra vez.
4. `npm test -- F5` corre las dos partes: `F5-API` (pytest) y `F5-WEB` (Vitest).

Haz al menos un commit con un mensaje que diga qué hiciste y `git push`: la nota se actualiza sola en tu mismo PR.
