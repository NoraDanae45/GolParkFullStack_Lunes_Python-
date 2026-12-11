# Fase 6 · Los capitanes ingresan (carpeta backend/)
import importlib
from datetime import datetime, timezone
from pathlib import Path

import jwt

LAURA = {"username": "laura@golpark.co", "password": "Cancha2026"}
ANDRES = {"username": "andres@golpark.co", "password": "Gol2026"}


def _token(api, credenciales=LAURA):
    respuesta = api.post("/auth/token", data=credenciales)
    assert respuesta.status_code == 200, \
        f"POST /auth/token con {credenciales['username']} y su contraseña debería responder 200 (respondió {respuesta.status_code})"
    return respuesta.json().get("access_token", "")


def _valores(usuario):
    datos = usuario.model_dump() if hasattr(usuario, "model_dump") else dict(usuario)
    return [str(valor) for valor in datos.values()]


def test_requirements_incluye_pyjwt_y_pwdlib():
    ruta = Path(__file__).resolve().parents[2] / "backend" / "requirements.txt"
    assert ruta.exists(), "Falta el archivo backend/requirements.txt"
    texto = ruta.read_text(encoding="utf8").lower()
    assert "pyjwt" in texto, "backend/requirements.txt debería incluir pyjwt"
    assert "pwdlib" in texto, 'backend/requirements.txt debería incluir pwdlib[argon2]'


def test_las_contrasenas_se_guardan_cifradas(api):
    datos = importlib.import_module("datos")
    usuarios = getattr(datos, "usuarios", None)
    assert isinstance(usuarios, list) and len(usuarios) >= 2, \
        "backend/datos.py debería tener una lista usuarios con Laura y Andrés"
    for usuario in usuarios:
        valores = _valores(usuario)
        assert "Cancha2026" not in valores and "Gol2026" not in valores, \
            "Las contraseñas no se guardan en texto plano: guarda la versión cifrada con pwdlib"
        assert any(valor.startswith("$argon2") for valor in valores), \
            "Cada usuario debería guardar su contraseña cifrada con pwdlib (empieza por $argon2)"


def test_login_correcto_entrega_un_token_bearer(api):
    respuesta = api.post("/auth/token", data=LAURA)
    assert respuesta.status_code == 200, \
        f"POST /auth/token con el correo y la contraseña de Laura debería responder 200 (respondió {respuesta.status_code})"
    cuerpo = respuesta.json()
    assert isinstance(cuerpo.get("access_token"), str) and cuerpo["access_token"], "La respuesta debería traer access_token"
    assert cuerpo.get("token_type") == "bearer", 'La respuesta debería traer token_type: "bearer"'


def test_el_token_es_un_jwt_hs256_con_sub_y_exp(api):
    token = _token(api)
    try:
        encabezado = jwt.get_unverified_header(token)
        datos = jwt.decode(token, options={"verify_signature": False})
    except jwt.exceptions.InvalidTokenError:
        raise AssertionError("El access_token debería ser un JWT (tres partes separadas por puntos): créalo con jwt.encode")
    assert encabezado.get("alg") == "HS256", 'El token debería firmarse con algorithm="HS256"'
    assert datos.get("sub") == "laura@golpark.co", 'El token debería guardar el correo en "sub"'
    assert isinstance(datos.get("exp"), (int, float)), 'El token debería tener fecha de vencimiento en "exp"'
    assert datos["exp"] > datetime.now(timezone.utc).timestamp(), '"exp" debería estar en el futuro (por ejemplo, en 30 minutos)'


def test_contrasena_incorrecta_responde_401(api):
    respuesta = api.post("/auth/token", data={**LAURA, "password": "otra"})
    assert respuesta.status_code == 401, \
        f"Con una contraseña incorrecta, POST /auth/token debería responder 401 (respondió {respuesta.status_code})"
    assert respuesta.json().get("detail") == "Correo o contraseña incorrectos.", \
        'El 401 debería traer detail: "Correo o contraseña incorrectos."'
    assert respuesta.headers.get("www-authenticate") == "Bearer", \
        'El 401 del login debería traer el encabezado WWW-Authenticate: Bearer'


def test_correo_que_no_existe_responde_401(api):
    respuesta = api.post("/auth/token", data={"username": "nadie@golpark.co", "password": "Cancha2026"})
    assert respuesta.status_code == 401, \
        f"Con un correo que no existe, POST /auth/token debería responder 401 (respondió {respuesta.status_code})"
    assert respuesta.json().get("detail") == "Correo o contraseña incorrectos.", \
        'Con un correo que no existe, el detail debería ser el mismo: "Correo o contraseña incorrectos."'


def test_el_login_recibe_formulario_y_no_json(api):
    respuesta = api.post("/auth/token", json=LAURA)
    assert respuesta.status_code == 422, \
        f"El login recibe un formulario (OAuth2PasswordRequestForm): si llega JSON debería responder 422 (respondió {respuesta.status_code})"


def test_yo_devuelve_el_perfil_sin_contrasena(api):
    for credenciales, esperado in ((LAURA, {"id": 1, "nombre": "Laura Pérez", "correo": "laura@golpark.co"}),
                                   (ANDRES, {"id": 2, "nombre": "Andrés Mora", "correo": "andres@golpark.co"})):
        token = _token(api, credenciales)
        respuesta = api.get("/auth/yo", headers={"Authorization": f"Bearer {token}"})
        assert respuesta.status_code == 200, \
            f"GET /auth/yo con el token de {esperado['nombre']} debería responder 200 (respondió {respuesta.status_code})"
        assert respuesta.json() == esperado, \
            f"GET /auth/yo debería devolver solo id, nombre y correo de {esperado['nombre']} (sin la contraseña): usa response_model=Usuario"


def test_yo_sin_token_o_con_token_falso_responde_401(api):
    sin_token = api.get("/auth/yo")
    assert sin_token.status_code == 401, f"GET /auth/yo sin token debería responder 401 (respondió {sin_token.status_code})"
    token = _token(api)
    partes = token.split(".")
    cambiado = ".".join([partes[0], partes[1], partes[2][::-1]]) if len(partes) == 3 else "falso"
    for falso in ("abc", cambiado):
        respuesta = api.get("/auth/yo", headers={"Authorization": f"Bearer {falso}"})
        assert respuesta.status_code == 401, \
            f"GET /auth/yo con un token inválido o alterado debería responder 401 (respondió {respuesta.status_code})"


def test_cors_permite_el_encabezado_authorization(api):
    respuesta = api.options("/auth/yo", headers={
        "Origin": "http://localhost:5173",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization",
    })
    permitidos = respuesta.headers.get("access-control-allow-headers", "").lower()
    assert respuesta.status_code == 200 and ("authorization" in permitidos or "*" in permitidos), \
        'CORS debería permitir el encabezado Authorization: agrégalo en allow_headers de main.py'
