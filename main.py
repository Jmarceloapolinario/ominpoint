from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Importando os controllers (routers) que você criou
# (Ajuste os nomes dos arquivos caso tenha salvado diferente)
from controllers import authController, estoqueController, pdvController, usuarioController,clientesController,movimentacaoController

app = FastAPI(
    title="API do PDV",
    description="Sistema de Ponto de Venda e Controle de Estoque",
    version="1.0.0"
)

# Configuração de CORS 
# (Isso é essencial para o seu Front-end conseguir fazer requisições para essa API sem ser bloqueado pelo navegador)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Em produção, substitua "*" pelo link do seu front-end (ex: "http://localhost:3000")
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Conectando as suas rotas na aplicação principal
app.include_router(estoqueController.router)
app.include_router(pdvController.router)
app.include_router(usuarioController.router)
app.include_router(clientesController.router)
app.include_router(movimentacaoController.router)
app.include_router(authController.router)

# app.include_router(cliente_controller.router) # Descomente quando criar o de clientes!

