/*
 * Dashboard: indicadores da empresa logada, vindos de GET /dashboard/resumo.
 * Depende de js/api.js. As datas da API estão no horário de Brasília.
 */
document.addEventListener("DOMContentLoaded", function () {

    const INTERVALO_ATUALIZACAO = 60 * 1000;

    const erroCaixa = document.getElementById("dashboard-error");
    const erroMensagem = document.getElementById("dashboard-error-message");
    const botaoTentar = document.getElementById("dashboard-retry");
    const avisoEstoque = document.getElementById("stock-warning");
    const listaEstoque = document.getElementById("stock-list");
    const tabelaVendas = document.getElementById("sales-table");

    let carregando = false;
    let carregouAlgumaVez = false;

    const moeda = valor => Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    const numero = valor => Number(valor || 0).toLocaleString("pt-BR");

    /* "1 venda" / "3 vendas" */
    function plural(quantidade, singular, pluralTexto) {
        return `${numero(quantidade)} ${quantidade === 1 ? singular : pluralTexto}`;
    }

    function definirTexto(id, texto) {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = texto;
    }

    function saudar() {
        const sessao = OmniAPI.sessao() || {};
        const nome = sessao.nome || sessao.login;
        if (nome) {
            definirTexto("dashboard-greeting", `Olá, ${nome}. Veja o desempenho e a saúde do seu negócio hoje.`);
        }
    }

    /* "2026-12-05" -> número de dias desde 1970, sem depender do fuso do navegador. */
    function diaAbsoluto(dataIso) {
        const [ano, mes, dia] = dataIso.split("-").map(Number);
        return Math.round(Date.UTC(ano, mes - 1, dia) / 86400000);
    }

    /* Data por extenso de "hoje" (vinda da API): "sábado, 5 de dezembro de 2026". */
    function dataPorExtenso(dataIso) {
        const [ano, mes, dia] = dataIso.split("-").map(Number);
        return new Date(Date.UTC(ano, mes - 1, dia)).toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        });
    }

    /* "2026-12-05T14:32:10.123" -> "Hoje, 14:32", "Ontem, 09:05" ou "03/12, 18:40". */
    function dataHoraRelativa(dataHora, hojeIso) {
        if (!dataHora) return "—";

        const [data, horario = ""] = String(dataHora).split("T");
        const hora = horario.slice(0, 5);
        const [ano, mes, dia] = data.split("-");
        const diferenca = diaAbsoluto(hojeIso) - diaAbsoluto(data);

        if (diferenca === 0) return `Hoje, ${hora}`;
        if (diferenca === 1) return `Ontem, ${hora}`;

        const anoAtual = hojeIso.slice(0, 4);
        const dataCurta = ano === anoAtual ? `${dia}/${mes}` : `${dia}/${mes}/${ano}`;
        return `${dataCurta}, ${hora}`;
    }

    function mostrarErro(mensagem) {
        erroMensagem.textContent = carregouAlgumaVez
            ? `${mensagem} Os dados abaixo podem estar desatualizados.`
            : mensagem;
        erroCaixa.hidden = false;
    }

    function renderizarIndicadores(resumo) {
        const { vendas, produtos, clientes } = resumo;

        definirTexto("sales-today", plural(vendas.hoje_quantidade, "venda", "vendas"));
        definirTexto("sales-today-total", `${moeda(vendas.hoje_total)} faturados`);

        definirTexto("products-stock", plural(produtos.unidades, "unidade", "unidades"));
        definirTexto("products-registered", `em ${plural(produtos.cadastrados, "produto cadastrado", "produtos cadastrados")}`);

        definirTexto("customers-total", plural(clientes.cadastrados, "cliente", "clientes"));
        definirTexto("customers-debt", clientes.com_divida === 0
            ? "Nenhum com fiado em aberto"
            : `${numero(clientes.com_divida)} com fiado em aberto`);

        definirTexto("stock-alerts-total", plural(produtos.sem_estoque, "produto", "produtos"));

        definirTexto("alert-total", numero(produtos.sem_estoque));
        definirTexto("alert-label", produtos.sem_estoque === 1
            ? "produto está sem estoque"
            : "produtos estão sem estoque");
        avisoEstoque.hidden = produtos.sem_estoque === 0;
    }

    function renderizarResumo(resumo) {
        const { vendas, produtos, clientes } = resumo;
        const ultima = vendas.ultimas[0];

        definirTexto("summary-date", dataPorExtenso(resumo.hoje));
        definirTexto("summary-updated", "Atualizado às " + new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit"
        }));

        definirTexto("orders-today", numero(vendas.hoje_quantidade));
        definirTexto("revenue-today", moeda(vendas.hoje_total));
        definirTexto("average-ticket", vendas.hoje_quantidade > 0
            ? moeda(vendas.hoje_total / vendas.hoje_quantidade)
            : "—");
        definirTexto("last-order", ultima
            ? `#${ultima.id} · ${dataHoraRelativa(ultima.dataHora, resumo.hoje)}`
            : "Nenhuma venda ainda");
        definirTexto("registered-sales", numero(vendas.total_registradas));
        definirTexto("stock-value", moeda(produtos.valor_estoque));
        definirTexto("debt-total", moeda(clientes.fiado_total));
    }

    function mensagemNaLista(texto) {
        listaEstoque.innerHTML = "";
        const vazio = document.createElement("p");
        vazio.className = "dashboard-empty";
        vazio.textContent = texto;
        listaEstoque.appendChild(vazio);
    }

    function renderizarEstoque(produtos) {
        if (!produtos.length) {
            mensagemNaLista("Nenhum produto cadastrado.");
            return;
        }

        listaEstoque.innerHTML = "";

        produtos.forEach(function (produto) {
            const item = document.createElement("div");
            item.className = "stock-item";

            const informacoes = document.createElement("div");

            const nome = document.createElement("strong");
            nome.textContent = produto.produto;

            const codigo = document.createElement("p");
            codigo.textContent = produto.codigoBarra ? `Código: ${produto.codigoBarra}` : "Sem código de barras";

            informacoes.appendChild(nome);
            informacoes.appendChild(codigo);

            const status = document.createElement("span");
            if (produto.quantidade <= 0) {
                status.className = "status critical";
                status.textContent = "Esgotado";
            } else {
                status.className = "status neutral";
                status.textContent = `${numero(produto.quantidade)} un`;
            }

            item.appendChild(informacoes);
            item.appendChild(status);
            listaEstoque.appendChild(item);
        });
    }

    function mensagemNaTabela(texto) {
        tabelaVendas.innerHTML = "";

        const linha = document.createElement("tr");
        linha.className = "sales-empty";

        const celula = document.createElement("td");
        celula.colSpan = 3;
        celula.textContent = texto;

        linha.appendChild(celula);
        tabelaVendas.appendChild(linha);
    }

    function renderizarVendas(vendas, hojeIso) {
        if (!vendas.length) {
            mensagemNaTabela("Nenhuma venda registrada ainda.");
            return;
        }

        tabelaVendas.innerHTML = "";

        vendas.forEach(function (venda) {
            const linha = document.createElement("tr");

            [`#${venda.id}`, dataHoraRelativa(venda.dataHora, hojeIso), moeda(venda.valor)]
                .forEach(function (texto) {
                    const celula = document.createElement("td");
                    celula.textContent = texto;
                    linha.appendChild(celula);
                });

            tabelaVendas.appendChild(linha);
        });
    }

    async function carregar() {
        if (carregando) return;
        carregando = true;
        botaoTentar.disabled = true;

        try {
            const resumo = await OmniAPI.get("/dashboard/resumo");

            renderizarIndicadores(resumo);
            renderizarResumo(resumo);
            renderizarEstoque(resumo.produtos.menor_estoque);
            renderizarVendas(resumo.vendas.ultimas, resumo.hoje);

            erroCaixa.hidden = true;
            carregouAlgumaVez = true;
        } catch (erro) {
            mostrarErro(erro.message || "Não foi possível carregar o resumo.");

            if (!carregouAlgumaVez) {
                mensagemNaLista("Não foi possível carregar os produtos.");
                mensagemNaTabela("Não foi possível carregar as vendas.");
                definirTexto("summary-updated", "Sem dados");
            }
        } finally {
            carregando = false;
            botaoTentar.disabled = false;
        }
    }

    botaoTentar.addEventListener("click", carregar);

    saudar();
    carregar();

    /* Mantém os números em dia enquanto a aba está aberta e visível. */
    setInterval(function () {
        if (!document.hidden) carregar();
    }, INTERVALO_ATUALIZACAO);

    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) carregar();
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }

});
