from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas import caixaSchema
import models
from config import security
from services.caixaService import caixaService

router = APIRouter(prefix="/caixa", tags=["Caixa"])


def caixa_publico(caixa: models.Caixa) -> dict:
    """Dados do caixa sem o hash da senha."""
    return {
        "id": caixa.id,
        "nome": caixa.nome,
        "login": caixa.login,
        "usuario_id": caixa.usuario_id,
        "dataCriacao": caixa.dataCriacao,
    }


@router.post("/cadastrar" ,response_model=caixaSchema.CaixaResponse)
def cadastrar_caixa(caixa: caixaSchema.CaixaCreate, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
            raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = caixaService(db, current_user.id)

    try:
        novo_caixa = service.create_caixa(caixa=caixa)

        return novo_caixa

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@router.get("/listar")
def listar_caixa(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
     if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
     service = caixaService(db, current_user.id)
     try:
        listar_caixa = service.get_all(skip=skip, limit=limit)
        return [caixa_publico(c) for c in listar_caixa]
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o caixa")

@router.put("/alterar/{id}")
def alterar_caixa(id: int , caixa: caixaSchema.CaixaBase ,db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = caixaService(db, current_user.id)
    try:
        novo_caixa = service.alterar_caixa(id,caixa)
        return caixa_publico(novo_caixa) if novo_caixa else None
    except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.delete("/delete/{id}")
def delete_caixa(id: int, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = caixaService(db, current_user.id)
    try:
        delete = service.delete_caixa(id)
        if(delete):
            return{
                "status": "Sucesso",
                "mensagem": "Caixa deletado com sucesso"
            }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))