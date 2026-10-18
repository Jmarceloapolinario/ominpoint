from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import Estoque
from repositorys.baseRepository import BaseRepository


class EstoqueRepository(BaseRepository):
    def __init__(self, db: Session, usuario_id: int):
        super().__init__(db, Estoque)
        self.usuario_id = usuario_id

    def get_all(self, skip: int = 0, limit: int = 100) -> List[Estoque]:
        return (
            self.db.query(self.model)
            .filter(self.model.usuario_id == self.usuario_id)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_by_barra(self, codigoBarra: str) -> Optional[Estoque]:
        return (
            self.db.query(Estoque)
            .filter(Estoque.codigoBarra == codigoBarra, Estoque.usuario_id == self.usuario_id)
            .first()
        )

    

    def exists_by_barra(self, barra: str) -> bool:
        if not barra:
            return False
        return (
            self.db.query(Estoque)
            .filter(Estoque.codigoBarra == barra, Estoque.usuario_id == self.usuario_id)
            .first() is not None
        )

    def update_quantidade(self, barra: str, quantidade: int) -> bool:
        try:
            linhas_afetadas = (
                self.db.query(Estoque)
                .filter(Estoque.codigoBarra == barra, Estoque.usuario_id == self.usuario_id)
                .update({"quantidade": quantidade})
            )
            self.db.commit()
            return linhas_afetadas > 0
        except Exception as e:
            self.db.rollback()
            raise ValueError(f"Erro ao atualizar a quantidade do produto com esse codigo de barra {barra}: {str(e)}")

    def create_Estoque(self, **kwargs) -> Optional[Estoque]:
        kwargs["usuario_id"] = self.usuario_id
        
        barra = kwargs.get("codigoBarra")
        qtd_adicional = kwargs.get("quantidade", 1)

        try:
            if barra and self.exists_by_barra(barra):
                item_existente = self.get_by_barra(barra)
                if item_existente:
                    item_existente.quantidade += qtd_adicional
                    self.db.commit()
                    self.db.refresh(item_existente)
                    return item_existente

            novo_item = self.create(**kwargs)
            self.db.commit()
            return novo_item

        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar Estoque: {str(e)}")

    def update_estoque(self, barra: str, **kwargs) -> Optional[Estoque]:
        try:
            instance = self.get_by_barra(barra)
            if not instance:
                return None

            for key, value in kwargs.items():
                if hasattr(instance, key):
                    setattr(instance, key, value)

            self.db.commit()
            self.db.refresh(instance)
            return instance
        except SQLAlchemyError as e:
            self.db.rollback()
            raise e

    def delete_estoque(self, barra: str) -> bool:
        try:
            instance = self.get_by_barra(barra) 
            if not instance:
                return False

            self.db.delete(instance)
            self.db.commit()
            return True
        except SQLAlchemyError as e:
            self.db.rollback()
            raise e