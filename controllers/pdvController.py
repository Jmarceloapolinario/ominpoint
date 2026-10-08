from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.vendasSchema import VendaRequestSchema
import models
from config import securityCaixa
from services.PdvService import PdvService

router = APIRouter(prefix="/pdv", tags=["PDV"])

@router.post("/venda")
def realizar_venda(venda: VendaRequestSchema, db: Session = Depends(get_db), current_user: models.Caixa = Depends(securityCaixa.get_current_user),):

    usuario_id = current_user.usuario_id
    service = PdvService(db, usuario_id)


    try: 
        itens_dict = [
            {"codigoBarra": item.codigoBarra, "quantidade": item.quantidade}
            for item in venda.itens
        ]

        resultado = service.realizar_venda(
            usuario_id=usuario_id,
            itens_venda=itens_dict
        )
        return resultado

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
