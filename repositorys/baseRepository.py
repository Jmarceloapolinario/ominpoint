from typing import List, Optional, Type, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from config.configBd import Base

class BaseRepository:
    def __init__(self, db: Session, model: Type[Base]):
        self.db = db
        self.model =model

    def create(self, **kwargs) -> Optional[Base]:
        try:
            instance = self.model(**kwargs)
            self.db.add(instance)
            self.db.commit()
            self.db.refresh(instance)
            return instance
        except SQLAlchemyError as e:
            self.db.rollback()
            raise e        
        
    def get_by_id(self, id:int):
        return self.db.query(self.model).filter(self.model.id == id).first()
    
    def get_all(self, skip: int = 0, limit: int = 100) -> List[Base]:
        return self.db.query(self.model).offset(skip).limit(limit).all()
    
    def get_by_filter(self, **filters) -> List[Base]:
        query = self.db.query(self.model)
        for key, value in filters.items():
            if hasattr(self.model, key):
                query = query.filter(getattr(self.model, key) == value)
        return query.all()

    def update(self, id:int, **kwargs) -> Optional[Base]:
        try:
            instance = self.get_by_id(id)
            if not instance:
                return None

            for key, value in kwargs.items():
                if hasattr(instance, key):
                    setattr(instance, key, value)
            self.db.commit()
            self.db.refresh(instance)
            return instance        
        except SQLAlchemyError as e:
            raise e

    def delete(self, id: int) -> bool:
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
    
