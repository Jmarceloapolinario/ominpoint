/*
 * Tela de encomendas (pedidos feitos pelos clientes no WhatsApp), ligada à API:
 *   GET /encomendas/listar
 *   PUT /encomendas/{id}/status   { status }
 *
 * Fluxo: pendente → confirmada → pronta → entregue, ou cancelada em qualquer
 * etapa em aberto. Ao confirmar, aprontar ou cancelar, a API pede ao n8n para
 * avisar o cliente pelo WhatsApp (só quem já falou com o bot).
 * A lista se atualiza sozinha para mostrar os pedidos que chegam.
 */
document.addEventListener("DOMContentLoaded", function () {

    const INTERVALO_ATUALIZACAO = 20000;
    const ABERTOS = ["pendente", "confirmada", "pronta"];

    const STATUS = {
        pendente: { rotulo: "Pendente", icone: "clock" },
        confirmada: { rotulo: "Confirmada", icone: "check" },
        pronta: { rotulo: "Pronta", icone: "package-check" },
        entregue: { rotulo: "Entregue", icone: "handshake" },
        cancelada: { rotulo: "Cancelada", icone: "x" }
    };

    const ABAS = [
        { id: "abertas", rotulo: "Em aberto", vazio: "Nenhuma encomenda em aberto", filtro: e => ABERTOS.includes(e.status) },
        { id: "pendente", rotulo: "Pendentes", vazio: "Nenhuma encomenda aguardando confirmação" },
        { id: "confirmada", rotulo: "Confirmadas", vazio: "Nenhuma encomenda confirmada" },
        { id: "pronta", rotulo: "Prontas", vazio: "Nenhuma encomenda pronta para retirada" },
        { id: "entregue", rotulo: "Entregues", vazio: "Nenhuma encomenda entregue" },
        { id: "cancelada", rotulo: "Canceladas", vazio: "Nenhuma encomenda cancelada" },
        { id: "todas", rotulo: "Todas", vazio: "Nenhuma encomenda por aqui", filtro: () => true }
    ];

    /* Próximos passos de cada status: [novo status, texto do botão, estilo, ícone]. */
    const ACOES = {
        pendente: [["confirmada", "Confirmar", "primary", "check"], ["cancelada", "Cancelar", "danger", "x"]],
        confirmada: [["pronta", "Marcar como pronta", "primary", "package-check"], ["cancelada", "Cancelar", "danger", "x"]],
        pronta: [["entregue", "Entregue", "primary", "handshake"], ["cancelada", "Cancelar", "danger", "x"]]
    };

    const RESULTADO = {
        confirmada: "confirmada",
        pronta: "marcada como pronta",
        entregue: "marcada como entregue",
        cancelada: "cancelada"
    };

    const grid = document.getElementById("orders-grid");
    const tabs = document.getElementById("orders-tabs");
    const searchInput = document.getElementById("order-search");
    const refreshButton = document.getElementById("orders-refresh");
    const updatedLabel = document.getElementById("orders-updated");
    const emptyBox = document.getElementById("orders-empty");
    const emptyTitle = document.getElementById("orders-empty-title");
    const emptyText = document.getElementById("orders-empty-text");
    const toast = document.getElementById("orders-toast");

    let encomendas = [];
    let erroCarga = null;
    let abaAtual = "abertas";
    let carregando = false;
    let idsConhecidos = null;   // ids da primeira carga: o que vier depois é pedido novo
    const novas = new Set();

    function escapeHTML(valor) {
        return String(valor ?? "").replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c];
        });
    }

    function dinheiro(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }

    function formatarTelefone(telefone) {
        let d = String(telefone || "").replace(/\D/g, "");
        if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
        if (d.length < 10) return telefone || "";
        return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
    }

    /* A API manda a data no horário de Brasília, sem fuso: o navegador a lê como hora local. */
    function quando(texto) {
        const data = new Date(texto);
        if (Number.isNaN(data.getTime())) return "";
        const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        const hoje = new Date();
        const ontem = new Date();
        ontem.setDate(hoje.getDate() - 1);
        if (data.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`;
        if (data.toDateString() === ontem.toDateString()) return `Ontem, ${hora}`;
        return `${data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, ${hora}`;
    }

    function showToast(mensagem, duracao = 3500) {
        toast.textContent = mensagem;
        toast.classList.add("show");
        clearTimeout(showToast.timeout);
        showToast.timeout = setTimeout(function () {
            toast.classList.remove("show");
        }, duracao);
    }

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function filtroDaAba(aba) {
        return aba.filtro || (e => e.status === aba.id);
    }

    function encomendasVisiveis() {
        const aba = ABAS.find(a => a.id === abaAtual);
        const termo = searchInput.value.trim().toLowerCase();
        const digitos = termo.replace(/\D/g, "");

        return encomendas.filter(filtroDaAba(aba)).filter(function (e) {
            if (!termo) return true;
            if (termo.startsWith("#")) return String(e.id) === termo.slice(1).trim();   // "#12": só o número
            return String(e.cliente || "").toLowerCase().includes(termo) ||
                String(e.id) === termo ||
                (digitos.length >= 4 && String(e.telefone || "").replace(/\D/g, "").includes(digitos));
        });
    }

    function renderTabs() {
        tabs.innerHTML = ABAS.map(function (aba) {
            const total = encomendas.filter(filtroDaAba(aba)).length;
            const ativa = aba.id === abaAtual;
            return `
                <button type="button" role="tab" class="orders-tab ${ativa ? "active" : ""}"
                        data-aba="${aba.id}" aria-selected="${ativa}">
                    ${escapeHTML(aba.rotulo)}
                    <span class="orders-tab-count">${total}</span>
                </button>
            `;
        }).join("");
    }

    function renderCard(e) {
        const status = STATUS[e.status] || { rotulo: e.status, icone: "circle" };
        const acoes = (ACOES[e.status] || []).map(function ([novo, texto, estilo, icone]) {
            return `
                <button type="button" class="order-action ${estilo}" data-id="${e.id}" data-novo-status="${novo}">
                    <i data-lucide="${icone}"></i>${escapeHTML(texto)}
                </button>
            `;
        }).join("");

        const itens = (e.itens || []).map(function (item) {
            return `
                <li>
                    <span><b>${item.quantidade}x</b> ${escapeHTML(item.produto)}</span>
                    <span>${dinheiro(item.subtotal)}</span>
                </li>
            `;
        }).join("");

        const contato = [formatarTelefone(e.telefone), e.origem === "whatsapp" ? "via WhatsApp" : ""]
            .filter(Boolean).join(" · ");

        return `
            <article class="order-card status-${escapeHTML(e.status)} ${novas.has(e.id) ? "is-new" : ""}" data-order-id="${e.id}">
                <header class="order-card-head">
                    <div class="order-number">
                        <strong>#${e.id}</strong>
                        ${novas.has(e.id) ? '<span class="order-new-tag">Nova</span>' : ""}
                        <span class="order-time">${escapeHTML(quando(e.dataCriacao))}</span>
                    </div>
                    <span class="order-status ${escapeHTML(e.status)}">
                        <i data-lucide="${status.icone}"></i>${escapeHTML(status.rotulo)}
                    </span>
                </header>

                <div class="order-client">
                    <strong>${escapeHTML(e.cliente || "Cliente do WhatsApp")}</strong>
                    <span>${escapeHTML(contato)}</span>
                </div>

                <ul class="order-items">${itens}</ul>

                <div class="order-total">
                    <span>Total</span>
                    <strong>${dinheiro(e.total)}</strong>
                </div>

                ${e.retirada ? `<p class="order-meta"><i data-lucide="calendar-clock"></i>Retirada: ${escapeHTML(e.retirada)}</p>` : ""}
                ${e.observacao ? `<p class="order-meta"><i data-lucide="message-square-text"></i>${escapeHTML(e.observacao)}</p>` : ""}

                ${acoes ? `<div class="order-actions">${acoes}</div>` : ""}
            </article>
        `;
    }

    function render() {
        renderTabs();

        if (erroCarga) {
            grid.innerHTML = "";
            emptyTitle.textContent = "Não foi possível carregar as encomendas";
            emptyText.textContent = erroCarga;
            emptyBox.hidden = false;
            refreshIcons();
            return;
        }

        const lista = encomendasVisiveis();
        grid.innerHTML = lista.map(renderCard).join("");

        const aba = ABAS.find(a => a.id === abaAtual);
        emptyTitle.textContent = searchInput.value.trim() ? "Nenhuma encomenda encontrada" : aba.vazio;
        emptyText.textContent = searchInput.value.trim()
            ? "Tente buscar por outro nome, telefone ou número."
            : "Quando um cliente fizer um pedido pelo WhatsApp, ele aparece nesta tela.";
        emptyBox.hidden = lista.length > 0;

        refreshIcons();
    }

    function avisarMenu() {
        const pendentes = encomendas.filter(e => e.status === "pendente").length;
        document.dispatchEvent(new CustomEvent("omni:encomendas-pendentes", { detail: pendentes }));
    }

    async function carregar() {
        if (carregando) return;
        carregando = true;
        refreshButton.disabled = true;

        try {
            const dados = await OmniAPI.get("/encomendas/listar");
            encomendas = Array.isArray(dados) ? dados : [];
            erroCarga = null;

            const ids = encomendas.map(e => e.id);
            if (idsConhecidos) {
                const chegaram = encomendas.filter(e => !idsConhecidos.has(e.id));
                chegaram.forEach(e => novas.add(e.id));
                if (chegaram.length === 1) {
                    showToast(`Nova encomenda #${chegaram[0].id} de ${chegaram[0].cliente}!`, 5000);
                } else if (chegaram.length > 1) {
                    showToast(`${chegaram.length} encomendas novas chegaram pelo WhatsApp!`, 5000);
                }
            }
            idsConhecidos = new Set(ids);

            const agora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
            updatedLabel.textContent = `Atualizado às ${agora}`;
            avisarMenu();
        } catch (erro) {
            erroCarga = erro.message;
        } finally {
            carregando = false;
            refreshButton.disabled = false;
        }

        render();
    }

    async function mudarStatus(botao) {
        const id = Number(botao.dataset.id);
        const novo = botao.dataset.novoStatus;
        const encomenda = encomendas.find(e => e.id === id);

        if (!encomenda) return;

        if (novo === "cancelada" &&
            !window.confirm(`Cancelar a encomenda #${id} de ${encomenda.cliente}?`)) {
            return;
        }

        const card = botao.closest(".order-card");
        card.querySelectorAll(".order-action").forEach(b => { b.disabled = true; });

        try {
            const atualizada = await OmniAPI.put(`/encomendas/${id}/status`, { status: novo });
            novas.delete(id);
            const aviso = atualizada && atualizada.clienteAvisado
                ? " O cliente vai receber o aviso no WhatsApp."
                : "";
            showToast(`Encomenda #${id} ${RESULTADO[novo] || novo}.${aviso}`, aviso ? 5000 : 3500);
            await carregar();
        } catch (erro) {
            showToast(erro.message);
            card.querySelectorAll(".order-action").forEach(b => { b.disabled = false; });
        }
    }

    tabs.addEventListener("click", function (evento) {
        const botao = evento.target.closest("[data-aba]");
        if (!botao) return;
        abaAtual = botao.dataset.aba;
        render();
    });

    grid.addEventListener("click", function (evento) {
        const botao = evento.target.closest("[data-novo-status]");
        if (botao) mudarStatus(botao);
    });

    searchInput.addEventListener("input", render);
    refreshButton.addEventListener("click", carregar);

    setInterval(function () {
        if (document.visibilityState === "visible") {
            carregar();
        }
    }, INTERVALO_ATUALIZACAO);

    grid.innerHTML = '<p class="orders-loading">Carregando encomendas...</p>';
    renderTabs();
    refreshIcons();
    carregar();

});
