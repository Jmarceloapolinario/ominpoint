from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from models import Estoque
from sqlalchemy.exc import SQLAlchemyError
from repositorys.baseRepository import BaseRepository


class EstoqueRepository(BaseRepository):
    def __init__(self, db: Session):
        super().__init__(db, Estoque)


    def get_all(self, skip = 0, limit = 100):
         return super().get_all(skip, limit)

    def get_by_barra(self, codigoBarra:str) -> Optional[Estoque]:
        return self.db.query(Estoque).filter(Estoque.codigoBarra == codigoBarra).first()


    def get_by_lote(self, lote:str) -> Optional[Estoque]:
            return self.db.query(Estoque).filter(Estoque.lote == lote).first()

    def exists_by_lote(self, lote:str) -> bool:
        return self.db.query(Estoque).filter(Estoque.lote == lote).first() is not None

    def update_quantidade(self, lote:str, quantidade:int) -> bool:
        try:
   
            linhas_afetadas = self.db.query(Estoque).filter(Estoque.lote == lote).update({"quantidade": quantidade})
            
           
            return linhas_afetadas > 0
        
        except Exception as e:
        
            raise ValueError(f"Erro ao atualizar a quantidade do lote {lote}: {str(e)}")
         
         
    
    def create_Estoque(self, **kwargs) -> Optional[Estoque]:
        lote = kwargs.get("lote")

        try:
            if self.exists_by_lote(kwargs.get(lote)):
                
                    self.db.execute(
                """
                UPDATE estoque 
                SET quantidade = quantidade + 1
                WHERE lote = ?
            """,
                (lote,)
                    )
                    self.db.commit() 
                    return self.get_by_lote(lote)
                

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar Estoque: {str(e)}")
    def update_estoque(self, lote:str, **kwargs) -> Optional[Base]:
        try:
            instance = self.get_by_lote(lote)
            if not instance:
                 return None

            for key, value in kwargs.items():
                 if hasattr(instance,key):
                      setattr(instance,key,value)
            self.db.commit()
            self.db.refresh(instance)
            return instance
        except SQLAlchemyError as e:
             raise e
    def delete_estoque(self, lote:str):
         try:
              instance = self.get_by_lote(lote)
              if not instance:
                   return False

              self.db.delete(instance)
              self.db.commit()
              return True
         except SQLAlchemyError as e:
              raise e
              
    