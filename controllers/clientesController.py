from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.clienteSchema import ClienteBase
from services.clienteService import clienteService

router = APIRouter(prefix="/clientes", tags=["Clientes"])

@router.post("/cadastro")
def novo_cliente(cliente: ClienteBase , db: Session = Depends(get_db)):
    service = clienteService(db)
    try:
        novo_cliente = service.create_cliente(cliente=cliente)

        return {
            "status": "sucesso",
            "mensagem": "Cliente cadastrado com sucesso",
            "produto": {
                "id": novo_cliente.id,
                "nome": novo_cliente.nome,
                "endereco": novo_cliente.endereco,
                "divida": novo_cliente.divida
                
            }
        }
    
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))