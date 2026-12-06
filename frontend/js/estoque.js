/*
 * Tela de estoque, ligada à API:
 *   GET    /estoque/listar
 *   POST   /estoque/cadastrar
 *   PUT    /estoque/alterar/{codigoBarra}
 *   DELETE /estoque/deletar/{codigoBarra}
 *
 * O código de barras identifica o produto nas rotas de alteração e exclusão,
 * e a API não permite trocá-lo. No cadastro, a API soma a quantidade quando o
 * código já existe; a tela bloqueia esse caso para evitar somas acidentais.
 */
document.addEventListener("DOMContentLoaded", function () {

    const LIMITE_LISTAGEM = 1000;

    const tableBody = document.getElementById("stock-table-body");
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");
    const emptyMessage = document.getElementById("stock-empty");
    const emptyTitle = document.getElementById("stock-empty-title");
    const emptyText = document.getElementById("stock-empty-text");
    const resultCount = document.getElementById("stock-result-count");

    const modal = document.getElementById("product-modal");
    const modalTitle = document.getElementById("modal-title");
    const productForm = document.getElementById("product-form");
    const saveButton = document.getElementById("save-product");

    const originalCodeInput = document.getElementById("product-original-code");
    const nameInput = document.getElementById("product-name");
    const codeInput = document.getElementById("product-code");
    const codeHint = document.getElementById("product-code-hint");
    const quantityInput = document.getElementById("product-quantity");
    const priceInput = document.getElementById("product-price");

    const openModalButton = document.getElementById("open-product-modal");
    const closeModalButton = document.getElementById("close-product-modal");
    const cancelModalButton = document.getElementById("cancel-product");

    const exportButton = document.getElementById("export-stock");
    const toast = document.getElementById("stock-toast");

    let products = [];
    let loadError = null;

    function fromApi(item) {
        return {
            id: item.id,
            name: item.produto || "",
            code: item.codigoBarra || "",
            quantity: Number(item.quantidade) || 0,
            price: Number(item.preco) || 0
        };
    }

    function toApi(product) {
        return {
            codigoBarra: product.code,
            produto: product.name,
            quantidade: product.quantity,
            preco: product.price
        };
    }

    function productPath(action, code) {
        return `/estoque/${action}/${encodeURIComponent(code)}`;
    }

    function formatCurrency(value) {
        return Number(value).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function getProductStatus(product) {

        if (product.quantity <= 0) {
            return {
                label: "Sem estoque",
                className: "out"
            };
        }

        return {
            label: "Em estoque",
            className: "available"
        };
    }

    function showToast(message) {

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(showToast.timeout);

        showToast.timeout = setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);
    }

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function updateSummary() {

        const available = products.filter(function (product) {
            return getProductStatus(product).className === "available";
        }).length;

        const totalValue = products.reduce(function (sum, product) {
            return sum + Math.max(product.quantity, 0) * product.price;
        }, 0);

        document.getElementById("total-products").textContent = products.length;
        document.getElementById("available-products").textContent = available;
        document.getElementById("out-products").textContent = products.length - available;
        document.getElementById("stock-value").textContent = formatCurrency(totalValue);
    }

    function showTableMessage(message) {
        tableBody.innerHTML = `
            <tr class="stock-loading">
                <td colspan="6">${escapeHTML(message)}</td>
            </tr>
        `;
        emptyMessage.hidden = true;
    }

    function renderProducts() {

        if (loadError) {
            tableBody.innerHTML = "";
            emptyTitle.textContent = "Não foi possível carregar o estoque";
            emptyText.textContent = loadError;
            emptyMessage.hidden = false;
            resultCount.textContent = "";
            refreshIcons();
            return;
        }

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedFilter = filterSelect.value;

        const filteredProducts = products.filter(function (product) {

            const matchesSearch =
                product.name.toLowerCase().includes(searchTerm) ||
                product.code.toLowerCase().includes(searchTerm);

            const status = getProductStatus(product).className;

            const matchesFilter =
                selectedFilter === "todos" ||
                (selectedFilter === "disponivel" && status === "available") ||
                (selectedFilter === "esgotado" && status === "out");

            return matchesSearch && matchesFilter;
        });

        tableBody.innerHTML = "";

        filteredProducts.forEach(function (product) {

            const status = getProductStatus(product);
            const initial = escapeHTML(product.name.charAt(0).toUpperCase());
            const hasCode = Boolean(product.code);
            const disabled = hasCode ? "" : "disabled";
            const noCodeTitle = "Produto sem código de barras não pode ser alterado pela API";

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="product-cell">
                        <div class="product-initial">${initial}</div>

                        <div class="product-cell-info">
                            <strong>${escapeHTML(product.name)}</strong>
                            <span>ID ${product.id}</span>
                        </div>
                    </div>
                </td>

                <td>${hasCode ? escapeHTML(product.code) : "—"}</td>

                <td>
                    <span class="stock-quantity">${product.quantity} un.</span>
                </td>

                <td>${formatCurrency(product.price)}</td>

                <td>
                    <span class="stock-status ${status.className}">
                        ${status.label}
                    </span>
                </td>

                <td>
                    <div class="stock-actions">
                        <button
                            type="button"
                            class="stock-action-button"
                            data-action="edit"
                            data-code="${escapeHTML(product.code)}"
                            title="${hasCode ? "Editar produto" : noCodeTitle}"
                            aria-label="Editar ${escapeHTML(product.name)}"
                            ${disabled}
                        >
                            <i data-lucide="pencil"></i>
                        </button>

                        <button
                            type="button"
                            class="stock-action-button danger"
                            data-action="delete"
                            data-code="${escapeHTML(product.code)}"
                            title="${hasCode ? "Excluir produto" : noCodeTitle}"
                            aria-label="Excluir ${escapeHTML(product.name)}"
                            ${disabled}
                        >
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyTitle.textContent = products.length
            ? "Nenhum produto encontrado"
            : "Nenhum produto cadastrado";
        emptyText.textContent = products.length
            ? "Tente alterar a pesquisa ou o filtro selecionado."
            : "Clique em \"Novo produto\" para cadastrar o primeiro.";
        emptyMessage.hidden = filteredProducts.length > 0;

        resultCount.textContent =
            filteredProducts.length === 1
                ? "Exibindo 1 produto"
                : `Exibindo ${filteredProducts.length} produtos`;

        updateSummary();
        refreshIcons();
    }

    async function loadProducts() {

        try {
            const data = await OmniAPI.get(`/estoque/listar?limit=${LIMITE_LISTAGEM}`);
            products = (Array.isArray(data) ? data : []).map(fromApi);
            loadError = null;
        } catch (error) {
            products = [];
            loadError = error.message;
        }

        renderProducts();
    }

    function findProduct(code) {
        return products.find(function (product) {
            return product.code === code;
        });
    }

    function openModal(product = null) {

        productForm.reset();
        originalCodeInput.value = "";

        if (product) {

            modalTitle.textContent = "Editar produto";

            originalCodeInput.value = product.code;
            nameInput.value = product.name;
            codeInput.value = product.code;
            quantityInput.value = product.quantity;
            priceInput.value = product.price;

        } else {

            modalTitle.textContent = "Novo produto";
        }

        codeInput.readOnly = Boolean(product);
        codeHint.hidden = !product;

        modal.hidden = false;
        refreshIcons();

        nameInput.focus();
    }

    function closeModal() {
        modal.hidden = true;
        productForm.reset();
        saveButton.disabled = false;
    }

    openModalButton.addEventListener("click", function () {
        openModal();
    });

    closeModalButton.addEventListener("click", closeModal);
    cancelModalButton.addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });

    productForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const originalCode = originalCodeInput.value;
        const isEditing = Boolean(originalCode);

        const product = {
            name: nameInput.value.trim(),
            code: isEditing ? originalCode : codeInput.value.trim(),
            quantity: Number(quantityInput.value),
            price: Number(priceInput.value)
        };

        if (product.name.length < 3 || product.code.length < 3) {
            showToast("Nome e código de barras precisam ter pelo menos 3 caracteres.");
            return;
        }

        if (
            quantityInput.value === "" ||
            priceInput.value === "" ||
            !Number.isInteger(product.quantity) ||
            !Number.isFinite(product.price) ||
            product.quantity < 0 ||
            product.price < 0
        ) {
            showToast("Confira a quantidade (número inteiro) e o preço.");
            return;
        }

        if (!isEditing && findProduct(product.code)) {
            showToast("Já existe um produto com esse código. Edite o produto para alterar a quantidade.");
            return;
        }

        saveButton.disabled = true;

        try {

            if (isEditing) {
                const updated = await OmniAPI.put(productPath("alterar", originalCode), toApi(product));

                if (!updated) {
                    throw new Error("Produto não encontrado. Ele pode ter sido excluído.");
                }

                showToast("Produto atualizado com sucesso!");
            } else {
                await OmniAPI.post("/estoque/cadastrar", toApi(product));
                showToast("Produto cadastrado com sucesso!");
            }

            closeModal();
            await loadProducts();

        } catch (error) {
            showToast(error.message);
            saveButton.disabled = false;
        }
    });

    async function deleteProduct(product) {

        const confirmed = window.confirm(
            `Excluir "${product.name}" (código ${product.code})?\n\nEssa ação não pode ser desfeita.`
        );

        if (!confirmed) {
            return;
        }

        try {
            const result = await OmniAPI.delete(productPath("deletar", product.code));

            if (!result) {
                throw new Error("Produto não encontrado. Ele pode já ter sido excluído.");
            }

            showToast("Produto excluído com sucesso!");
        } catch (error) {
            showToast(error.message);
        }

        await loadProducts();
    }

    tableBody.addEventListener("click", function (event) {

        const button = event.target.closest("[data-action]");

        if (!button || button.disabled) {
            return;
        }

        const product = findProduct(button.dataset.code);

        if (!product) {
            return;
        }

        if (button.dataset.action === "edit") {
            openModal(product);
        } else if (button.dataset.action === "delete") {
            deleteProduct(product);
        }
    });

    searchInput.addEventListener("input", renderProducts);
    filterSelect.addEventListener("change", renderProducts);

    exportButton.addEventListener("click", function () {

        if (products.length === 0) {
            showToast("Não há produtos para exportar.");
            return;
        }

        const header = [
            "Produto",
            "Codigo de barras",
            "Quantidade",
            "Preco de venda",
            "Situacao"
        ];

        const rows = products.map(function (product) {

            const status = getProductStatus(product);

            return [
                product.name,
                product.code,
                product.quantity,
                product.price.toFixed(2),
                status.label
            ];
        });

        const csvContent = [header, ...rows]
            .map(function (row) {
                return row.map(function (value) {
                    return `"${String(value).replace(/"/g, '""')}"`;
                }).join(";");
            })
            .join("\n");

        const blob = new Blob(
            ["﻿" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "estoque-omni-point.csv";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);

        showToast("Relatório exportado com sucesso!");
    });


    showTableMessage("Carregando produtos...");
    refreshIcons();
    loadProducts();

});
