from datetime import datetime
from zoneinfo import ZoneInfo

# O container roda em UTC; as datas da aplicação seguem o horário de Brasília.
FUSO = ZoneInfo("America/Sao_Paulo")


def agora() -> datetime:
    """Data e hora atuais de Brasília, sem fuso (como as colunas DateTime do banco)."""
    return datetime.now(FUSO).replace(tzinfo=None)
