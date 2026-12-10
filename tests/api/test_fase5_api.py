# Fase 5 · Cancelar una reserva (carpeta backend/)

RESERVA = {"turno_id": 1, "equipo": "Los Cracks", "celular": "3001234567"}


def _reservar(api, turno_id=1):
    respuesta = api.post("/reservas", json={**RESERVA, "turno_id": turno_id})
    assert respuesta.status_code == 201, \
        f"Para probar cancelar, POST /reservas con el turno {turno_id} debería responder 201 (respondió {respuesta.status_code})"
    return respuesta.json()


def test_cancelar_una_reserva_responde_204_sin_cuerpo(api_sesion):
    reserva = _reservar(api_sesion)
    respuesta = api_sesion.delete(f"/reservas/{reserva['id']}")
    assert respuesta.status_code == 204, \
        f"DELETE /reservas/{{id}} de una reserva que existe debería responder 204 (respondió {respuesta.status_code}): usa status_code=204 en el decorador"
    assert respuesta.content == b"", "El 204 no lleva cuerpo: la función termina con return, sin devolver nada"


def test_cancelar_quita_la_reserva_de_la_lista(api_sesion):
    primera = _reservar(api_sesion, 1)
    segunda = _reservar(api_sesion, 3)
    api_sesion.delete(f"/reservas/{primera['id']}")
    ids = [r["id"] for r in api_sesion.get("/reservas").json()]
    assert primera["id"] not in ids, "Después de cancelar, la reserva no debería aparecer en GET /reservas"
    assert segunda["id"] in ids, "Cancelar una reserva no debería borrar las demás"


def test_cancelar_deja_el_turno_libre_otra_vez(api_sesion):
    reserva = _reservar(api_sesion, 1)
    api_sesion.delete(f"/reservas/{reserva['id']}")
    assert api_sesion.get("/turnos/1").json()["disponible"] is True, \
        "Después de cancelar, el turno 1 debería volver a disponible: true"


def test_cancelar_dos_veces_responde_404(api_sesion):
    reserva = _reservar(api_sesion)
    api_sesion.delete(f"/reservas/{reserva['id']}")
    respuesta = api_sesion.delete(f"/reservas/{reserva['id']}")
    assert respuesta.status_code == 404, \
        f"Cancelar dos veces la misma reserva debería responder 404 la segunda vez (respondió {respuesta.status_code})"
    assert respuesta.json().get("detail") == "Esa reserva no existe.", "El 404 debería traer detail: 'Esa reserva no existe.'"


def test_cancelar_una_reserva_inexistente_responde_404(api_sesion):
    respuesta = api_sesion.delete("/reservas/999")
    assert respuesta.status_code == 404, f"DELETE /reservas/999 debería responder 404 (respondió {respuesta.status_code})"
    assert respuesta.json().get("detail") == "Esa reserva no existe.", "El 404 debería traer detail: 'Esa reserva no existe.'"


def test_cancelar_con_un_id_que_no_es_numero_responde_422(api_sesion):
    respuesta = api_sesion.delete("/reservas/abc")
    assert respuesta.status_code == 422, \
        f"DELETE /reservas/abc debería responder 422 (respondió {respuesta.status_code}): el parámetro reserva_id debe ser int"


def test_los_id_no_se_repiten_despues_de_cancelar(api_sesion):
    primera = _reservar(api_sesion, 1)
    segunda = _reservar(api_sesion, 3)
    cancelada = api_sesion.delete(f"/reservas/{primera['id']}")
    assert cancelada.status_code == 204, "Para probar el id, primero debería poder cancelarse una reserva (DELETE /reservas/{id} con 204)"
    tercera = _reservar(api_sesion, 4)
    assert tercera["id"] not in (primera["id"], segunda["id"]), \
        "Una reserva nueva no debería repetir el id de otra, aunque se haya cancelado alguna: no uses len(reservas) + 1, usa un contador (itertools.count)"


def test_el_turno_cancelado_se_puede_volver_a_reservar(api_sesion):
    reserva = _reservar(api_sesion, 1)
    api_sesion.delete(f"/reservas/{reserva['id']}")
    otra = api_sesion.post("/reservas", json={**RESERVA, "equipo": "La Máquina"})
    assert otra.status_code == 201, \
        f"Después de cancelar, otro equipo debería poder reservar el turno 1 (respondió {otra.status_code})"


def test_cors_permite_cancelar_desde_el_frontend(api):
    cabeceras = {"Access-Control-Request-Method": "DELETE"}
    permitido = api.options("/reservas/1", headers={**cabeceras, "Origin": "http://localhost:5173"})
    metodos = permitido.headers.get("access-control-allow-methods", "")
    assert permitido.status_code == 200 and ("DELETE" in metodos or "*" in metodos), \
        'CORS debería permitir DELETE para http://localhost:5173: agrega "DELETE" en allow_methods de main.py'
    otro = api.options("/reservas/1", headers={**cabeceras, "Origin": "http://sitio-falso.com"})
    assert otro.headers.get("access-control-allow-origin") is None, "CORS solo debería permitir http://localhost:5173, no cualquier origen"
