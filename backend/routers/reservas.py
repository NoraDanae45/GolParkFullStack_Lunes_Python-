from itertools import count
from fastapi import APIRouter, HTTPException
from datos import buscar_turno_por_id, reservas
from modelos import Reserva, ReservaCrear

router = APIRouter(prefix="/reservas", tags=["Reservas"])
consecutivo = count(1)

@router.post("",response_model=Reserva, status_code=201)
def crear_reserva(datos: ReservaCrear):
    turno = buscar_turno_por_id(datos.turno_id)
    if turno is None:
        raise HTTPException(status_code=404, detail="Ese turno no existe.")
    if not turno["disponible"]:
        raise HTTPException(status_code=409, detail="Ese turno ya está ocupado.")
    
    turno["disponible"] = False
    nueva = {
        "id": next(consecutivo),
        "cancha": turno["cancha"],
        "hora": turno["hora"],
        **datos.model_dump(),
        }
    reservas.append(nueva)
    return nueva

@router.get("", response_model=list[Reserva])
def obtener_reservas():
    return reservas

@router.delete("/{reserva_id}", status_code=204)
def cancelar_reserva(reserva_id: int):
    for reserva in reservas:
        if reserva["id"] == reserva_id:
            reservas.remove(reserva)
            turno = buscar_turno_por_id(reserva["turno_id"])
            if turno is not None:
                turno["disponible"] = True
            return
    raise HTTPException(status_code=404, detail="Esa reserva no existe.")