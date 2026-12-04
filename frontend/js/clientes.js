document.addEventListener("DOMContentLoaded", function () {

    const tableBody = document.getElementById("clients-table-body");
    const searchInput = document.getElementById("client-search");
    const statusFilter = document.getElementById("client-status-filter");

    const resultCount = document.getElementById("clients-result-count");
    const emptyMessage = document.getElementById("clients-empty");

    const modal = document.getElementById("client-modal");
    const form = document.getElementById("client-form");

    const modalTitle = document.getElementById("client-modal-title");
    const modalDescription = document.getElementById("client-modal-description");
    const saveButton = document.getElementById("save-client-button");

    const openButton = document.getElementById("add-client-button");
    const closeButton = document.getElementById("close-client-modal");
    const cancelButton = document.getElementById("cancel-client");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");
    const pageNumbers = document.getElementById("page-numbers");

    const toast = document.getElementById("clients-toast");

    let clients = [
        {
            id: 1,
            name: "Maria Souza Santos",
            cpf: "123.456.789-01",
            phone: "(11) 98765-4321",
            email: "maria.souza@gmail.com",
            status: "ativo"
        },
        {
            id: 2,
            name: "João Pedro Pereira",
            cpf: "987.654.321-02",
            phone: "(11) 99876-5432",
            email: "joao.pedro@hotmail.com",
            status: "ativo"
        },
        {
            id: 3,
            name: "Ana Beatriz Costa",
            cpf: "456.789.123-03",
            phone: "(21) 97654-3210",
            email: "ana.beatriz@yahoo.com",
            status: "ativo"
        },
        {
            id: 4,
            name: "Carlos Eduardo Oliveira",
            cpf: "321.654.987-04",
            phone: "(19) 98877-6655",
            email: "cadu.oliveira@outlook.com",
            status: "ativo"
        },
        {
            id: 5,
            name: "Juliana Mendes Souza",
            cpf: "654.321.987-05",
            phone: "(31) 99122-3344",
            email: "juliana.mendes@gmail.com",
            status: "ativo"
        },
        {
            id: 6,
            name: "Roberto Silva Campos",
            cpf: "789.321.654-06",
            phone: "(11) 97111-2233",
            email: "roberto.campos@live.com",
            status: "ativo"
        }
    ];

    let nextId = 7;
    let currentPage = 1;

    const itemsPerPage = 10;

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

    function formatCPF(value) {

        const numbers = value.replace(/\D/g, "").slice(0, 11);

        return numbers
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }

    function formatPhone(value) {

        const numbers = value.replace(/\D/g, "").slice(0, 11);

        if (numbers.length <= 10) {
            return numbers
                .replace(/(\d{2})(\d)/, "($1) $2")
                .replace(/(\d{4})(\d)/, "$1-$2");
        }

        return numbers
            .replace(/(\d{2})(\d)/, "($1) $2")
            .replace(/(\d{5})(\d)/, "$1-$2");
    }

    function getFilteredClients() {

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        return clients.filter(function (client) {

            const matchesSearch =
                client.name.toLowerCase().includes(searchTerm) ||
                client.cpf.includes(searchTerm) ||
                client.phone.includes(searchTerm);

            const matchesStatus =
                selectedStatus === "todos" ||
                client.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });
    }

    function renderClients() {

        const filteredClients = getFilteredClients();

        const totalPages = Math.max(
            1,
            Math.ceil(filteredClients.length / itemsPerPage)
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * itemsPerPage;

        const visibleClients = filteredClients.slice(
            startIndex,
            startIndex + itemsPerPage
        );

        tableBody.innerHTML = "";

        visibleClients.forEach(function (client) {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${escapeHTML(client.name)}</td>

                <td>${escapeHTML(client.cpf)}</td>

                <td>${escapeHTML(client.phone)}</td>

                <td>${client.email
                    ? escapeHTML(client.email)
                    : "—"
                }</td>

                <td>
                    <div class="client-actions">

                        <button
                            type="button"
                            class="client-action-button"
                            data-action="view"
                            data-id="${client.id}"
                            title="Visualizar cliente"
                            aria-label="Visualizar cliente"
                        >
                            <i data-lucide="eye"></i>
                        </button>

                        <button
                            type="button"
                            class="client-action-button"
                            data-action="edit"
                            data-id="${client.id}"
                            title="Editar cliente"
                            aria-label="Editar cliente"
                        >
                            <i data-lucide="pencil"></i>
                        </button>

                        <button
                            type="button"
                            class="client-action-button delete"
                            data-action="delete"
                            data-id="${client.id}"
                            title="Excluir cliente"
                            aria-label="Excluir cliente"
                        >
                            <i data-lucide="trash-2"></i>
                        </button>

                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyMessage.hidden = filteredClients.length > 0;

        if (filteredClients.length === 0) {

            resultCount.textContent = "Nenhum registro encontrado";

        } else {

            const firstRecord = startIndex + 1;
            const lastRecord = Math.min(
                startIndex + itemsPerPage,
                filteredClients.length
            );

            resultCount.textContent =
                `Mostrando ${firstRecord} a ${lastRecord} de ${filteredClients.length} registros`;
        }

        renderPagination(totalPages);
        refreshIcons();
    }

    function renderPagination(totalPages) {

        pageNumbers.innerHTML = "";

        for (let page = 1; page <= totalPages; page++) {

            const button = document.createElement("button");

            button.type = "button";
            button.textContent = page;

            if (page === currentPage) {
                button.classList.add("active");
                button.setAttribute("aria-current", "page");
            }

            button.addEventListener("click", function () {

                currentPage = page;
                renderClients();
            });

            pageNumbers.appendChild(button);
        }

        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
    }

    previousButton.addEventListener("click", function () {

        if (currentPage > 1) {
            currentPage--;
            renderClients();
        }
    });

    nextButton.addEventListener("click", function () {

        const totalPages = Math.max(
            1,
            Math.ceil(getFilteredClients().length / itemsPerPage)
        );

        if (currentPage < totalPages) {
            currentPage++;
            renderClients();
        }
    });

    function openModal(client = null, mode = "create") {

        form.reset();

        document.getElementById("client-id").value = "";

        const inputs = form.querySelectorAll("input:not([type='hidden']), select");

        inputs.forEach(function (input) {
            input.disabled = false;
        });

        saveButton.hidden = false;

        if (mode === "create") {

            modalTitle.textContent = "Novo Cliente";
            modalDescription.textContent =
                "Preencha os dados para cadastrar um cliente.";

            saveButton.textContent = "Salvar Cliente";

        } else if (client) {

            document.getElementById("client-id").value = client.id;
            document.getElementById("client-name").value = client.name;
            document.getElementById("client-cpf").value = client.cpf;
            document.getElementById("client-phone").value = client.phone;
            document.getElementById("client-email").value = client.email;
            document.getElementById("client-status").value = client.status;

            if (mode === "view") {

                modalTitle.textContent = "Detalhes do Cliente";
                modalDescription.textContent =
                    "Confira as informações cadastradas.";

                inputs.forEach(function (input) {
                    input.disabled = true;
                });

                saveButton.hidden = true;

            } else {

                modalTitle.textContent = "Editar Cliente";
                modalDescription.textContent =
                    "Atualize as informações do cliente.";

                saveButton.textContent = "Salvar Alterações";
            }
        }

        modal.hidden = false;
        refreshIcons();

        if (mode !== "view") {
            document.getElementById("client-name").focus();
        }
    }

    function closeModal() {

        modal.hidden = true;
        form.reset();

        form.querySelectorAll("input, select").forEach(function (input) {
            input.disabled = false;
        });

        saveButton.hidden = false;
    }

    openButton.addEventListener("click", function () {
        openModal();
    });

    closeButton.addEventListener("click", closeModal);
    cancelButton.addEventListener("click", closeModal);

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

    const cpfInput = document.getElementById("client-cpf");
    const phoneInput = document.getElementById("client-phone");

    cpfInput.addEventListener("input", function () {
        cpfInput.value = formatCPF(cpfInput.value);
    });

    phoneInput.addEventListener("input", function () {
        phoneInput.value = formatPhone(phoneInput.value);
    });

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const id = document.getElementById("client-id").value;

        const name = document.getElementById("client-name").value.trim();
        const cpf = document.getElementById("client-cpf").value.trim();
        const phone = document.getElementById("client-phone").value.trim();
        const email = document.getElementById("client-email").value.trim();
        const status = document.getElementById("client-status").value;

        const cpfNumbers = cpf.replace(/\D/g, "");
        const phoneNumbers = phone.replace(/\D/g, "");

        if (!name || cpfNumbers.length !== 11 || phoneNumbers.length < 10) {
            showToast("Confira o nome, CPF e telefone informados.");
            return;
        }

        const duplicatedCPF = clients.some(function (client) {

            return client.cpf.replace(/\D/g, "") === cpfNumbers &&
                String(client.id) !== id;
        });

        if (duplicatedCPF) {
            showToast("Já existe um cliente cadastrado com esse CPF.");
            return;
        }

        const clientData = {
            name: name,
            cpf: cpf,
            phone: phone,
            email: email,
            status: status
        };

        if (id) {

            const index = clients.findIndex(function (client) {
                return client.id === Number(id);
            });

            if (index !== -1) {

                clients[index] = {
                    ...clients[index],
                    ...clientData
                };
            }

            showToast("Cliente atualizado com sucesso!");

        } else {

            clients.push({
                id: nextId++,
                ...clientData
            });

            showToast("Cliente cadastrado com sucesso!");
        }

        currentPage = 1;

        closeModal();
        renderClients();
    });


    tableBody.addEventListener("click", function (event) {

        const actionButton = event.target.closest("[data-action]");

        if (!actionButton) {
            return;
        }

        const action = actionButton.dataset.action;
        const clientId = Number(actionButton.dataset.id);

        const client = clients.find(function (item) {
            return item.id === clientId;
        });

        if (!client) {
            return;
        }

        if (action === "view") {

            openModal(client, "view");

        } else if (action === "edit") {

            openModal(client, "edit");

        } else if (action === "delete") {

            const confirmed = confirm(
                `Deseja realmente excluir o cliente ${client.name}?`
            );

            if (confirmed) {

                clients = clients.filter(function (item) {
                    return item.id !== clientId;
                });

                renderClients();
                showToast("Cliente excluído com sucesso!");
            }
        }
    });

    searchInput.addEventListener("input", function () {

        currentPage = 1;
        renderClients();
    });

    statusFilter.addEventListener("change", function () {

        currentPage = 1;
        renderClients();
    });

    renderClients();
    refreshIcons();

});
