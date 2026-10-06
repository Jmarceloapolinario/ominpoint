from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.configBd import get_db
from schemas.usuarioSchema import UsuarioBase
import models
from config import security
from services.usuarioService import usuarioService

router = APIRouter(prefix="/usuario", tags=["Usuario"])


@router.get("/listar")
def listar_usuarios(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
     if current_user.tipo != "admin":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
     service = usuarioService(db)
     try:
        listar_usuarios = service.get_all(skip=skip, limit=limit)
        return listar_usuarios
     except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o usuarios")

@router.get("/listar/{tipo}")
def listar_tipo(tipo: str , db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = usuarioService(db)
    try:
        usuarios = service.get_by_tipo(tipo=tipo)
        if not usuarios:
            raise HTTPException(status_code=404, detail="Usuario nao encotrado")
        else:
            return usuarios
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erro interno ao buscar o usuario")
@router.put("/alterar/{id}")
def alterar_usuario(id: int , usuario: UsuarioBase ,db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = usuarioService(db)
    try:
        novo_usuario = service.alterar_usuario(id,usuario)
        return novo_usuario
    except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.delete("/delete/{id}")
def delete_usuario(id: int, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
    if current_user.tipo != "admin":
        raise HTTPException(status_code=401, detail="Usuario não autorizado")
    service = usuarioService(db)
    try:
        delete = service.delete_usuario(id)
        if(delete):
            return{
                "status": "Sucesso",
                "mensagem": "Usuario deletado com sucesso"
            }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))