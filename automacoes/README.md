# Automações (n8n + WAHA)

Três workflows do n8n ligam o Omni Point ao WhatsApp. O WAHA conecta o número da
loja; o n8n decide o que responder e chama as rotas `/bot` da API.

```
Cliente no WhatsApp ──► WAHA ──► n8n "Atendimento WhatsApp" ──► API /bot ──► banco
                                         │
                                         └──► IA (Claude Haiku) ──► WAHA ──► resposta

API (venda, encomenda, cobrança) ──► n8n "Avisos e cobrança" ──► WAHA ──► dono ou cliente
Todo dia às 20h ──► n8n "Resumo diário" ──► API /bot/resumo-diario ──► IA ──► WAHA ──► donos
```

## Os workflows

| Arquivo | O que faz |
|---|---|
| `atendimento-whatsapp.json` | Responde às mensagens de texto e de voz. O **dono** (número cadastrado em Usuários) recebe vendas do dia, estoque baixo, encomendas e devedores da loja dele. O **cliente** cadastrado consulta o catálogo, o próprio fiado, faz encomendas e acompanha o status. Números desconhecidos são ignorados. |
| `avisos-e-cobranca.json` | Recebe os eventos da API: **estoque baixo** e **encomenda nova** vão para o dono; **encomenda confirmada, pronta ou cancelada** vai para o cliente; **cobrança** (botão em Clientes) gera um lembrete escrito pela IA e manda para o cliente. |
| `resumo-diario.json` | Às 20h (horário de Brasília) cada dono com WhatsApp cadastrado recebe o resumo da loja. Para testar: **Execute workflow** no n8n ou abrir `http://<n8n>/webhook/omnipoint-resumo`; nesses dois casos, só o dono da loja ativa recebe. |

**Loja ativa:** o bot atende a loja do último login feito no Omni Point (gestão
ou caixa). Sem nenhum login, atende a do `joaovictor` (`BOT_LOJA_PADRAO`).

## Regras de segurança

O bot roda num WhatsApp pessoal, por isso:

- só responde a donos e clientes cadastrados (`BOT_ATENDER_DESCONHECIDOS=true` libera para todos);
- o **chat do dono do número consigo mesmo** funciona como "cliente simulado", para testar;
- ignora grupos, canais, status e o que você manda para outras pessoas;
- ignora as próprias mensagens (`source: api` e uma marca invisível, U+2063, no fim de cada resposta), para nunca entrar em loop;
- a cobrança e os avisos de status só vão para quem já mandou mensagem para a loja;
- o webhook do atendimento exige o cabeçalho `X-Omnipoint-Token` (configurado no WAHA) e o de eventos exige `X-Bot-Key` (mandado pela API).

## Modelos de IA

| Uso | Modelo | Credencial no n8n |
|---|---|---|
| Conversa, cobrança e resumo | `anthropic/claude-haiku-5.5` | OpenRouter account |
| Reserva, se o OpenRouter falhar (ex.: sem crédito) | `models/gemini-3.1-flash-lite` (plano gratuito) | Google Gemini(PaLM) Api account |
| Transcrição das mensagens de voz | `whisper-large-v3-turbo` (plano gratuito) | Groq account |

## Como instalar em outro n8n

1. **Credenciais** (Settings → Credentials). Os nomes abaixo são os que os workflows procuram:

   | Nome | Tipo | Conteúdo |
   |---|---|---|
   | Omni Point API (X-Bot-Key) | Header Auth | nome `X-Bot-Key`, valor = `BOT_API_KEY` da API |
   | WAHA (X-Api-Key) | Header Auth | nome `X-Api-Key`, valor = chave da API do WAHA |
   | Webhook WAHA → n8n (token) | Header Auth | nome `X-Omnipoint-Token`, valor = um token aleatório |
   | OpenRouter account | OpenRouter | chave do OpenRouter |
   | Google Gemini(PaLM) Api account | Google Gemini (PaLM) API | chave do Google AI Studio |
   | Groq account | Groq | chave do Groq |

2. **Importe** os três JSON (Workflows → Import from file) e, se o n8n pedir,
   escolha as credenciais acima em cada nó.
3. **Ajuste o nó `Config`** de cada workflow: `api` (padrão `http://api-pdv:8000`),
   `waha` (padrão `http://waha-api:3000`) e `sessao` (padrão `WAHA`).
4. **Ative** os três workflows.
5. **API** (no `.env.local` do servidor):
   ```
   BOT_API_KEY=<a mesma chave da credencial "Omni Point API (X-Bot-Key)">
   N8N_WEBHOOK_EVENTOS=http://n8n:5678/webhook/omnipoint-eventos
   ```
   Depois, `docker restart api-pdv`.
6. **WAHA**: na sessão, um webhook para `http://n8n:5678/webhook/omnipoint-whatsapp`,
   evento `message.any`, com o cabeçalho `X-Omnipoint-Token` igual ao da credencial.
7. **Donos**: cadastre o WhatsApp de cada dono na tela de Usuários.

## Roteiro para a apresentação

1. **Cliente (chat consigo mesmo):** "Oi, quanto eu tô devendo?" → o bot informa o fiado e o prazo.
2. "Quero 2 arroz e 1 café para buscar amanhã às 9h" → o bot mostra o resumo e o total;
   responda "pode confirmar" → encomenda registrada e o dono recebe o aviso.
3. **Tela de Encomendas:** o pedido aparece sozinho (atualiza a cada 20 s). Clique em
   **Confirmar** e depois em **Marcar como pronta**: o cliente recebe cada aviso no WhatsApp.
4. **Mensagem de voz:** "Vocês têm café? Quanto está?" → o bot transcreve e responde.
5. **Dono (Mayara):** do celular dela, "Como foram as vendas hoje? Tem algo acabando?".
6. **Estoque baixo:** venda no PDV que zere um produto → o dono recebe o alerta.
7. **Cobrança:** em Clientes, botão verde do WhatsApp no cliente com fiado → lembrete escrito pela IA.
8. **Resumo diário:** no n8n, abra "Omni Point · Resumo diário" e clique em **Execute workflow**.

Para o pedido cair na loja de outro dono, faça login com ele no Omni Point antes
(a loja ativa muda) e o aviso de encomenda nova chega no celular desse dono.
