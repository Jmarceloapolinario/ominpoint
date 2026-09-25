from sqlalchemy.orm import Session
from datetime import datetime
from schemas import usuarioSchema
from config import security
# Importando seus repositórios
from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    UsuarioRepository,
    ClienteRepository
)

class usuarioService:
    def __init__(self, db: Session):
            self.db = db
            self.estoque_repo = EstoqueRepository(db)
            self.movimentacao_repo = MovimentacaoRepository(db)
            self.usuario_repo = UsuarioRepository(db)
            self.cliente_repo = ClienteRepository(db)



    def get_all(self, skip: int = 0, limit: int = 100):
          return self.usuario_repo.get_all(skip=skip,limit=limit)
    def get_by_login(self, login:str):
          return self.usuario_repo.get_by_login(login)
    def get_by_tipo(self, tipo:str):
          return self.usuario_repo.get_by_tipo(tipo)
    def exists_by_login(self, login:str):
          return self.usuario_repo.exists_by_login(login)

    def create_usuario(self, usuario: usuarioSchema ):
          try:

                senha_criptografada = security.get_password_hash(usuario.senha)
                novo_usuario = self.usuario_repo.create_usuario(
                      nome=usuario.nome,
                      tipo=usuario.tipo,
                      email=usuario.email,
                      login=usuario.login,
                      senha=senha_criptografada,
                      dataCriacao=datetime.now()
                )

                self.db.commit()
                return novo_usuario
          except Exception as e:
            raise ValueError(f"Erro: {str(e)}")

    def alterar_usuario(self, id:int, usuario: usuarioSchema):
          novo_usuario = usuario.dict(exclude_unset=True)
          if "senha" in novo_usuario and novo_usuario["senha"]:
            novo_usuario["senha"] = security.get_password_hash(
            novo_usuario["senha"]
      )
          return self.usuario_repo.update_usuario(id, **novo_usuario)
    def delete_usuario(self, id: int):
          return self.usuario_repo.delete_usuario(id)
    
                 