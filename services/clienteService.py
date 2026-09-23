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

    def get_all(self, skip: int = 0, limit: int = 100):
            return self.cliente_repo.get_all(skip=skip,limit=limit)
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
                raise ValueError(f"Erro: {str(e)}")
    def alterar_cliente(self, id:int, cliente: clienteSchema):
        novo_cliente = cliente.dict(exclude_unset=True)
        return self.cliente_repo.update_cliente(id, **novo_cliente)
    def delete_cliente(self, id: int):
        return self.cliente_repo.delete_cliente(id)
     
                 