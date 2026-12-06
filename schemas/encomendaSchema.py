from pydantic import BaseModel


class AlterarStatusRequest(BaseModel):
    status: str
