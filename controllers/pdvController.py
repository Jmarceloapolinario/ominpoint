from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.vendasSchema import VendaRequestSchema
from services.PdvService import PdvService

router = APIRouter(prefix="/pdv", tags=["PDV"])

@router.post("/venda")
def realizar_venda(venda: VendaRequestSchema, db: Session = Depends(get_db)):

    service = PdvService(db)

    try: 
        itens_dict = [
            {"lote": item.lote, "quantidade": item.quantidade}
            for item in venda.itens
        ]

        resultado = service.realizar_venda(
            usuario_id=venda.usuario_id,
            itens_venda=itens_dict
        )
        return resultado

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
