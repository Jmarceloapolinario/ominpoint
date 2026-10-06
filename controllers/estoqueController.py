from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.estoqueSchema import EstoqueBase
import models
from config import security
from services.estoqueService import estoqueService

router = APIRouter(prefix="/estoque", tags=["Estoque"])

@router.post("/cadastrar")
def cadastrar_produto(produto: EstoqueBase, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    service = estoqueService(db, current_user.id)

    try:
        novo_produto = service.criar_produto(estoque=produto)

        return {
           "status": "sucesso",
            "mensagem": "Produto cadastrado com sucesso",
            "produto": {
                "id": novo_produto.id,
                "lote": novo_produto.lote,
                "produto": novo_produto.produto,
                "quantidade": novo_produto.quantidade,
                "preco": novo_produto.preco,
                "usuario_id": current_user.id
            }
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/listar")
def listar_produtos(skip: int = 0, limit: int = 100, db: Session = Depends(get_db),current_user: models.Usuario = Depends(security.get_current_user),):
    service = estoqueService(db, current_user.id)

    try:
        lista_estoque = service.verificar_estoque(skip=skip, limit=limit)
        return lista_estoque
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o estoque")

@router.get("/listar/{lote}")
def listar_by_lote(lote:str , db: Session = Depends(get_db),current_user: models.Usuario = Depends(security.get_current_user),):
    service = estoqueService(db, current_user.id)
    try:
        lista = service.get_by_lote(lote)
        return lista
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o estoque")

@router.put("/alterar/{lote}")
def update_estoque(lote:str , produto: EstoqueBase, db: Session = Depends(get_db),current_user: models.Usuario = Depends(security.get_current_user),):
     service = estoqueService(db, current_user.id)
     try:
         novo_estoque = service.update_estoque(lote,produto)
         return novo_estoque
     except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
     except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.delete("/deletar/{lote}")
def delete_estoque(lote:str, db: Session = Depends(get_db),current_user: models.Usuario = Depends(security.get_current_user),):
     service = estoqueService(db, current_user.id)

     try:
         delete = service.delete_estoque(lote)
         if(delete):
            return{
                "status": "Sucesso",
                "mensagem": "Produto deletado com sucesso"
            }
     except ValueError as e:
             raise HTTPException(status_code=400, detail=str(e))
     except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
     