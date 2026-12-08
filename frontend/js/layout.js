/*
 * Partes comuns das páginas logadas: nome e perfil no cabeçalho, bloco da
 * loja na barra lateral, botão "Sair" e menu reduzido para o caixa.
 * Depende de js/api.js.
 */
document.addEventListener("DOMContentLoaded", function () {

    const sessao = OmniAPI.sessao() || {};
    const perfil = OmniAPI.perfil();

    const ROTULOS_TIPO = {
        admin: "Administrador",
        empresa: "Empresa"
    };

    const nome = sessao.nome || sessao.login || "Usuário";
    const rotulo = perfil === "caixa" ? "Caixa" : (ROTULOS_TIPO[sessao.tipo] || sessao.tipo || "");

    function iniciais(texto) {
        const partes = texto.trim().split(/\s+/).filter(Boolean);
        const letras = partes.length > 1
            ? partes[0].charAt(0) + partes[partes.length - 1].charAt(0)
            : texto.slice(0, 2);
        return letras.toUpperCase();
    }

    const avatar = document.querySelector(".profile-avatar");
    const nomePerfil = document.querySelector(".profile-info strong");
    const tipoPerfil = document.querySelector(".profile-info span");

    if (avatar) avatar.textContent = iniciais(nome);
    if (nomePerfil) nomePerfil.textContent = nome;
    if (tipoPerfil) tipoPerfil.textContent = rotulo;

    const lojaIcone = document.querySelector(".store-icon");
    const lojaNome = document.querySelector(".store-info strong");
    const lojaDetalhe = document.querySelector(".store-info span");

    if (lojaIcone) lojaIcone.textContent = nome.charAt(0).toUpperCase();
    if (lojaNome) lojaNome.textContent = nome;
    if (lojaDetalhe) lojaDetalhe.textContent = sessao.login ? `Login: ${sessao.login}` : rotulo;

    if (perfil === "caixa") {
        document.querySelectorAll(".menu a.menu-item").forEach(function (item) {
            if (item.getAttribute("href") !== "pdv.html") {
                item.remove();
            }
        });
    }

    /* Para a empresa, a tela de usuários gerencia os caixas dela. */
    if (perfil === "usuario" && sessao.tipo === "empresa") {
        const itemUsuarios = document.querySelector('.menu a.menu-item[href="usuarios.html"] span');
        if (itemUsuarios) itemUsuarios.textContent = "Caixas";
    }

    /* Encomendas aguardando confirmação: contador no menu (pedidos novos do WhatsApp). */
    const itemEncomendas = document.querySelector('.menu a.menu-item[href="encomendas.html"]');

    if (itemEncomendas && perfil === "usuario") {
        const contador = document.createElement("span");
        contador.className = "menu-badge";
        contador.hidden = true;
        itemEncomendas.appendChild(contador);

        const mostrarPendentes = function (quantidade) {
            contador.textContent = quantidade > 99 ? "99+" : String(quantidade);
            contador.title = `${quantidade} encomenda(s) aguardando confirmação`;
            contador.hidden = !quantidade;
        };

        /* A tela de encomendas avisa depois de cada carga; nas outras, o menu pergunta à API. */
        document.addEventListener("omni:encomendas-pendentes", function (evento) {
            mostrarPendentes(evento.detail);
        });

        if (!itemEncomendas.classList.contains("active")) {
            OmniAPI.get("/encomendas/listar?status=pendente")
                .then(function (lista) { mostrarPendentes(Array.isArray(lista) ? lista.length : 0); })
                .catch(function () { /* sem o contador; a página continua funcionando */ });
        }
    }

    const acoes = document.querySelector(".header-actions");

    if (acoes) {
        const botaoSair = document.createElement("button");
        botaoSair.type = "button";
        botaoSair.className = "notification";
        botaoSair.title = "Sair";
        botaoSair.setAttribute("aria-label", "Sair");
        botaoSair.innerHTML = '<i data-lucide="log-out"></i>';
        botaoSair.addEventListener("click", OmniAPI.sair);
        acoes.appendChild(botaoSair);

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

});
