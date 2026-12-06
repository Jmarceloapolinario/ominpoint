from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import Usuario
from repositorys.baseRepository import BaseRepository

class UsuarioRepository(BaseRepository):
    def __init__(self, db: Session):
        super().__init__(db, Usuario)

    def get_all(self, skip = 0, limit = 100):
            return super().get_all(skip, limit)

    def get_by_login(self, login:str) -> Optional[Usuario]:
        return self.db.query(Usuario).filter(Usuario.login == login).first()

    def get_by_tipo(self, tipo:str) -> List[Usuario]:
        return self.db.query(Usuario).filter(Usuario.tipo == tipo).all()  

    def exists_by_login(self, login:str) -> bool:
        return self.db.query(Usuario).filter(Usuario.login == login).first() is not None

    
    def create_usuario(self, **kwargs) -> Optional[Usuario]:
        try:
            if self.exists_by_login(kwargs.get('login')):
                raise ValueError(f"Login '{kwargs.get('login')}' já está em uso")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar usuario: {str(e)}")
    def update_usuario(self, id:int , **kwargs ) -> Optional[Usuario]:
        try:
            instance = self.get_by_id(id)
            if not instance:
                return None
            novo_login = kwargs.get("login")
            if novo_login and novo_login != instance.login and self.exists_by_login(novo_login):
                raise ValueError(f"Login '{novo_login}' já está em uso")
            for key, value in kwargs.items():
                if hasattr(instance,key):
                    setattr(instance,key,value)
            self.db.commit()
            self.db.refresh(instance)
            return instance
        except SQLAlchemyError as e:
                    self.db.rollback()
                    raise e

    def delete_usuario(self, id:int) -> bool:
         try:
              instance = self.get_by_id(id)
              if not instance:
                   return False
              self.db.delete(instance)
              self.db.commit()
              return True
         except SQLAlchemyError as e:
                     self.db.rollback()
                     raise e
         
    
        


   
