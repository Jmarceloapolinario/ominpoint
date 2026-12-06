from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from config.configBd import Base

STATUS_ENCOMENDA = ("pendente", "confirmada", "pronta", "entregue", "cancelada")


class Encomenda(Base):
    """Pedido feito pelo cliente (hoje, pelo WhatsApp). Não baixa estoque:
    a loja confirma, separa e registra a venda no PDV quando o cliente busca."""

    __tablename__ = "encomenda"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id"), nullable=False)
    cliente_id = Column(Integer, ForeignKey("cliente.id"), nullable=True)
    nomeCliente = Column("nome_cliente", String, nullable=False)
    telefone = Column("telefone", String, nullable=True)
    total = Column("total", Float, nullable=False, default=0)
    status = Column("status", String, nullable=False, default="pendente")
    retirada = Column("retirada", String, nullable=True)
    observacao = Column("observacao", String, nullable=True)
    origem = Column("origem", String, nullable=False, default="whatsapp")
    dataCriacao = Column("data_criacao", DateTime, nullable=False)
    dataAtualizacao = Column("data_atualizacao", DateTime, nullable=True)

    itens = relationship("EncomendaItem", back_populates="encomenda",
                         cascade="all, delete-orphan", order_by="EncomendaItem.id")


class EncomendaItem(Base):
    __tablename__ = "encomenda_item"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    encomenda_id = Column(Integer, ForeignKey("encomenda.id"), nullable=False)
    estoque_id = Column(Integer, ForeignKey("estoque.id"), nullable=True)
    produto = Column("produto", String, nullable=False)
    codigoBarra = Column("codigo_barra", String, nullable=True)
    quantidade = Column("quantidade", Integer, nullable=False)
    precoUnitario = Column("preco_unitario", Float, nullable=False)

    encomenda = relationship("Encomenda", back_populates="itens")
