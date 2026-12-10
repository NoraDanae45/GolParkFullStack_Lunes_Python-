# Fase 6 · Los capitanes ingresan

**Módulo 2** · **Entrega sugerida:** domingo 10 de enero de 2027 · 11:59 p. m. · **Se califica con:** `npm test -- F6`

---

## Antes de empezar

Sigues en tu mismo fork y en tu mismo Pull Request: **no abras otro**.

1. En GitHub, abre tu fork y haz **Sync fork → Update branch**.
2. En tu computador: `git pull`.
3. Desde la raíz del repo: `npm install` y `pip install -r requirements-pruebas.txt` (esta fase agrega herramientas nuevas a las pruebas).

El checkpoint cubre las vacaciones: si quieres avanzar en el receso, puedes; si descansas, no te atrasas.

---

## 📧 Correo del cliente

> **De:** Diego Rojas · diego@golpark.co
> **Asunto:** Que cada capitán entre con su cuenta
>
> Alguien entró a "Mis reservas" y vio el celular de todos los capitanes. Eso no me puede volver a pasar.
>
> El primer paso: que cada capitán entre con su correo y su contraseña, y que la página sepa quién está adentro.
>
> Por ahora son Laura (laura@golpark.co, contraseña Cancha2026) y Andrés (andres@golpark.co, contraseña Gol2026).
>
> Diego

---

## Qué construyes

El inicio de sesión con JWT. El backend comprueba la contraseña y entrega un **token** firmado; el frontend lo guarda, pregunta quién es el usuario y lo muestra en el encabezado. Es lo mismo que hicimos en clase con PulsoFit, aplicado a GolPark.

En esta fase las reservas **todavía no** piden sesión: eso llega en la Fase 7.

---

## Parte 1 · Backend (carpeta `backend/`)

### Dependencias

Agrega a `backend/requirements.txt`, debajo de `fastapi[standard]`:

```text
pyjwt
pwdlib[argon2]
```

Y en tu entorno virtual: `pip install -r requirements.txt`.

### Los usuarios · `datos.py`

- Una lista `usuarios` con Laura y Andrés. Usa estos datos exactos (las pruebas ingresan con ellos):

| id | nombre | correo | contraseña |
|---|---|---|---|
| 1 | Laura Pérez | `laura@golpark.co` | `Cancha2026` |
| 2 | Andrés Mora | `andres@golpark.co` | `Gol2026` |

- La contraseña se guarda **cifrada** con pwdlib (`PasswordHash.recommended()`), nunca en texto plano. La versión cifrada empieza por `$argon2`. Puedes generarla una vez en la consola de Python y pegarla.

### El contrato de los endpoints

| Método | Ruta | Recibe | Respuesta correcta | Errores |
|---|---|---|---|---|
| POST | `/auth/token` | **Formulario** con `username` (el correo) y `password` | 200 · `{"access_token": "...", "token_type": "bearer"}` | 401 · `detail: "Correo o contraseña incorrectos."` y encabezado `WWW-Authenticate: Bearer` · 422 si llega JSON |
| GET | `/auth/yo` | Encabezado `Authorization: Bearer <token>` | 200 · `{"id", "nombre", "correo"}` (sin la contraseña) | 401 sin token o con un token falso o alterado |

- El login usa `OAuth2PasswordRequestForm`; `/auth/yo`, `OAuth2PasswordBearer(tokenUrl="auth/token")`.
- El correo que no existe y la contraseña equivocada responden **el mismo** mensaje.
- El token es un JWT firmado con `HS256` que guarda el correo en `sub` y el vencimiento en `exp` (30 minutos).
- La clave secreta va, por ahora, en una constante de `seguridad.py`. En la Fase 8 sale del código.

### CORS

El navegador va a enviar el encabezado `Authorization`. Agrégalo en `allow_headers` de `main.py` (si no, la página dice "No pudimos conectar con el servidor" al cargar el perfil). Sigue permitiendo **solo** el origen `http://localhost:5173`.

---

## Parte 2 · Frontend (carpeta `frontend/`)

### Servicio · `src/services/authService.js` (nuevo)

| Función | Qué hace |
|---|---|
| `iniciarSesion(correo, contrasena)` | POST `/auth/token` con `new URLSearchParams({ username: correo, password: contrasena })`. Retorna el `access_token` |
| `obtenerPerfil(token)` | GET `/auth/yo` con el encabezado `Authorization: Bearer <token>` escrito en la petición. Retorna el perfil |

Usa el `cliente` de `api/cliente.js`, no `axios` directo.

### La sesión · `src/context/SesionContext.jsx` (nuevo)

- Exporta `SesionProvider` y el hook `useSesion()`.
- `useSesion()` entrega `usuario` (el perfil o `null`), `iniciarSesion(correo, contrasena)` y `cerrarSesion()`.
- `iniciarSesion` pide el token, lo guarda en `localStorage` con la llave **`golpark_token`**, pide el perfil y lo deja en `usuario`.
- `cerrarSesion` borra la llave y deja `usuario` en `null`.
- Al cargar la app, si hay un token guardado, pide el perfil: la sesión sobrevive a recargar la página.
- **Importante:** crea el contexto con un valor inicial sin sesión, por ejemplo `createContext({ usuario: null, iniciarSesion: async () => {}, cerrarSesion: () => {} })`. Así un componente que se pinta fuera del `SesionProvider` (como en las pruebas de la Fase 5) no se rompe.

### `src/main.jsx`

Envuelve `<App />` con `<SesionProvider>`, dentro de `<BrowserRouter>`.

### Login · `src/pages/Login.jsx`

- Los campos **Correo** y **Contraseña** con su `label`, y el botón **Ingresar** (ya no deshabilitado).
- Al ingresar bien, la app va a `/turnos`.
- Si falla, muestra el mensaje de `mensajeDeError` (con datos incorrectos: **Correo o contraseña incorrectos.**) y no guarda nada.

### Encabezado · `src/components/Encabezado.jsx`

| Sin sesión | Con sesión |
|---|---|
| Enlace **Ingresar** (a `/login`) | **Hola, Laura** (el primer nombre) y un botón **Salir** |

**Salir** borra la sesión y vuelve a mostrar **Ingresar**. El encabezado sigue con `flex-col` y `sm:flex-row` de la Fase 5.

### Errores · `src/utils/errores.js`

| Situación | Mensaje |
|---|---|
| 401 con `detail` | El `detail` que manda la API |
| 401 sin `detail` | **Correo o contraseña incorrectos.** |

Los demás casos siguen igual que en la Fase 5.

---

## Cómo saber que quedó bien

1. En `http://localhost:8000/docs`, toca **Authorize**, ingresa con Laura y prueba `GET /auth/yo`.
2. Copia el token y pégalo en [jwt.io](https://jwt.io): debes ver `sub` con el correo y `exp`.
3. En la página, ingresa con Laura: el encabezado dice **Hola, Laura**. Recarga: sigue la sesión. Toca **Salir**: vuelve **Ingresar**.
4. En **F12 → Application → Local Storage** aparece `golpark_token` mientras hay sesión.
5. `npm test -- F6` corre las dos partes: `F6-API` (pytest) y `F6-WEB` (Vitest).

Haz al menos un commit con un mensaje que diga qué hiciste y `git push`: la nota se actualiza sola en tu mismo PR.
