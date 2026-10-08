from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


from controllers import authController, estoqueController, pdvController, usuarioController,clientesController,movimentacaoController,caixaController,authCaixaController

app = FastAPI(
    title="API do PDV",
    description="Sistema de Ponto de Venda e Controle de Estoque",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(estoqueController.router)
app.include_router(pdvController.router)
app.include_router(usuarioController.router)
app.include_router(clientesController.router)
app.include_router(movimentacaoController.router)
app.include_router(caixaController.router)
app.include_router(authController.router)
app.include_router(authCaixaController.router)


