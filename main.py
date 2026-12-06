from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


from controllers import authController, estoqueController, pdvController, usuarioController,clientesController,movimentacaoController,caixaController,authCaixaController,dashboardController,botController,encomendaController

app = FastAPI(
    title="API do PDV",
    description="Sistema de Ponto de Venda e Controle de Estoque",
    version="1.0.0"
)

origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
]   


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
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
app.include_router(dashboardController.router)
app.include_router(botController.router)
app.include_router(encomendaController.router)

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

    # As páginas referenciam "css/...", "js/..." e "assets/..." por caminho relativo.
    for pasta in ("css", "js", "assets"):
        if (FRONTEND_DIR / pasta).is_dir():
            app.mount(f"/{pasta}", StaticFiles(directory=FRONTEND_DIR / pasta), name=pasta)

    @app.get("/", include_in_schema=False)
    def abrir_index():
        return FileResponse(FRONTEND_DIR / "index.html")

    @app.get("/{pagina}.html", include_in_schema=False)
    def abrir_pagina(pagina: str):
        arquivo = (FRONTEND_DIR / f"{pagina}.html").resolve()
        if arquivo.parent == FRONTEND_DIR.resolve() and arquivo.is_file():
            return FileResponse(arquivo)
        return FileResponse(FRONTEND_DIR / "index.html")

