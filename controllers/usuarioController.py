from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.usuarioSchema import UsuarioBase
from services.usuarioService import usuarioService

router = APIRouter(prefix="/usuario", tags=["Usuario"])

@router.post("/cadastrar")
def novo_usuario(usuario: UsuarioBase, db = Depends(get_db)):
    service = usuarioService(db)
    try:
        novo_usuario = service.create_usuario(usuario=usuario)

        return{
            "status": "Sucesso",
            "mensagem": "Usuario criado com sucesso",
            "usuario": {
                "id": novo_usuario.id,
                "nome": novo_usuario.nome,
                "tipo": novo_usuario.tipo,
                "email": novo_usuario.email,
                "login": novo_usuario.login,
                "senha": novo_usuario.senha,
                "dataCriacao": novo_usuario.dataCriacao
            }
        }
    except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) 
@router.get("/listar")
def listar_usuarios(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
     service = usuarioService(db)
     try:
        listar_usuarios = service.get_all(skip=skip, limit=limit)
        return listar_usuarios
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o usuarios")