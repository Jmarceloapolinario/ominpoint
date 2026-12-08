from typing import Optional

from sqlalchemy.orm import Session

from config.horario import agora
from config.telefone import chave_telefone
from models import Cliente, Encomenda
from models.encomendaModel import STATUS_ENCOMENDA

STATUS_ABERTOS = ("pendente", "confirmada", "pronta")
STATUS_AVISADOS = ("confirmada", "pronta", "cancelada")  # o cliente recebe estes pelo WhatsApp


def encomenda_publica(encomenda: Encomenda) -> dict:
    return {
        "id": encomenda.id,
        "status": encomenda.status,
        "cliente": encomenda.nomeCliente,
        "cliente_id": encomenda.cliente_id,
        "telefone": encomenda.telefone,
        "total": round(encomenda.total or 0, 2),
        "retirada": encomenda.retirada,
        "observacao": encomenda.observacao,
        "origem": encomenda.origem,
        "dataCriacao": encomenda.dataCriacao,
        "dataAtualizacao": encomenda.dataAtualizacao,
        "itens": [
            {
                "produto": item.produto,
                "codigoBarra": item.codigoBarra,
                "quantidade": item.quantidade,
                "precoUnitario": round(item.precoUnitario, 2),
                "subtotal": round(item.precoUnitario * item.quantidade, 2),
            }
            for item in encomenda.itens
        ],
    }


class EncomendaService:
    """Encomendas da empresa logada (tela de Encomendas)."""

    def __init__(self, db: Session, usuario_id: int):
        self.db = db
        self.usuario_id = usuario_id

    def listar(self, status: Optional[str] = None, limite: int = 200) -> list:
        consulta = self.db.query(Encomenda).filter(Encomenda.usuario_id == self.usuario_id)
        if status:
            if status not in STATUS_ENCOMENDA:
                raise ValueError(f"Status inválido: {status}")
            consulta = consulta.filter(Encomenda.status == status)
        encomendas = consulta.order_by(Encomenda.dataCriacao.desc(), Encomenda.id.desc()).limit(limite).all()
        return [encomenda_publica(e) for e in encomendas]

    def alterar_status(self, encomenda_id: int, status: str) -> dict:
        if status not in STATUS_ENCOMENDA:
            raise ValueError(f"Status inválido: {status}. Use um destes: {', '.join(STATUS_ENCOMENDA)}.")
        encomenda = (
            self.db.query(Encomenda)
            .filter(Encomenda.id == encomenda_id, Encomenda.usuario_id == self.usuario_id)
            .first()
        )
        if not encomenda:
            raise LookupError("Encomenda não encontrada")
        anterior = encomenda.status
        encomenda.status = status
        encomenda.dataAtualizacao = agora()
        self.db.commit()
        self.db.refresh(encomenda)
        resultado = encomenda_publica(encomenda)
        resultado["avisarCliente"] = status != anterior and self._cliente_pode_ser_avisado(encomenda)
        return resultado

    def _cliente_pode_ser_avisado(self, encomenda: Encomenda) -> bool:
        """O aviso de status só vai para quem fez a encomenda pelo WhatsApp e já falou com o bot.

        O bot roda num número pessoal: as encomendas de demonstração têm
        telefones inventados e não podem receber mensagem.
        """
        if encomenda.status not in STATUS_AVISADOS or encomenda.origem != "whatsapp":
            return False
        if not chave_telefone(encomenda.telefone):
            return False
        if encomenda.cliente_id is None:
            return True  # visitante: o telefone veio da própria conversa com o bot
        cliente = (
            self.db.query(Cliente)
            .filter(Cliente.id == encomenda.cliente_id, Cliente.usuario_id == self.usuario_id)
            .first()
        )
        return bool(cliente and cliente.whatsappEm)
