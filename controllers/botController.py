"""Rotas usadas pelo n8n (bot do WhatsApp e automações). Autenticadas pelo
cabeçalho X-Bot-Key; o telefone e a loja vêm do n8n, nunca da IA."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config.bot import verificar_bot
from config.configBd import get_db
from schemas.botSchema import IdentificarRequest, NovaEncomendaRequest
from services.botService import BotService, donos_da_loja, loja_publica
from services.notificacaoService import enviar_evento_em_segundo_plano

router = APIRouter(prefix="/bot", tags=["Bot do WhatsApp (n8n)"], dependencies=[Depends(verificar_bot)])


def _executar(funcao, *args, **kwargs):
    try:
        return funcao(*args, **kwargs)
    except ValueError as erro:
        raise HTTPException(status_code=400, detail=str(erro))


@router.get("/loja-ativa")
def loja_ativa(db: Session = Depends(get_db)):
    """Loja atendida pelo bot: a do último login (gestão ou caixa)."""
    return loja_publica(_executar(BotService(db).loja_ativa))


@router.post("/identificar")
def identificar(dados: IdentificarRequest, db: Session = Depends(get_db)):
    """Quem mandou a mensagem: dono, cliente ou visitante, e se o bot deve responder."""
    return _executar(BotService(db).identificar, dados.telefone, dados.autoconversa)


@router.get("/catalogo")
def catalogo(loja_id: int, busca: Optional[str] = None, db: Session = Depends(get_db)):
    return _executar(BotService(db).catalogo, loja_id, busca)


@router.post("/encomendas")
def criar_encomenda(dados: NovaEncomendaRequest, db: Session = Depends(get_db)):
    servico = BotService(db)
    encomenda = _executar(
        servico.criar_encomenda, dados.loja_id, dados.telefone,
        [item.model_dump() for item in dados.itens], dados.nome, dados.retirada, dados.observacao,
    )
    enviar_evento_em_segundo_plano({
        "evento": "nova_encomenda",
        "loja": loja_publica(servico.loja(dados.loja_id)),
        "donos": donos_da_loja(db, dados.loja_id),
        "encomenda": encomenda,
    })
    return encomenda


@router.get("/encomendas")
def encomendas_do_cliente(loja_id: int, telefone: str, db: Session = Depends(get_db)):
    return _executar(BotService(db).encomendas_do_cliente, loja_id, telefone)


@router.get("/dono/resumo")
def resumo_dono(loja_id: int, db: Session = Depends(get_db)):
    return _executar(BotService(db).resumo_dono, loja_id)


@router.get("/resumo-diario")
def resumo_diario(db: Session = Depends(get_db)):
    """Um resumo por loja cujo dono tem WhatsApp cadastrado."""
    return _executar(BotService(db).resumos_diarios)
