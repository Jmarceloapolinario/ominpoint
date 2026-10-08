from sqlalchemy.orm import Session
from datetime import datetime
from schemas import estoqueSchema
from typing import Optional

from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    ClienteRepository
)

class estoqueService:
    def __init__(self, db: Session, usuario_id: int):
        self.db = db
        self.usuario_id = usuario_id
        self.estoque_repo = EstoqueRepository(db, usuario_id=usuario_id)
        self.movimentacao_repo = MovimentacaoRepository(db)
        self.cliente_repo = ClienteRepository(db)


    def verificar_estoque(self, skip: int = 0, limit: int = 100):
        return self.estoque_repo.get_all(skip=skip,limit=limit)

    def criar_produto(self, estoque: estoqueSchema):
        try:
            novo_estoque = self.estoque_repo.create_Estoque(
                quantidade=estoque.quantidade,
                produto=estoque.produto,
                preco=estoque.preco,
                codigoBarra=estoque.codigoBarra
            )
            if estoque.quantidade > 0:
                self.movimentacao_repo.create(
                    estoque_id=novo_estoque.id,
                    tipo="ENTRADA_INICIAL",
                    observacao = "ADICIONA UM NOVO PRODUTO",
                    dataHora=datetime.now(),
                    usuario_id=self.usuario_id
                )

            self.db.commit()
            return novo_estoque
        except Exception as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar produto: {str(e)}")

    def get_by_barra(self, codigoBarra:str):
        return self.estoque_repo.get_by_barra(codigoBarra)

    def exists_by_barra(self, barra:str):
            return self.estoque_repo.exists_by_barra(barra)
    
    def update_quantidade(self, barra:str, quantidade: str):
        return self.estoque_repo.update_quantidade(barra, quantidade)
    def update_estoque(self, barra:str, estoque: estoqueSchema ):

        estoque_id = self.estoque_repo.get_by_barra(barra)

        if not estoque_id:
            raise Exception("Estoque não encontrado para este codigo de barra.")
    
        novo_estoque = estoque.dict(exclude_unset=True)
        
        self.movimentacao_repo.create(
                        estoque_id=estoque_id.id,
                        tipo="ATUALIZAÇÃO",
                        observacao = "ATUALIZA UM PRODUTO",
                        dataHora=datetime.now(),
                        usuario_id=self.usuario_id
                        
                    )
        novo_estoque.pop("codigoBarra", None)
        return self.estoque_repo.update_estoque(barra, **novo_estoque)
    def delete_estoque(self, barra:str):
        return self.estoque_repo.delete_estoque(barra)
    

