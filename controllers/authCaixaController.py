from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import models
from schemas import caixaSchema, tokenSchema
from config import securityCaixa
from config.configBd import get_db
from config.horario import agora

router = APIRouter(prefix="/authCaixa", tags=["Autenticação do Caixa"])

@router.post("/login", response_model=tokenSchema.Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
  user = (
      db.query(models.Caixa)
      .filter(models.Caixa.login == form_data.username)
      .first()
  )

  if not user or not securityCaixa.verify_password(form_data.password, user.senha):
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Login ou senha incorretos",
        headers={"WWW-Authenticate": "Bearer"},
    )

  
  # A loja do último login é a que o bot do WhatsApp atende.
  loja = db.get(models.Usuario, user.usuario_id)
  if loja:
      loja.ultimoAcesso = agora()
      db.commit()

  access_token = securityCaixa.create_access_token(data={"sub": user.login, "escopo": "caixa"})
  return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me")
def caixa_logado(current_caixa: models.Caixa = Depends(securityCaixa.get_current_user)):
  return {
      "id": current_caixa.id,
      "nome": current_caixa.nome,
      "login": current_caixa.login,
      "usuario_id": current_caixa.usuario_id,
  }
