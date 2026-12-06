/*
 * Frente de caixa (PDV), ligada à API:
 *   GET  /pdv/produtos     catálogo do caixa logado
 *   POST /pdv/venda        registra a venda e baixa o estoque (token de caixa)
 *
 * Só o perfil Caixa registra vendas. Empresa e admin abrem a tela em modo
 * consulta: o catálogo vem de /estoque/listar e o botão de finalizar fica
 * desabilitado.
 *
 * Os produtos são identificados pelo código de barras, que é o que a API
 * recebe na venda. O total exibido é uma prévia; o valor gravado é o que o
 * servidor calcula e devolve.
 */
document.addEventListener("DOMContentLoaded", () => {

    const podeVender = OmniAPI.perfil() === "caixa";

    let produtos = [];
    let carrinho = [];
    let enviando = false;

    const elementos = {
        grade: document.getElementById("product-grid"),
        busca: document.getElementById("product-search"),
        contadorProdutos: document.getElementById("product-count"),
        itensCarrinho: document.getElementById("cart-items"),
        contadorCarrinho: document.getElementById("cart-count"),
        total: document.getElementById("total"),
        aviso: document.getElementById("pdv-notice"),
        finalizar: document.getElementById("finish-sale"),
        cancelar: document.getElementById("cancel-sale"),
        toast: document.getElementById("toast")
    };

    const moeda = valor => Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    const escapeHTML = valor => String(valor).replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);

    function mostrarToast(mensagem) {
        elementos.toast.textContent = mensagem;
        elementos.toast.classList.add("show");
        clearTimeout(mostrarToast.timer);
        mostrarToast.timer = setTimeout(() => {
            elementos.toast.classList.remove("show");
        }, 3200);
    }

    function criarIcones() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    const doApi = item => ({
        id: item.id,
        nome: item.produto || "",
        codigo: item.codigoBarra || "",
        preco: Number(item.preco) || 0,
        estoque: Number(item.quantidade) || 0
    });

    const buscarProduto = codigo => produtos.find(produto => produto.codigo === codigo);

    function estadoVazio(icone, titulo, texto) {
        return `
            <div class="empty-cart">
                <i data-lucide="${icone}"></i>
                <strong>${escapeHTML(titulo)}</strong>
                <span>${escapeHTML(texto)}</span>
            </div>
        `;
    }

    /* ---------- Catálogo ---------- */

    function renderizarProdutos() {
        const termo = elementos.busca.value.trim().toLocaleLowerCase("pt-BR");

        const filtrados = produtos.filter(produto =>
            produto.nome.toLocaleLowerCase("pt-BR").includes(termo) ||
            produto.codigo.toLocaleLowerCase("pt-BR").includes(termo)
        );

        elementos.contadorProdutos.textContent =
            `${filtrados.length} ${filtrados.length === 1 ? "produto" : "produtos"}`;

        if (!filtrados.length) {
            elementos.grade.innerHTML = produtos.length
                ? estadoVazio("search-x", "Nenhum produto encontrado", "Tente pesquisar por outro nome ou código.")
                : estadoVazio("package-open", "Nenhum produto cadastrado", "Cadastre produtos na tela de Estoque.");
            criarIcones();
            return;
        }

        elementos.grade.innerHTML = "";

        filtrados.forEach(produto => {
            const semCodigo = !produto.codigo;
            const esgotado = produto.estoque <= 0;
            const indisponivel = semCodigo || esgotado;

            let situacao = `${produto.estoque} un disp.`;
            if (esgotado) situacao = "Esgotado";
            if (semCodigo) situacao = "Sem código de barras";

            const card = document.createElement("article");
            card.className = indisponivel ? "product-card unavailable" : "product-card";

            card.innerHTML = `
                <div class="product-image">
                    <i data-lucide="image"></i>
                </div>

                <div class="product-name"></div>

                <div class="product-sku">
                    Cód.: ${semCodigo ? "—" : escapeHTML(produto.codigo)}
                </div>

                <div class="product-bottom">
                    <div>
                        <div class="product-price">${moeda(produto.preco)}</div>
                        <div class="product-stock ${indisponivel ? "out" : ""}">${escapeHTML(situacao)}</div>
                    </div>

                    <button
                        class="add-button"
                        type="button"
                        aria-label="Adicionar ${escapeHTML(produto.nome)}"
                        data-add="${escapeHTML(produto.codigo)}"
                        ${indisponivel || !podeVender ? "disabled" : ""}
                    >
                        <i data-lucide="plus"></i>
                    </button>
                </div>
            `;

            card.querySelector(".product-name").textContent = produto.nome;
            elementos.grade.appendChild(card);
        });

        criarIcones();
    }

    /*
     * Depois de recarregar o catálogo, ajusta o carrinho ao estoque atual:
     * tira itens que sumiram ou esgotaram e reduz quantidades acima do disponível.
     */
    function ajustarCarrinhoAoEstoque() {
        let ajustou = false;

        carrinho = carrinho.filter(item => {
            const produto = buscarProduto(item.codigo);

            if (!produto || produto.estoque <= 0) {
                ajustou = true;
                return false;
            }

            if (item.quantidade > produto.estoque) {
                item.quantidade = produto.estoque;
                ajustou = true;
            }

            return true;
        });

        return ajustou;
    }

    async function carregarProdutos() {
        const rota = podeVender ? "/pdv/produtos?limit=1000" : "/estoque/listar?limit=1000";

        try {
            const dados = await OmniAPI.get(rota);
            produtos = (Array.isArray(dados) ? dados : []).map(doApi);
        } catch (erro) {
            produtos = [];
            elementos.contadorProdutos.textContent = "";
            elementos.grade.innerHTML = estadoVazio("wifi-off", "Não foi possível carregar os produtos", erro.message);
            criarIcones();
            return false;
        }

        renderizarProdutos();
        return ajustarCarrinhoAoEstoque();
    }

    /* ---------- Carrinho ---------- */

    function adicionarProduto(codigo) {
        if (!podeVender) {
            mostrarToast("Entre com um login de Caixa para registrar vendas.");
            return;
        }

        const produto = buscarProduto(codigo);

        if (!produto || !produto.codigo || produto.estoque <= 0) {
            mostrarToast("Produto indisponível no estoque.");
            return;
        }

        const item = carrinho.find(item => item.codigo === codigo);
        const quantidadeAtual = item ? item.quantidade : 0;

        if (quantidadeAtual >= produto.estoque) {
            mostrarToast("Quantidade solicitada maior que o estoque disponível.");
            return;
        }

        if (item) {
            item.quantidade++;
        } else {
            carrinho.push({ codigo: codigo, quantidade: 1 });
        }

        renderizarCarrinho();
        mostrarToast(`${produto.nome} adicionado ao carrinho.`);
    }

    function alterarQuantidade(codigo, variacao) {
        const item = carrinho.find(item => item.codigo === codigo);
        const produto = buscarProduto(codigo);

        if (!item || !produto) {
            return;
        }

        const novaQuantidade = item.quantidade + variacao;

        if (novaQuantidade <= 0) {
            carrinho = carrinho.filter(item => item.codigo !== codigo);
        } else if (novaQuantidade <= produto.estoque) {
            item.quantidade = novaQuantidade;
        } else {
            mostrarToast("Estoque insuficiente para essa quantidade.");
        }

        renderizarCarrinho();
    }

    function removerProduto(codigo) {
        carrinho = carrinho.filter(item => item.codigo !== codigo);
        renderizarCarrinho();
        mostrarToast("Produto removido do carrinho.");
    }

    const calcularTotal = () => carrinho.reduce((soma, item) => {
        const produto = buscarProduto(item.codigo);
        return soma + (produto ? produto.preco * item.quantidade : 0);
    }, 0);

    function renderizarCarrinho() {
        const quantidadeTotal = carrinho.reduce((soma, item) => soma + item.quantidade, 0);

        elementos.contadorCarrinho.textContent =
            `${quantidadeTotal} ${quantidadeTotal === 1 ? "item" : "itens"}`;

        if (!carrinho.length) {
            elementos.itensCarrinho.innerHTML = estadoVazio(
                "shopping-basket",
                "Seu carrinho está vazio",
                podeVender ? "Adicione produtos do catálogo para começar." : "Modo consulta: vendas só pelo login de Caixa."
            );
        } else {
            elementos.itensCarrinho.innerHTML = "";

            carrinho.forEach(item => {
                const produto = buscarProduto(item.codigo);

                if (!produto) {
                    return;
                }

                const codigo = escapeHTML(produto.codigo);
                const linha = document.createElement("article");
                linha.className = "cart-item";

                linha.innerHTML = `
                    <div class="cart-item-name"></div>

                    <button class="remove-button" type="button" aria-label="Remover produto" data-remove="${codigo}">
                        <i data-lucide="trash-2"></i>
                    </button>

                    <div class="cart-item-bottom">
                        <div class="quantity-control">
                            <button type="button" aria-label="Diminuir quantidade" data-minus="${codigo}">
                                <i data-lucide="minus"></i>
                            </button>

                            <span>${item.quantidade}</span>

                            <button type="button" aria-label="Aumentar quantidade" data-plus="${codigo}">
                                <i data-lucide="plus"></i>
                            </button>
                        </div>

                        <span class="cart-unit-price">x ${moeda(produto.preco)}</span>

                        <strong class="cart-line-total">${moeda(produto.preco * item.quantidade)}</strong>
                    </div>
                `;

                linha.querySelector(".cart-item-name").textContent = produto.nome;
                elementos.itensCarrinho.appendChild(linha);
            });
        }

        elementos.total.textContent = moeda(calcularTotal());
        elementos.finalizar.disabled = !podeVender || enviando || !carrinho.length;
        criarIcones();
    }

    /* ---------- Venda ---------- */

    async function finalizarVenda() {
        if (!podeVender || enviando) {
            return;
        }

        if (!carrinho.length) {
            mostrarToast("Adicione pelo menos um produto antes de finalizar.");
            return;
        }

        const quantidadeTotal = carrinho.reduce((soma, item) => soma + item.quantidade, 0);

        const confirmar = window.confirm(
            `Finalizar venda?\n\nItens: ${quantidadeTotal}\nTotal: ${moeda(calcularTotal())}`
        );

        if (!confirmar) {
            return;
        }

        enviando = true;
        elementos.finalizar.classList.add("loading");
        renderizarCarrinho();

        try {
            const resposta = await OmniAPI.post("/pdv/venda", {
                itens: carrinho.map(item => ({
                    codigoBarra: item.codigo,
                    quantidade: item.quantidade
                }))
            });

            carrinho = [];
            const numero = resposta && resposta.venda_id ? ` #${resposta.venda_id}` : "";
            const total = resposta && resposta.total !== undefined ? ` · ${moeda(resposta.total)}` : "";
            mostrarToast(`Venda${numero} registrada${total}`);
            await carregarProdutos();

        } catch (erro) {
            const ajustou = await carregarProdutos();
            mostrarToast(ajustou
                ? `${erro.message} O carrinho foi ajustado ao estoque atual.`
                : erro.message);
        } finally {
            enviando = false;
            elementos.finalizar.classList.remove("loading");
            renderizarCarrinho();
        }
    }

    function cancelarVenda() {
        if (!carrinho.length) {
            mostrarToast("O carrinho já está vazio.");
            return;
        }

        if (window.confirm("Deseja cancelar esta venda e limpar o carrinho?")) {
            carrinho = [];
            renderizarCarrinho();
            mostrarToast("Venda cancelada.");
        }
    }

    /* ---------- Eventos ---------- */

    elementos.grade.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-add]");

        if (botao && !botao.disabled) {
            adicionarProduto(botao.dataset.add);
        }
    });

    elementos.itensCarrinho.addEventListener("click", evento => {
        const mais = evento.target.closest("[data-plus]");
        const menos = evento.target.closest("[data-minus]");
        const remover = evento.target.closest("[data-remove]");

        if (mais) alterarQuantidade(mais.dataset.plus, 1);
        if (menos) alterarQuantidade(menos.dataset.minus, -1);
        if (remover) removerProduto(remover.dataset.remove);
    });

    elementos.busca.addEventListener("input", renderizarProdutos);

    /* Leitor de código de barras: digita o código e envia Enter. */
    elementos.busca.addEventListener("keydown", evento => {
        if (evento.key !== "Enter") {
            return;
        }

        evento.preventDefault();
        const codigo = elementos.busca.value.trim();

        if (!codigo) {
            return;
        }

        if (buscarProduto(codigo)) {
            adicionarProduto(codigo);
            elementos.busca.value = "";
            renderizarProdutos();
        } else {
            mostrarToast(`Nenhum produto com o código ${codigo}.`);
        }
    });

    elementos.finalizar.addEventListener("click", finalizarVenda);
    elementos.cancelar.addEventListener("click", cancelarVenda);

    document.addEventListener("keydown", evento => {
        if (evento.key === "F10") {
            evento.preventDefault();
            finalizarVenda();
        }

        if (evento.key === "/" && document.activeElement !== elementos.busca) {
            evento.preventDefault();
            elementos.busca.focus();
        }
    });

    /* ---------- Início ---------- */

    if (!podeVender) {
        elementos.aviso.textContent =
            "Modo consulta: você está logado como gestão. Para registrar vendas, entre com um login de Caixa.";
        elementos.aviso.hidden = false;
    }

    renderizarCarrinho();
    carregarProdutos().then(renderizarCarrinho);

});
