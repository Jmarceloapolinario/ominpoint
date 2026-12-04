document.addEventListener("DOMContentLoaded", function () {


    const tableBody = document.getElementById("stock-table-body");
    const searchInput = document.getElementById("stock-search");
    const filterSelect = document.getElementById("stock-filter");
    const emptyMessage = document.getElementById("stock-empty");
    const resultCount = document.getElementById("stock-result-count");

    const modal = document.getElementById("product-modal");
    const modalTitle = document.getElementById("modal-title");
    const productForm = document.getElementById("product-form");

    const openModalButton = document.getElementById("open-product-modal");
    const closeModalButton = document.getElementById("close-product-modal");
    const cancelModalButton = document.getElementById("cancel-product");

    const exportButton = document.getElementById("export-stock");
    const toast = document.getElementById("stock-toast");


    let products = [
        {
            id: 1,
            name: "Arroz Branco Tipo 1",
            code: "100001",
            category: "Mercearia",
            quantity: 35,
            minimum: 10,
            price: 24.90
        },
        {
            id: 2,
            name: "Feijão Carioca",
            code: "100002",
            category: "Mercearia",
            quantity: 22,
            minimum: 10,
            price: 8.50
        },
        {
            id: 3,
            name: "Óleo de Soja",
            code: "100003",
            category: "Mercearia",
            quantity: 5,
            minimum: 10,
            price: 7.99
        },
        {
            id: 4,
            name: "Açúcar Refinado",
            code: "100004",
            category: "Mercearia",
            quantity: 18,
            minimum: 8,
            price: 4.99
        },
        {
            id: 5,
            name: "Leite Integral",
            code: "100005",
            category: "Laticínios",
            quantity: 0,
            minimum: 12,
            price: 5.49
        },
        {
            id: 6,
            name: "Café Tradicional",
            code: "100006",
            category: "Mercearia",
            quantity: 16,
            minimum: 8,
            price: 16.90
        }
    ];

    let nextId = 7;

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

        if (product.quantity === 0) {
            return {
                label: "Sem estoque",
                className: "out"
            };
        }

        if (product.quantity <= product.minimum) {
            return {
                label: "Estoque baixo",
                className: "low"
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
        }, 2500);
    }

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function updateSummary() {

        const total = products.length;

        const available = products.filter(function (product) {
            return getProductStatus(product).className === "available";
        }).length;

        const low = products.filter(function (product) {
            return getProductStatus(product).className === "low";
        }).length;

        const out = products.filter(function (product) {
            return getProductStatus(product).className === "out";
        }).length;

        document.getElementById("total-products").textContent = total;
        document.getElementById("available-products").textContent = available;
        document.getElementById("low-products").textContent = low;
        document.getElementById("out-products").textContent = out;
    }


    function renderProducts() {

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedFilter = filterSelect.value;

        const filteredProducts = products.filter(function (product) {

            const matchesSearch =
                product.name.toLowerCase().includes(searchTerm) ||
                product.code.toLowerCase().includes(searchTerm) ||
                product.category.toLowerCase().includes(searchTerm);

            const status = getProductStatus(product).className;

            const matchesFilter =
                selectedFilter === "todos" ||
                (selectedFilter === "disponivel" && status === "available") ||
                (selectedFilter === "baixo" && status === "low") ||
                (selectedFilter === "esgotado" && status === "out");

            return matchesSearch && matchesFilter;
        });

        tableBody.innerHTML = "";

        filteredProducts.forEach(function (product) {

            const status = getProductStatus(product);
            const initial = escapeHTML(product.name.charAt(0).toUpperCase());

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="product-cell">
                        <div class="product-initial">${initial}</div>

                        <div class="product-cell-info">
                            <strong>${escapeHTML(product.name)}</strong>
                            <span>Produto cadastrado</span>
                        </div>
                    </div>
                </td>

                <td>${escapeHTML(product.code)}</td>

                <td>${escapeHTML(product.category)}</td>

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
                            data-id="${product.id}"
                            title="Editar produto"
                            aria-label="Editar ${escapeHTML(product.name)}"
                        >
                            <i data-lucide="pencil"></i>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyMessage.hidden = filteredProducts.length > 0;

        resultCount.textContent =
            filteredProducts.length === 1
                ? "Exibindo 1 produto"
                : `Exibindo ${filteredProducts.length} produtos`;

        updateSummary();
        refreshIcons();
    }


    function openModal(product = null) {

        productForm.reset();

        document.getElementById("product-id").value = "";

        if (product) {

            modalTitle.textContent = "Editar produto";

            document.getElementById("product-id").value = product.id;
            document.getElementById("product-name").value = product.name;
            document.getElementById("product-code").value = product.code;
            document.getElementById("product-category").value = product.category;
            document.getElementById("product-quantity").value = product.quantity;
            document.getElementById("product-minimum").value = product.minimum;
            document.getElementById("product-price").value = product.price;

        } else {

            modalTitle.textContent = "Novo produto";
        }

        modal.hidden = false;
        refreshIcons();

        document.getElementById("product-name").focus();
    }

    function closeModal() {
        modal.hidden = true;
        productForm.reset();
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

    productForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const id = document.getElementById("product-id").value;

        const name = document.getElementById("product-name").value.trim();
        const code = document.getElementById("product-code").value.trim();
        const category = document.getElementById("product-category").value.trim();

        const quantity = Number(document.getElementById("product-quantity").value);
        const minimum = Number(document.getElementById("product-minimum").value);
        const price = Number(document.getElementById("product-price").value);

        if (
            !name ||
            !code ||
            !category ||
            !Number.isFinite(quantity) ||
            !Number.isFinite(minimum) ||
            !Number.isFinite(price) ||
            quantity < 0 ||
            minimum < 0 ||
            price < 0
        ) {
            showToast("Confira os dados informados.");
            return;
        }

        const duplicateCode = products.some(function (product) {
            return product.code === code && String(product.id) !== id;
        });

        if (duplicateCode) {
            showToast("Já existe um produto com esse código.");
            return;
        }

        const productData = {
            name: name,
            code: code,
            category: category,
            quantity: quantity,
            minimum: minimum,
            price: price
        };

        if (id) {

            const index = products.findIndex(function (product) {
                return product.id === Number(id);
            });

            if (index !== -1) {
                products[index] = {
                    ...products[index],
                    ...productData
                };
            }

            showToast("Produto atualizado com sucesso!");

        } else {

            products.push({
                id: nextId++,
                ...productData
            });

            showToast("Produto cadastrado com sucesso!");
        }

        closeModal();
        renderProducts();
    });

    tableBody.addEventListener("click", function (event) {

        const editButton = event.target.closest('[data-action="edit"]');

        if (!editButton) {
            return;
        }

        const productId = Number(editButton.dataset.id);

        const product = products.find(function (item) {
            return item.id === productId;
        });

        if (product) {
            openModal(product);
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
            "Codigo",
            "Categoria",
            "Quantidade",
            "Estoque minimo",
            "Preco de venda",
            "Situacao"
        ];

        const rows = products.map(function (product) {

            const status = getProductStatus(product);

            return [
                product.name,
                product.code,
                product.category,
                product.quantity,
                product.minimum,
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
            ["\uFEFF" + csvContent],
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


    renderProducts();
    refreshIcons();

});
