from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import models
from schemas import usuarioSchema, tokenSchema
from config import security
from config.configBd import get_db
from config.horario import agora

router = APIRouter(prefix="/auth", tags=["Autenticação"])


@router.post("/register")
def register(user: usuarioSchema.UsuarioCreate, db: Session = Depends(get_db), current_user: models.Usuario = Depends(security.get_current_user),):
  if current_user.tipo not in ("admin", "empresa"):
    raise HTTPException(status_code=401, detail="Usuario não autorizado")
  if current_user.tipo == "empresa":
    if user.tipo != "caixa":
      raise HTTPException(status_code=401, detail="O Usuario não autorizado para criar usuarios desse tipo")



  existing_user = (
      db.query(models.Usuario)
      .filter(models.Usuario.login == user.login)
      .first()
  )
  if existing_user:
    raise HTTPException(status_code=400, detail="Este login já está em uso")

  
  hashed_password = security.get_password_hash(user.senha)

  new_user = models.Usuario(
      nome=user.nome,
      tipo=user.tipo,
      login=user.login,
      senha=hashed_password,  
      email=user.email,
      telefone=user.telefone,
      dataCriacao=datetime.utcnow(),
  )

  db.add(new_user)
  db.commit()
  db.refresh(new_user)
  return {
      "id": new_user.id,
      "nome": new_user.nome,
      "tipo": new_user.tipo,
      "login": new_user.login,
      "email": new_user.email,
      "telefone": new_user.telefone,
      "dataCriacao": new_user.dataCriacao,
  }


@router.post("/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
  user = (
      db.query(models.Usuario)
      .filter(models.Usuario.login == form_data.username)
      .first()
  )

  if not user or not security.verify_password(form_data.password, user.senha):
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Login ou senha incorretos",
        headers={"WWW-Authenticate": "Bearer"},
    )

  
  # A loja do último login é a que o bot do WhatsApp atende.
  user.ultimoAcesso = agora()
  db.commit()

  access_token = security.create_access_token(data={"sub": user.login, "escopo": "usuario"})
  return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me")
def usuario_logado(current_user: models.Usuario = Depends(security.get_current_user)):
  return {
      "id": current_user.id,
      "nome": current_user.nome,
      "tipo": current_user.tipo,
      "login": current_user.login,
      "email": current_user.email,
      "telefone": current_user.telefone,
  }
