from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
from config import security
from config.ambiente import N8N_WEBHOOK_EVENTOS
from config.configBd import get_db
from schemas.encomendaSchema import AlterarStatusRequest
from services.encomendaService import EncomendaService
from services.notificacaoService import enviar_evento_em_segundo_plano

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
        encomenda = EncomendaService(db, current_user.id).alterar_status(encomenda_id, dados.status)
    except ValueError as erro:
        raise HTTPException(status_code=400, detail=str(erro))
    except LookupError as erro:
        raise HTTPException(status_code=404, detail=str(erro))

    avisar = encomenda.pop("avisarCliente") and bool(N8N_WEBHOOK_EVENTOS)
    if avisar:
        enviar_evento_em_segundo_plano({
            "evento": "encomenda_status",
            "loja": {"id": current_user.id, "nome": current_user.nome},
            "encomenda": encomenda,
        })
    encomenda["clienteAvisado"] = avisar
    return encomenda
