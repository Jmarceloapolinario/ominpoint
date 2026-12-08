/*
 * Tela de clientes, ligada à API:
 *   GET    /clientes/listar
 *   POST   /clientes/cadastro
 *   PUT    /clientes/alterar/{id}
 *   DELETE /clientes/delete/{id}
 *   POST   /clientes/{id}/cobrar   (lembrete do fiado pelo WhatsApp, via n8n)
 *
 * Campos da API: nome, telefone, endereço, dívida (fiado) e prazo da dívida.
 * Todos são obrigatórios no cadastro e na alteração. A API não aceita dois
 * clientes com o mesmo nome na mesma empresa.
 */
document.addEventListener("DOMContentLoaded", function () {

    const LIMITE_LISTAGEM = 1000;
    const itemsPerPage = 10;

    const tableBody = document.getElementById("clients-table-body");
    const searchInput = document.getElementById("client-search");
    const debtFilter = document.getElementById("client-debt-filter");

    const resultCount = document.getElementById("clients-result-count");
    const emptyMessage = document.getElementById("clients-empty");
    const emptyTitle = document.getElementById("clients-empty-title");
    const emptyText = document.getElementById("clients-empty-text");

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

    const idInput = document.getElementById("client-id");
    const nameInput = document.getElementById("client-name");
    const phoneInput = document.getElementById("client-phone");
    const debtInput = document.getElementById("client-debt");
    const addressInput = document.getElementById("client-address");
    const deadlineInput = document.getElementById("client-deadline");

    const toast = document.getElementById("clients-toast");

    let clients = [];
    let loadError = null;
    let currentPage = 1;

    function fromApi(item) {
        return {
            id: item.id,
            name: item.nome || "",
            phone: item.telefone || "",
            address: item.endereco || "",
            debt: Number(item.divida) || 0,
            deadline: item.prazoDivida || "",
            whatsappEm: item.whatsappEm || null
        };
    }

    function toApi(client) {
        return {
            nome: client.name,
            telefone: client.phone,
            endereco: client.address,
            divida: client.debt,
            prazoDivida: client.deadline
        };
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

    function formatCurrency(value) {
        return Number(value).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function showToast(message, duration = 3000) {

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(showToast.timeout);

        showToast.timeout = setTimeout(function () {
            toast.classList.remove("show");
        }, duration);
    }

    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }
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
        const searchDigits = searchTerm.replace(/\D/g, "");
        const selectedFilter = debtFilter.value;

        return clients.filter(function (client) {

            const matchesSearch =
                client.name.toLowerCase().includes(searchTerm) ||
                client.address.toLowerCase().includes(searchTerm) ||
                client.phone.toLowerCase().includes(searchTerm) ||
                (searchDigits.length > 0 && client.phone.replace(/\D/g, "").includes(searchDigits));

            const matchesFilter =
                selectedFilter === "todos" ||
                (selectedFilter === "com-divida" && client.debt > 0) ||
                (selectedFilter === "sem-divida" && client.debt <= 0);

            return matchesSearch && matchesFilter;
        });
    }

    function showTableMessage(message) {
        tableBody.innerHTML = `
            <tr class="clients-loading">
                <td colspan="6">${escapeHTML(message)}</td>
            </tr>
        `;
        emptyMessage.hidden = true;
    }

    /*
     * O lembrete só vai para quem já mandou mensagem para a loja no WhatsApp:
     * o bot roda num número pessoal e não escreve para quem nunca o procurou.
     */
    function chargeButton(client) {

        if (client.debt <= 0) {
            return "";
        }

        const enabled = Boolean(client.whatsappEm);
        const title = enabled
            ? "Cobrar no WhatsApp"
            : "Cobrar no WhatsApp: disponível depois que o cliente mandar mensagem para a loja";

        return `
            <button
                type="button"
                class="client-action-button whatsapp"
                data-action="charge"
                data-id="${client.id}"
                title="${title}"
                aria-label="Cobrar ${escapeHTML(client.name)} no WhatsApp"
                ${enabled ? "" : "disabled"}
            >
                <i data-lucide="message-circle"></i>
            </button>
        `;
    }

    async function chargeClient(client, button) {

        const confirmed = window.confirm(
            `Mandar um lembrete do fiado de ${formatCurrency(client.debt)} para ${client.name} pelo WhatsApp?\n\n` +
            "A mensagem é escrita pela IA e sai pelo WhatsApp da loja."
        );

        if (!confirmed) {
            return;
        }

        button.disabled = true;
        showToast("Enviando lembrete pelo WhatsApp...", 15000);

        try {
            const result = await OmniAPI.post(`/clientes/${client.id}/cobrar`);
            showToast((result && result.mensagem) || "Lembrete enviado pelo WhatsApp.", 5000);
        } catch (error) {
            showToast(error.message, 6000);
        } finally {
            button.disabled = false;
        }
    }

    function renderClients() {

        if (loadError) {
            tableBody.innerHTML = "";
            emptyTitle.textContent = "Não foi possível carregar os clientes";
            emptyText.textContent = loadError;
            emptyMessage.hidden = false;
            resultCount.textContent = "";
            renderPagination(1);
            refreshIcons();
            return;
        }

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

                <td>${client.phone ? escapeHTML(client.phone) : "—"}</td>

                <td>${client.address ? escapeHTML(client.address) : "—"}</td>

                <td>
                    <span class="client-debt ${client.debt > 0 ? "" : "zero"}">
                        ${formatCurrency(client.debt)}
                    </span>
                </td>

                <td>${client.debt > 0 && client.deadline ? escapeHTML(client.deadline) : "—"}</td>

                <td>
                    <div class="client-actions">

                        ${chargeButton(client)}

                        <button
                            type="button"
                            class="client-action-button"
                            data-action="view"
                            data-id="${client.id}"
                            title="Visualizar cliente"
                            aria-label="Visualizar ${escapeHTML(client.name)}"
                        >
                            <i data-lucide="eye"></i>
                        </button>

                        <button
                            type="button"
                            class="client-action-button"
                            data-action="edit"
                            data-id="${client.id}"
                            title="Editar cliente"
                            aria-label="Editar ${escapeHTML(client.name)}"
                        >
                            <i data-lucide="pencil"></i>
                        </button>

                        <button
                            type="button"
                            class="client-action-button delete"
                            data-action="delete"
                            data-id="${client.id}"
                            title="Excluir cliente"
                            aria-label="Excluir ${escapeHTML(client.name)}"
                        >
                            <i data-lucide="trash-2"></i>
                        </button>

                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyTitle.textContent = clients.length
            ? "Nenhum cliente encontrado"
            : "Nenhum cliente cadastrado";
        emptyText.textContent = clients.length
            ? "Tente buscar por outro nome, telefone ou endereço."
            : "Clique em \"Novo Cliente\" para cadastrar o primeiro.";
        emptyMessage.hidden = filteredClients.length > 0;

        if (filteredClients.length === 0) {

            resultCount.textContent = "Nenhum registro encontrado";

        } else {

            const firstRecord = startIndex + 1;
            const lastRecord = Math.min(
                startIndex + itemsPerPage,
                filteredClients.length
            );

            const totalDebt = filteredClients.reduce(function (sum, client) {
                return sum + Math.max(client.debt, 0);
            }, 0);

            resultCount.textContent =
                `Mostrando ${firstRecord} a ${lastRecord} de ${filteredClients.length} registros · ` +
                `Fiado total: ${formatCurrency(totalDebt)}`;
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

    async function loadClients() {

        try {
            const data = await OmniAPI.get(`/clientes/listar?limit=${LIMITE_LISTAGEM}`);
            clients = (Array.isArray(data) ? data : []).map(fromApi);
            loadError = null;
        } catch (error) {
            clients = [];
            loadError = error.message;
        }

        renderClients();
    }

    function findClient(id) {
        return clients.find(function (client) {
            return client.id === id;
        });
    }

    function openModal(client = null, mode = "create") {

        form.reset();
        idInput.value = "";
        debtInput.value = "0";

        const inputs = form.querySelectorAll("input:not([type='hidden']), select");

        inputs.forEach(function (input) {
            input.disabled = false;
        });

        saveButton.hidden = false;
        saveButton.disabled = false;

        if (mode === "create") {

            modalTitle.textContent = "Novo Cliente";
            modalDescription.textContent =
                "Preencha os dados para cadastrar um cliente.";

            saveButton.textContent = "Salvar Cliente";

        } else if (client) {

            idInput.value = client.id;
            nameInput.value = client.name;
            phoneInput.value = client.phone;
            debtInput.value = client.debt;
            addressInput.value = client.address;
            deadlineInput.value = client.deadline;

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
            nameInput.focus();
        }
    }

    function closeModal() {

        modal.hidden = true;
        form.reset();

        form.querySelectorAll("input, select").forEach(function (input) {
            input.disabled = false;
        });

        saveButton.hidden = false;
        saveButton.disabled = false;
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

    phoneInput.addEventListener("input", function () {
        phoneInput.value = formatPhone(phoneInput.value);
    });

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const id = idInput.value ? Number(idInput.value) : null;

        const client = {
            name: nameInput.value.trim(),
            phone: phoneInput.value.trim(),
            address: addressInput.value.trim(),
            debt: Number(debtInput.value),
            deadline: deadlineInput.value.trim()
        };

        if (client.name.length < 3) {
            showToast("O nome precisa ter pelo menos 3 caracteres.");
            return;
        }

        if (client.phone.replace(/\D/g, "").length < 10) {
            showToast("Informe o telefone com DDD.");
            return;
        }

        if (client.address.length < 3) {
            showToast("O endereço precisa ter pelo menos 3 caracteres.");
            return;
        }

        if (debtInput.value === "" || !Number.isFinite(client.debt) || client.debt < 0) {
            showToast("Informe uma dívida válida (0 se não houver).");
            return;
        }

        if (client.deadline.length < 3) {
            showToast("Informe o prazo para pagamento (ex.: 30 dias).");
            return;
        }

        const duplicatedName = clients.some(function (item) {
            return item.name.toLowerCase() === client.name.toLowerCase() && item.id !== id;
        });

        if (duplicatedName) {
            showToast("Já existe um cliente com esse nome.");
            return;
        }

        saveButton.disabled = true;

        try {

            if (id) {
                const updated = await OmniAPI.put(`/clientes/alterar/${id}`, toApi(client));

                if (!updated) {
                    throw new Error("Cliente não encontrado. Ele pode ter sido excluído.");
                }

                showToast("Cliente atualizado com sucesso!");
            } else {
                await OmniAPI.post("/clientes/cadastro", toApi(client));
                currentPage = 1;
                showToast("Cliente cadastrado com sucesso!");
            }

            closeModal();
            await loadClients();

        } catch (error) {
            showToast(error.message);
            saveButton.disabled = false;
        }
    });

    async function deleteClient(client) {

        const debtWarning = client.debt > 0
            ? `\n\nAtenção: este cliente tem ${formatCurrency(client.debt)} em fiado.`
            : "";

        const confirmed = window.confirm(
            `Deseja realmente excluir o cliente ${client.name}?${debtWarning}`
        );

        if (!confirmed) {
            return;
        }

        try {
            const result = await OmniAPI.delete(`/clientes/delete/${client.id}`);

            if (!result) {
                throw new Error("Cliente não encontrado. Ele pode já ter sido excluído.");
            }

            showToast("Cliente excluído com sucesso!");
        } catch (error) {
            showToast(error.message);
        }

        await loadClients();
    }

    tableBody.addEventListener("click", function (event) {

        const actionButton = event.target.closest("[data-action]");

        if (!actionButton) {
            return;
        }

        const client = findClient(Number(actionButton.dataset.id));

        if (!client) {
            return;
        }

        const action = actionButton.dataset.action;

        if (action === "view") {
            openModal(client, "view");
        } else if (action === "edit") {
            openModal(client, "edit");
        } else if (action === "delete") {
            deleteClient(client);
        } else if (action === "charge") {
            chargeClient(client, actionButton);
        }
    });

    searchInput.addEventListener("input", function () {

        currentPage = 1;
        renderClients();
    });

    debtFilter.addEventListener("change", function () {

        currentPage = 1;
        renderClients();
    });

    showTableMessage("Carregando clientes...");
    refreshIcons();
    loadClients();

});
