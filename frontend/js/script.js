document.addEventListener("DOMContentLoaded", function () {

    if (window.lucide) {
        lucide.createIcons();
    }

    console.log("Dashboard Omni Point carregado.");

});


function atualizarElemento(id, valor) {

    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }

}


function atualizarIndicadores(dados) {

    if (!dados) {
        console.error("Dados dos indicadores não informados.");
        return;
    }

    atualizarElemento(
        "sales-today",
        dados.vendas_hoje + " pedidos"
    );

    atualizarElemento(
        "products-stock",
        dados.produtos_estoque + " itens"
    );

    atualizarElemento(
        "customers-total",
        Number(dados.clientes_cadastrados).toLocaleString("pt-BR") +
        " clientes"
    );

    atualizarElemento(
        "stock-alerts-total",
        dados.alertas_estoque + " produtos"
    );

    atualizarElemento(
        "alert-total",
        dados.alertas_estoque
    );

    atualizarElemento(
        "orders-today",
        dados.vendas_hoje
    );

    atualizarElemento(
        "registered-sales",
        dados.vendas_registradas
    );

    atualizarElemento(
        "last-order",
        dados.ultimo_pedido
    );

}


function atualizarAlertas(produtos) {

    const lista = document.getElementById("stock-list");

    if (!lista) {
        console.error("Lista de estoque não encontrada.");
        return;
    }

    if (!Array.isArray(produtos)) {
        console.error("Os produtos precisam estar em um array.");
        return;
    }

    lista.innerHTML = "";

    produtos.forEach(function (produto) {

        const item = document.createElement("div");
        item.className = "stock-item";

        const informacoes = document.createElement("div");

        const nome = document.createElement("strong");
        nome.textContent = produto.nome;

        const quantidade = document.createElement("p");

        quantidade.textContent =
            "Quantidade baixa: " + produto.quantidade + " un";

        informacoes.appendChild(nome);
        informacoes.appendChild(quantidade);


        const status = document.createElement("span");

        if (produto.quantidade <= 3) {

            status.className = "status critical";
            status.textContent = "Crítico";

        } else {

            status.className = "status low";
            status.textContent = "Baixo";

        }


        item.appendChild(informacoes);
        item.appendChild(status);

        lista.appendChild(item);

    });

    atualizarElemento("alert-total", produtos.length);

    atualizarElemento(
        "stock-alerts-total",
        produtos.length + " produtos"
    );

}


function atualizarVendas(vendas) {

    const tabela = document.getElementById("sales-table");

    if (!tabela) {
        console.error("Tabela de vendas não encontrada.");
        return;
    }

    if (!Array.isArray(vendas)) {
        console.error("As vendas precisam estar em um array.");
        return;
    }

    tabela.innerHTML = "";

    vendas.forEach(function (venda) {

        const linha = document.createElement("tr");


        const id = document.createElement("td");
        id.textContent = venda.id;


        const cliente = document.createElement("td");
        cliente.textContent = venda.cliente;


        const data = document.createElement("td");
        data.textContent = venda.data;


        const total = document.createElement("td");

        total.textContent = Number(venda.total).toLocaleString(
            "pt-BR",
            {
                style: "currency",
                currency: "BRL"
            }
        );


        linha.appendChild(id);
        linha.appendChild(cliente);
        linha.appendChild(data);
        linha.appendChild(total);

        tabela.appendChild(linha);

    });

}


function testarAtualizacao() {

    const indicadores = {

        vendas_hoje: 25,
        produtos_estoque: 480,
        clientes_cadastrados: 1205,
        alertas_estoque: 2,
        vendas_registradas: 25,
        ultimo_pedido: "#10943"

    };


    const produtos = [

        {
            nome: "Leite Integral Piracanjuba 1L",
            quantidade: 2
        },

        {
            nome: "Arroz Prato Fino 5kg",
            quantidade: 5
        }

    ];


    const vendas = [

        {
            id: "#10943",
            cliente: "Maria Souza",
            data: "Hoje, 15:20",
            total: 85.90
        },

        {
            id: "#10942",
            cliente: "Anônimo (Consumidor)",
            data: "Hoje, 14:32",
            total: 42.90
        }

    ];


    atualizarIndicadores(indicadores);

    atualizarAlertas(produtos);

    atualizarVendas(vendas);

}
