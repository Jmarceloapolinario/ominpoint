from sqlalchemy.orm import Session
from datetime import datetime
from schemas import caixaSchema
from config import security
# Importando seus repositórios
from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    UsuarioRepository,
    ClienteRepository,
    CaixaRepository
)

class caixaService:
    def __init__(self, db: Session, usuario_id: int):
            self.db = db
            self.estoque_repo = EstoqueRepository(db,usuario_id=usuario_id)
            self.usuario_id = usuario_id
            self.movimentacao_repo = MovimentacaoRepository(db)
            self.usuario_repo = UsuarioRepository(db)
            self.cliente_repo = ClienteRepository(db)
            self.caixa_repo = CaixaRepository(db, usuario_id=usuario_id)



    def get_all(self, skip: int = 0, limit: int = 100):
          return self.caixa_repo.get_all(skip=skip,limit=limit)
    def get_by_login(self, login:str):
          return self.caixa_repo.get_by_login(login)
    def exists_by_login(self, login:str):
          return self.caixa_repo.exists_by_login(login)

    def create_caixa(self, caixa: caixaSchema ):
          try:

                senha_criptografada = security.get_password_hash(caixa.senha)
                novo_caixa = self.caixa_repo.create_caixa(
                      nome=caixa.nome,
                      login=caixa.login,
                      senha=senha_criptografada,
                      usuario_id=self.usuario_id,
                      dataCriacao=datetime.now()
                )

                self.db.commit()
                return novo_caixa
          except Exception as e:
            raise ValueError(f"Erro: {str(e)}")

    def alterar_caixa(self, id:int, caixa: caixaSchema):
          novo_caixa = caixa.dict(exclude_unset=True)
          if "senha" in novo_caixa and novo_caixa["senha"]:
            novo_caixa["senha"] = security.get_password_hash(
            novo_caixa["senha"]
      )
          return self.caixa_repo.update_caixa(id, **novo_caixa)
    def delete_caixa(self, id: int):
          return self.caixa_repo.delete_caixa(id)
    
                 