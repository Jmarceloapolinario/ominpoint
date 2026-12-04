const produtos = [

    {
        id: 1,
        nome: "Cerveja Heineken Long Neck 330ml",
        sku: "789100010",
        preco: 8.50,
        estoque: 45
    },

    {
        id: 2,
        nome: "Refrigerante Coca-Cola Lata 350ml",
        sku: "789100012",
        preco: 4.50,
        estoque: 120
    },

    {
        id: 3,
        nome: "Arroz Integral Camil 1kg",
        sku: "789100015",
        preco: 7.90,
        estoque: 18
    },

    {
        id: 4,
        nome: "Leite Condensado Moça Lata",
        sku: "789100018",
        preco: 9.20,
        estoque: 60
    },

    {
        id: 5,
        nome: "Biscoito Oreo Recheado 90g",
        sku: "789100022",
        preco: 3.80,
        estoque: 80
    },

    {
        id: 6,
        nome: "Chocolate Barra Milka 100g",
        sku: "789100025",
        preco: 14.90,
        estoque: 32
    }

];

let carrinho = [

    {
        produtoId: 1,
        quantidade: 6
    },

    {
        produtoId: 2,
        quantidade: 2
    },

    {
        produtoId: 6,
        quantidade: 1
    }

];

const elementos = {

    grade: document.getElementById("product-grid"),

    busca: document.getElementById("product-search"),

    contadorProdutos: document.getElementById("product-count"),

    itensCarrinho: document.getElementById("cart-items"),

    contadorCarrinho: document.getElementById("cart-count"),

    subtotal: document.getElementById("subtotal"),

    desconto: document.getElementById("discount"),

    total: document.getElementById("total"),

    cliente: document.getElementById("customer-select"),

    toast: document.getElementById("toast")

};


const moeda = valor => {

    return Number(valor).toLocaleString("pt-BR", {

        style: "currency",

        currency: "BRL"

    });

};


function mostrarToast(mensagem) {

    elementos.toast.textContent = mensagem;

    elementos.toast.classList.add("show");

    clearTimeout(mostrarToast.timer);

    mostrarToast.timer = setTimeout(() => {

        elementos.toast.classList.remove("show");

    }, 2600);

}


function renderizarProdutos(filtro = "") {

    const termo = filtro.trim().toLocaleLowerCase("pt-BR");

    const filtrados = produtos.filter(produto =>

        produto.nome.toLocaleLowerCase("pt-BR").includes(termo) ||

        produto.sku.includes(termo)

    );


    elementos.contadorProdutos.textContent =

        `${filtrados.length} ${filtrados.length === 1 ? "produto" : "produtos"}`;


    elementos.grade.innerHTML = "";


    if (!filtrados.length) {

        elementos.grade.innerHTML = `

            <div class="empty-cart">

                <i data-lucide="search-x"></i>

                <strong>Nenhum produto encontrado</strong>

                <span>
                    Tente pesquisar por outro nome ou código.
                </span>

            </div>

        `;

    }


    else {

        filtrados.forEach(produto => {

            const card = document.createElement("article");

            card.className = "product-card";


            card.innerHTML = `

                <div class="product-image">

                    <i data-lucide="image"></i>

                </div>


                <div class="product-name"></div>


                <div class="product-sku">
                    SKU: ${produto.sku}
                </div>


                <div class="product-bottom">

                    <div>

                        <div class="product-price">
                            ${moeda(produto.preco)}
                        </div>

                        <div class="product-stock">
                            ${produto.estoque} un disp.
                        </div>

                    </div>


                    <button
                        class="add-button"
                        type="button"
                        aria-label="Adicionar ${produto.nome}"
                        data-add="${produto.id}"
                    >

                        <i data-lucide="plus"></i>

                    </button>

                </div>

            `;


            card.querySelector(".product-name").textContent = produto.nome;

            elementos.grade.appendChild(card);

        });

    }


    criarIcones();

}

function adicionarProduto(id) {

    const produto = produtos.find(item => item.id === id);


    if (!produto || produto.estoque <= 0) {

        mostrarToast("Produto indisponível no estoque demonstrativo.");

        return;

    }


    const item = carrinho.find(item => item.produtoId === id);

    const quantidadeAtual = item ? item.quantidade : 0;


    if (quantidadeAtual >= produto.estoque) {

        mostrarToast("Quantidade solicitada maior que o estoque disponível.");

        return;

    }


    if (item) {

        item.quantidade++;

    }

    else {

        carrinho.push({

            produtoId: id,

            quantidade: 1

        });

    }


    renderizarCarrinho();

    mostrarToast("Produto adicionado ao carrinho.");

}


function alterarQuantidade(id, variacao) {

    const item = carrinho.find(item => item.produtoId === id);

    const produto = produtos.find(item => item.id === id);


    if (!item || !produto) {
        return;
    }


    const novaQuantidade = item.quantidade + variacao;


    if (novaQuantidade <= 0) {

        carrinho = carrinho.filter(item => item.produtoId !== id);

    }

    else if (novaQuantidade <= produto.estoque) {

        item.quantidade = novaQuantidade;

    }

    else {

        mostrarToast("Estoque insuficiente para essa quantidade.");

    }


    renderizarCarrinho();

}


function removerProduto(id) {

    carrinho = carrinho.filter(item => item.produtoId !== id);

    renderizarCarrinho();

    mostrarToast("Produto removido do carrinho.");

}

function obterTotais() {

    const subtotal = carrinho.reduce((soma, item) => {

        const produto = produtos.find(p => p.id === item.produtoId);

        return soma + (produto ? produto.preco * item.quantidade : 0);

    }, 0);


    const descontoInformado = Math.max(

        0,

        Number(elementos.desconto.value) || 0

    );


    const desconto = Math.min(descontoInformado, subtotal);


    return {

        subtotal,

        desconto,

        total: subtotal - desconto

    };

}

function renderizarCarrinho() {

    elementos.itensCarrinho.innerHTML = "";


    const quantidadeTotal = carrinho.reduce(

        (soma, item) => soma + item.quantidade,

        0

    );


    elementos.contadorCarrinho.textContent =

        `${quantidadeTotal} ${quantidadeTotal === 1 ? "item" : "itens"}`;


    if (!carrinho.length) {

        elementos.itensCarrinho.innerHTML = `

            <div class="empty-cart">

                <i data-lucide="shopping-basket"></i>

                <strong>Seu carrinho está vazio</strong>

                <span>
                    Adicione produtos do catálogo para começar.
                </span>

            </div>

        `;

    }


    else {

        carrinho.forEach(item => {

            const produto = produtos.find(p => p.id === item.produtoId);


            if (!produto) {
                return;
            }


            const linha = document.createElement("article");

            linha.className = "cart-item";


            linha.innerHTML = `

                <div class="cart-item-name"></div>


                <button
                    class="remove-button"
                    type="button"
                    aria-label="Remover produto"
                    data-remove="${produto.id}"
                >

                    <i data-lucide="trash-2"></i>

                </button>


                <div class="cart-item-bottom">

                    <div class="quantity-control">

                        <button
                            type="button"
                            aria-label="Diminuir quantidade"
                            data-minus="${produto.id}"
                        >

                            <i data-lucide="minus"></i>

                        </button>


                        <span>${item.quantidade}</span>


                        <button
                            type="button"
                            aria-label="Aumentar quantidade"
                            data-plus="${produto.id}"
                        >

                            <i data-lucide="plus"></i>

                        </button>

                    </div>


                    <span class="cart-unit-price">
                        x ${moeda(produto.preco)}
                    </span>


                    <strong class="cart-line-total">
                        ${moeda(produto.preco * item.quantidade)}
                    </strong>

                </div>

            `;


            linha.querySelector(".cart-item-name").textContent = produto.nome;

            elementos.itensCarrinho.appendChild(linha);

        });

    }



    const totais = obterTotais();


    elementos.subtotal.textContent = moeda(totais.subtotal);

    elementos.total.textContent = moeda(totais.total);


    criarIcones();

}


function finalizarVenda() {

    if (!carrinho.length) {

        mostrarToast("Adicione pelo menos um produto antes de finalizar.");

        return;

    }


    const totais = obterTotais();

    const cliente = elementos.cliente.value ||

        "Consumidor não identificado";


    const confirmar = window.confirm(

        `Finalizar venda demonstrativa?

Cliente: ${cliente}

Total: ${moeda(totais.total)}

Nenhum dado será enviado ao backend nesta etapa.`

    );


    if (confirmar) {

        mostrarToast(
            "Venda demonstrativa finalizada. Nenhum dado foi enviado à API."
        );


        carrinho = [];

        elementos.desconto.value = "0.00";

        elementos.cliente.value = "";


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

        elementos.desconto.value = "0.00";

        elementos.cliente.value = "";


        renderizarCarrinho();

        mostrarToast("Venda cancelada.");

    }

}


function criarIcones() {

    if (window.lucide) {

        window.lucide.createIcons();

    }

}


elementos.grade.addEventListener("click", evento => {

    const botao = evento.target.closest("[data-add]");


    if (botao) {

        adicionarProduto(Number(botao.dataset.add));

    }

});


elementos.itensCarrinho.addEventListener("click", evento => {

    const mais = evento.target.closest("[data-plus]");

    const menos = evento.target.closest("[data-minus]");

    const remover = evento.target.closest("[data-remove]");


    if (mais) {

        alterarQuantidade(Number(mais.dataset.plus), 1);

    }


    if (menos) {

        alterarQuantidade(Number(menos.dataset.minus), -1);

    }


    if (remover) {

        removerProduto(Number(remover.dataset.remove));

    }

});


elementos.busca.addEventListener("input", () => {

    renderizarProdutos(elementos.busca.value);

});



elementos.desconto.addEventListener("input", renderizarCarrinho);



document.getElementById("finish-sale").addEventListener(
    "click",
    finalizarVenda
);



document.getElementById("cancel-sale").addEventListener(
    "click",
    cancelarVenda
);


document.addEventListener("keydown", evento => {


    if (evento.key === "F10") {

        evento.preventDefault();

        finalizarVenda();

    }



    if (
        evento.key === "/" &&
        document.activeElement !== elementos.busca
    ) {

        evento.preventDefault();

        elementos.busca.focus();

    }

});



document.addEventListener("DOMContentLoaded", () => {

    renderizarProdutos();

    renderizarCarrinho();

    criarIcones();

});
