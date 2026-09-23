from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.movimentacaoSchema import MovimentacaoBase
from services.movimentacaoService import movimentacaoService

router = APIRouter(prefix="/movimentacao", tags=["Movimentações"])

@router.get("/listar")
def listar_movimentacoes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
     service = movimentacaoService(db)
     try:
        listar_movimentacoes = service.get_all(skip=skip, limit=limit)
        return listar_movimentacoes
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar os movimentacoes")
     
@router.get("/listar/{tipo}")
def listar_tipo(tipo: str , db: Session = Depends(get_db)):
    service = movimentacaoService(db)
    try:
        usuarios = service.get_by_tipo(tipo=tipo)
        if not usuarios:
            raise HTTPException(status_code=404, detail="Usuario nao encotrado")
        else:
            return usuarios
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o usuario")
    
@router.put("/alterar/{id}")
def alterar_movimentacao(id: int , movimentacao: MovimentacaoBase ,db: Session = Depends(get_db)):
    service = movimentacaoService(db)
    try:
        novo_movimentacao = service.alterar_movimentacao(id,movimentacao)
        return novo_movimentacao
    except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@router.delete("/delete/{id}")
def delete_movimentacao(id: int, db: Session = Depends(get_db)):
    service = movimentacaoService(db)
    try:
        delete = service.delete_movimentacao(id)
        if(delete):
            return{
                "status": "Sucesso",
                "mensagem": "Movimentação deletada com sucesso"
            }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
     