document.addEventListener("DOMContentLoaded", function () {

    if (OmniAPI.logado()) {
        window.location.replace(OmniAPI.paginaInicial(OmniAPI.perfil()));
        return;
    }

    const form = document.getElementById("login-form");
    const campoLogin = document.getElementById("login-usuario");
    const campoSenha = document.getElementById("login-senha");
    const mensagem = document.getElementById("login-message");
    const botao = document.getElementById("login-submit");
    const botoesPerfil = document.querySelectorAll(".login-profile");

    let perfilSelecionado = "usuario";

    function mostrarMensagem(texto, tipo) {
        mensagem.textContent = texto;
        mensagem.className = tipo === "info" ? "login-message info" : "login-message";
        mensagem.hidden = false;
    }

    const motivo = new URLSearchParams(window.location.search).get("motivo");

    if (motivo === "expirada") {
        mostrarMensagem("Sua sessão expirou. Entre novamente.", "info");
    }

    botoesPerfil.forEach(function (botaoPerfil) {
        botaoPerfil.addEventListener("click", function () {
            perfilSelecionado = botaoPerfil.dataset.perfil;

            botoesPerfil.forEach(function (outro) {
                const ativo = outro === botaoPerfil;
                outro.classList.toggle("active", ativo);
                outro.setAttribute("aria-checked", String(ativo));
            });

            campoLogin.focus();
        });
    });

    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const login = campoLogin.value.trim();
        const senha = campoSenha.value;

        if (!login || !senha) {
            mostrarMensagem("Informe login e senha.");
            return;
        }

        botao.disabled = true;
        mensagem.hidden = true;

        try {
            const destino = await OmniAPI.entrar(perfilSelecionado, login, senha);
            window.location.replace(destino);
        } catch (erro) {
            mostrarMensagem(erro.message);
            campoSenha.value = "";
            campoSenha.focus();
            botao.disabled = false;
        }
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }

});
