from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
from config import security
from config.configBd import get_db
from schemas.encomendaSchema import AlterarStatusRequest
from services.encomendaService import EncomendaService

router = APIRouter(prefix="/encomendas", tags=["Encomendas"])


def _autorizar(usuario: models.Usuario):
    if usuario.tipo not in ("admin", "empresa"):
        raise HTTPException(status_code=401, detail="Usuario não autorizado")


@router.get("/listar")
def listar(status: Optional[str] = None, db: Session = Depends(get_db),
           current_user: models.Usuario = Depends(security.get_current_user)):
    _autorizar(current_user)
    try:
        return EncomendaService(db, current_user.id).listar(status)
    except ValueError as erro:
        raise HTTPException(status_code=400, detail=str(erro))


@router.put("/{encomenda_id}/status")
def alterar_status(encomenda_id: int, dados: AlterarStatusRequest, db: Session = Depends(get_db),
                   current_user: models.Usuario = Depends(security.get_current_user)):
    _autorizar(current_user)
    try:
        return EncomendaService(db, current_user.id).alterar_status(encomenda_id, dados.status)
    except ValueError as erro:
        raise HTTPException(status_code=400, detail=str(erro))
    except LookupError as erro:
        raise HTTPException(status_code=404, detail=str(erro))
