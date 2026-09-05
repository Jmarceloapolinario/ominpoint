from sqlalchemy.orm import Session
from datetime import datetime
from schemas import movimentacaoSchema
# Importando seus repositórios
from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    ClienteRepository
)

class movimentacaoService:
    def __init__(self, db: Session):
            self.db = db
            self.estoque_repo = EstoqueRepository(db)
            self.movimentacao_repo = MovimentacaoRepository(db)
            self.cliente_repo = ClienteRepository(db)

    def get_by_tipo(self, tipo:str):
          return self.movimentacao_repo.get_by_tipo(tipo)

    def get_by_id(self, id:int):
          return self.get_by_id(id)

    def exists_by_dataHora(self, dataHora: datetime):
          return self.exists_by_dataHora(dataHora)

    def create_movimentacao(self, movimentacao: movimentacaoSchema ):
          try:
            nova_movimentacao = self.movimentacao_repo.create_movimentacao(
                 tipo=movimentacao.tipo,
                 quantidade=movimentacao.quantidade,
                 dataHora=movimentacao.dataHora,
                 observacao=movimentacao.observacao,
                 estoque=movimentacao.estoque,
                 usuario=movimentacao.usuario
            )

            self.db.commit()
            return nova_movimentacao
          except Exception as e:
               self.db.rollback()
               raise ValueError(f"Erro ao enviar: {str(e)}")

          