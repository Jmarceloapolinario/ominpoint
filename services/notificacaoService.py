"""Envio de eventos da API para o n8n (estoque baixo, nova encomenda, cobrança)."""
import json
import logging
import threading
import urllib.error
import urllib.request

from config.ambiente import BOT_API_KEY, N8N_WEBHOOK_EVENTOS

log = logging.getLogger("omnipoint.notificacao")


class NotificacaoIndisponivel(Exception):
    """O n8n não está configurado ou não respondeu."""


def enviar_evento(dados: dict, timeout: float = 20) -> dict:
    """Envia o evento e espera a resposta do n8n (usado quando a tela precisa do resultado)."""
    if not N8N_WEBHOOK_EVENTOS:
        raise NotificacaoIndisponivel("Integração com o n8n desativada (N8N_WEBHOOK_EVENTOS não definida).")

    corpo = json.dumps(dados, default=str, ensure_ascii=False).encode("utf-8")
    cabecalhos = {"Content-Type": "application/json"}
    if BOT_API_KEY:
        # O webhook do n8n confere a mesma chave que ele usa para chamar as rotas /bot.
        cabecalhos["X-Bot-Key"] = BOT_API_KEY
    requisicao = urllib.request.Request(N8N_WEBHOOK_EVENTOS, data=corpo, method="POST", headers=cabecalhos)
    try:
        with urllib.request.urlopen(requisicao, timeout=timeout) as resposta:
            texto = resposta.read().decode("utf-8") or "{}"
    except urllib.error.HTTPError as erro:
        raise NotificacaoIndisponivel(f"O n8n respondeu com erro {erro.code}.") from erro
    except (urllib.error.URLError, TimeoutError, OSError) as erro:
        raise NotificacaoIndisponivel("Não foi possível falar com o n8n.") from erro

    try:
        resultado = json.loads(texto)
    except ValueError:
        return {}
    return resultado if isinstance(resultado, dict) else {}


def enviar_evento_em_segundo_plano(dados: dict) -> None:
    """Dispara o evento sem atrasar a resposta da API; falhas só vão para o log."""
    if not N8N_WEBHOOK_EVENTOS:
        return

    def tarefa():
        try:
            enviar_evento(dados)
        except Exception as erro:  # noqa: BLE001 - aviso nunca pode derrubar a venda
            log.warning("Evento '%s' não enviado ao n8n: %s", dados.get("evento"), erro)

    threading.Thread(target=tarefa, daemon=True).start()
