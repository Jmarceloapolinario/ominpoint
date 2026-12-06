from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.vendasSchema import VendaRequestSchema
import models
from config import securityCaixa
from services.PdvService import PdvService
from services.botService import donos_da_loja, loja_publica
from services.notificacaoService import enviar_evento_em_segundo_plano

router = APIRouter(prefix="/pdv", tags=["PDV"])

@router.get("/produtos")
def listar_produtos(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db), current_user: models.Caixa = Depends(securityCaixa.get_current_user),):
    """Catálogo do caixa: os produtos da empresa dona do caixa logado."""
    service = PdvService(db, current_user.usuario_id)
    try:
        return service.listar_produtos(skip=skip, limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar os produtos")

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
        if resultado.get("estoque_baixo"):
            loja = db.get(models.Usuario, usuario_id)
            enviar_evento_em_segundo_plano({
                "evento": "estoque_baixo",
                "loja": loja_publica(loja),
                "donos": donos_da_loja(db, usuario_id),
                "itens": resultado["estoque_baixo"],
            })
        return resultado

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
