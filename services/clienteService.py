from sqlalchemy.orm import Session
from datetime import datetime
from schemas import clienteSchema
# Importando seus repositórios
from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    UsuarioRepository,
    ClienteRepository
)

class clienteService:
    def __init__(self, db: Session):
            self.db = db
            self.estoque_repo = EstoqueRepository(db)
            self.movimentacao_repo = MovimentacaoRepository(db)
            self.usuario_repo = UsuarioRepository(db)
            self.cliente_repo = ClienteRepository(db)

    def get_by_nome(self, nome:str):
          return self.cliente_repo.get_by_nome(nome)
    def exists_by_nome(self, nome:str):
          return self.cliente_repo.exists_by_nome(nome)

    def create_cliente(self, cliente: clienteSchema ):
          try:
                novo_cliente = self.cliente_repo.create_cliente(
                      nome=cliente.nome,
                      endereco=cliente.endereco,
                      divida=cliente.divida,
                      prazoDivida=cliente.prazoDivida
                )

                self.db.commit()
                return novo_cliente
          except Exception as e:
                self.db.rollback()
                return ValueError(f"Erro: {str(e)}")
                 