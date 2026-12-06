from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
from config import security
from config.configBd import get_db
from services.dashboardService import DashboardService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/resumo")
def resumo(db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user)):
    """Indicadores do dashboard da empresa logada (vendas de hoje no horário de Brasília)."""
    if current_user.tipo not in ("admin", "empresa"):
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    try:
        return DashboardService(db, current_user.id).resumo()
    except Exception:
        raise HTTPException(status_code=500, detail="Erro interno ao montar o resumo")
