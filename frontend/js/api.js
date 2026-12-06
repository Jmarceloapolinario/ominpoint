/*
 * Cliente da API do Omni Point e controle de sessão.
 *
 * Carregado sem "defer" no <head> de todas as páginas, para que a checagem
 * de sessão redirecione antes de a página aparecer. A tela de login carrega
 * este arquivo com o atributo data-pagina-publica, que desliga a checagem.
 *
 * Perfis de sessão:
 *   "usuario" -> login em /auth/login (admin ou empresa)
 *   "caixa"   -> login em /authCaixa/login (terminal de PDV; só acessa pdv.html)
 */
const OmniAPI = (function () {

    const CHAVE_TOKEN = "omni.token";
    const CHAVE_PERFIL = "omni.perfil";
    const CHAVE_SESSAO = "omni.sessao";

    const ROTAS_LOGIN = {
        usuario: { login: "/auth/login", me: "/auth/me" },
        caixa: { login: "/authCaixa/login", me: "/authCaixa/me" }
    };

    const PAGINAS_DO_CAIXA = ["pdv.html"];

    /*
     * Servido pela própria API (porta 8000), o frontend usa caminhos relativos.
     * Aberto pelo Live Server (porta 5500), as chamadas vão para a porta 8000
     * do mesmo host (essa origem já está liberada no CORS do main.py).
     */
    const BASE_URL = window.location.port === "5500"
        ? `${window.location.protocol}//${window.location.hostname}:8000`
        : "";

    function obterToken() {
        return localStorage.getItem(CHAVE_TOKEN);
    }

    function obterPerfil() {
        return localStorage.getItem(CHAVE_PERFIL);
    }

    function obterSessao() {
        try {
            return JSON.parse(localStorage.getItem(CHAVE_SESSAO)) || null;
        } catch (erro) {
            return null;
        }
    }

    function limparSessao() {
        localStorage.removeItem(CHAVE_TOKEN);
        localStorage.removeItem(CHAVE_PERFIL);
        localStorage.removeItem(CHAVE_SESSAO);
    }

    function paginaAtual() {
        const nome = window.location.pathname.split("/").pop();
        return nome || "index.html";
    }

    function paginaInicial(perfil) {
        return perfil === "caixa" ? "pdv.html" : "index.html";
    }

    function irParaLogin(motivo) {
        const destino = motivo ? `login.html?motivo=${encodeURIComponent(motivo)}` : "login.html";
        window.location.replace(destino);
    }

    /* Converte o "detail" do FastAPI (texto ou lista de erros de validação) em uma mensagem. */
    function mensagemDeErro(corpo, status) {
        const detalhe = corpo && corpo.detail;

        if (typeof detalhe === "string") {
            return detalhe;
        }

        if (Array.isArray(detalhe) && detalhe.length) {
            return detalhe
                .map(function (erro) {
                    const campo = Array.isArray(erro.loc) ? erro.loc[erro.loc.length - 1] : "";
                    return campo ? `${campo}: ${erro.msg}` : erro.msg;
                })
                .join("; ");
        }

        return `Erro ${status} ao falar com o servidor.`;
    }

    async function lerCorpo(resposta) {
        const texto = await resposta.text();

        if (!texto) {
            return null;
        }

        try {
            return JSON.parse(texto);
        } catch (erro) {
            return texto;
        }
    }

    /*
     * Faz uma chamada autenticada. Lança Error com a mensagem da API quando a
     * resposta não é 2xx.
     *
     * A API responde 401 em dois casos: token inválido/expirado (com o cabeçalho
     * WWW-Authenticate) e perfil sem permissão (sem o cabeçalho). Só o primeiro
     * encerra a sessão.
     */
    async function requisicao(metodo, caminho, corpo) {
        const cabecalhos = { Accept: "application/json" };
        const token = obterToken();

        if (token) {
            cabecalhos.Authorization = `Bearer ${token}`;
        }

        const opcoes = { method: metodo, headers: cabecalhos };

        if (corpo !== undefined) {
            cabecalhos["Content-Type"] = "application/json";
            opcoes.body = JSON.stringify(corpo);
        }

        let resposta;

        try {
            resposta = await fetch(BASE_URL + caminho, opcoes);
        } catch (erro) {
            throw new Error("Não foi possível conectar ao servidor.");
        }

        const dados = await lerCorpo(resposta);

        if (resposta.status === 401 && resposta.headers.has("WWW-Authenticate")) {
            limparSessao();
            irParaLogin("expirada");
            throw new Error("Sessão expirada. Faça login novamente.");
        }

        if (!resposta.ok) {
            throw new Error(mensagemDeErro(dados, resposta.status));
        }

        return dados;
    }

    async function entrar(perfil, login, senha) {
        const rotas = ROTAS_LOGIN[perfil];

        if (!rotas) {
            throw new Error("Perfil de acesso inválido.");
        }

        const formulario = new URLSearchParams();
        formulario.append("username", login);
        formulario.append("password", senha);

        let resposta;

        try {
            resposta = await fetch(BASE_URL + rotas.login, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: formulario
            });
        } catch (erro) {
            throw new Error("Não foi possível conectar ao servidor.");
        }

        const dados = await lerCorpo(resposta);

        if (!resposta.ok) {
            throw new Error(mensagemDeErro(dados, resposta.status));
        }

        localStorage.setItem(CHAVE_TOKEN, dados.access_token);
        localStorage.setItem(CHAVE_PERFIL, perfil);

        try {
            const sessao = await requisicao("GET", rotas.me);
            localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
        } catch (erro) {
            limparSessao();
            throw erro;
        }

        return paginaInicial(perfil);
    }

    function sair() {
        limparSessao();
        irParaLogin();
    }

    /* Bloqueia páginas protegidas: sem sessão vai para o login; caixa só acessa o PDV. */
    function protegerPagina() {
        const perfil = obterPerfil();

        if (!obterToken() || !ROTAS_LOGIN[perfil]) {
            limparSessao();
            irParaLogin();
            return false;
        }

        if (perfil === "caixa" && !PAGINAS_DO_CAIXA.includes(paginaAtual())) {
            window.location.replace(paginaInicial(perfil));
            return false;
        }

        return true;
    }

    const scriptAtual = document.currentScript;

    if (!(scriptAtual && scriptAtual.hasAttribute("data-pagina-publica"))) {
        protegerPagina();
    }

    return {
        entrar: entrar,
        sair: sair,
        sessao: obterSessao,
        perfil: obterPerfil,
        logado: function () { return Boolean(obterToken() && ROTAS_LOGIN[obterPerfil()]); },
        paginaInicial: paginaInicial,
        get: function (caminho) { return requisicao("GET", caminho); },
        post: function (caminho, corpo) { return requisicao("POST", caminho, corpo); },
        put: function (caminho, corpo) { return requisicao("PUT", caminho, corpo); },
        delete: function (caminho) { return requisicao("DELETE", caminho); }
    };

})();
