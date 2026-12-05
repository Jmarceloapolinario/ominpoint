from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.clienteSchema import ClienteBase
import models
from config import security
from services.clienteService import clienteService

router = APIRouter(prefix="/clientes", tags=["Clientes"])

@router.post("/cadastro")
def novo_cliente(cliente: ClienteBase , db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
     raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = clienteService(db,current_user.id)
    try:
        novo_cliente = service.create_cliente(cliente=cliente)

        return {
            "status": "sucesso",
            "mensagem": "Cliente cadastrado com sucesso",
            "cliente": {
                "id": novo_cliente.id,
                "nome": novo_cliente.nome,
                "endereco": novo_cliente.endereco,
                "telefone": novo_cliente.telefone,
                "divida": novo_cliente.divida
                
            }
        }
    
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@router.get("/listar")
def listar_clientes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
     if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
     service = clienteService(db,current_user.id)
     try:
        listar_clientes = service.get_all(skip=skip, limit=limit)
        return listar_clientes
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar os clientes")

@router.get("/listar/{nome}")
def listar_clientes_by_nome(nome:str ,db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
     if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
     service = clienteService(db,current_user.id)
     try:
        listar_clientes_by_nome = service.get_by_nome(nome)
        return listar_clientes_by_nome
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar os clientes"+str(e))
     
@router.put("/alterar/{id}")
def alterar_cliente(id: int , cliente: ClienteBase ,db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = clienteService(db,current_user.id)
    try:
        novo_cliente = service.alterar_cliente(id,cliente)
        return novo_cliente
    except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@router.delete("/delete/{id}")
def delete_cliente(id: int, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin" and current_user.tipo != "empresa":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = clienteService(db,current_user.id)
    try:
        delete = service.delete_cliente(id)
        if(delete):
            return{
                "status": "Sucesso",
                "mensagem": "Cliente deletado com sucesso"
            }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))