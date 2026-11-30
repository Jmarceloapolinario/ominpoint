document.addEventListener("DOMContentLoaded", function () {


    const tableBody = document.getElementById("users-table-body");
    const searchInput = document.getElementById("user-search");
    const filterSelect = document.getElementById("user-filter");

    const resultCount = document.getElementById("users-result-count");
    const emptyMessage = document.getElementById("users-empty");

    const modal = document.getElementById("user-modal");
    const form = document.getElementById("user-form");

    const modalTitle = document.getElementById("user-modal-title");
    const modalDescription = document.getElementById("user-modal-description");

    const openButton = document.getElementById("add-user-button");
    const closeButton = document.getElementById("close-user-modal");
    const cancelButton = document.getElementById("cancel-user");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");
    const pageNumbers = document.getElementById("page-numbers");

    const toast = document.getElementById("users-toast");


    let users = [
        {
            id: 1,
            name: "Carlos Alberto",
            email: "carlos@omnipoint.com.br",
            phone: "(11) 99999-0000"
        },
        {
            id: 2,
            name: "João Silva",
            email: "joao.vendas@omnipoint.com.br",
            phone: "(11) 98888-0000"
        },
        {
            id: 3,
            name: "Mariana Souza",
            email: "mariana.admin@omnipoint.com.br",
            phone: "(11) 97777-0000"
        },
        {
            id: 4,
            name: "Ricardo Campos",
            email: "ricardo@omnipoint.com.br",
            phone: "(11) 96666-0000"
        }
    ];

    let nextId = 5;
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


    function getFilteredUsers() {

        const searchTerm = searchInput.value.trim().toLowerCase();

        return users.filter(function (user) {

            const matchesSearch =
                user.name.toLowerCase().includes(searchTerm) ||
                user.email.toLowerCase().includes(searchTerm);

            return matchesSearch;
        });
    }


    function renderUsers() {

        const filteredUsers = getFilteredUsers();

        const totalPages = Math.max(
            1,
            Math.ceil(filteredUsers.length / itemsPerPage)
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * itemsPerPage;

        const visibleUsers = filteredUsers.slice(
            startIndex,
            startIndex + itemsPerPage
        );

        tableBody.innerHTML = "";

        visibleUsers.forEach(function (user) {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="user-name-cell">

                        <div class="user-avatar">
                            <i data-lucide="user-round"></i>
                        </div>

                        <div class="user-name-info">
                            <strong>${escapeHTML(user.name)}</strong>
                            <span>${escapeHTML(user.email)}</span>
                        </div>

                    </div>
                </td>

                <td>${escapeHTML(user.email)}</td>

                <td>${escapeHTML(user.phone)}</td>

                <td>
                    <span class="user-coming-soon">Em breve</span>
                </td>

                <td>
                    <div class="user-actions">

                        <button
                            type="button"
                            class="user-action-button"
                            data-action="edit"
                            data-id="${user.id}"
                            title="Editar usuário"
                            aria-label="Editar usuário"
                        >
                            <i data-lucide="pencil"></i>
                        </button>

                        <button
                            type="button"
                            class="user-action-button delete"
                            data-action="delete"
                            data-id="${user.id}"
                            title="Excluir usuário"
                            aria-label="Excluir usuário"
                        >
                            <i data-lucide="trash-2"></i>
                        </button>

                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyMessage.hidden = filteredUsers.length > 0;

        if (filteredUsers.length === 0) {

            resultCount.textContent = "Nenhum registro encontrado";

        } else {

            const firstRecord = startIndex + 1;

            const lastRecord = Math.min(
                startIndex + itemsPerPage,
                filteredUsers.length
            );

            resultCount.textContent =
                `Mostrando ${firstRecord} a ${lastRecord} de ${filteredUsers.length} registros`;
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
                renderUsers();
            });

            pageNumbers.appendChild(button);
        }

        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
    }

    previousButton.addEventListener("click", function () {

        if (currentPage > 1) {
            currentPage--;
            renderUsers();
        }
    });

    nextButton.addEventListener("click", function () {

        const totalPages = Math.max(
            1,
            Math.ceil(getFilteredUsers().length / itemsPerPage)
        );

        if (currentPage < totalPages) {
            currentPage++;
            renderUsers();
        }
    });

    function openModal(user = null) {

        form.reset();

        document.getElementById("user-id").value = "";

        if (user) {

            modalTitle.textContent = "Editar Usuário";

            modalDescription.textContent =
                "Atualize as informações básicas do usuário.";

            document.getElementById("user-id").value = user.id;
            document.getElementById("user-name").value = user.name;
            document.getElementById("user-email").value = user.email;
            document.getElementById("user-phone").value = user.phone;

        } else {

            modalTitle.textContent = "Adicionar Usuário";

            modalDescription.textContent =
                "Preencha as informações básicas do usuário.";
        }

        modal.hidden = false;

        refreshIcons();

        document.getElementById("user-name").focus();
    }


    function closeModal() {

        modal.hidden = true;
        form.reset();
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


    const phoneInput = document.getElementById("user-phone");

    phoneInput.addEventListener("input", function () {
        phoneInput.value = formatPhone(phoneInput.value);
    });


    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const id = document.getElementById("user-id").value;

        const name = document.getElementById("user-name").value.trim();
        const email = document.getElementById("user-email").value.trim();
        const phone = document.getElementById("user-phone").value.trim();

        const phoneNumbers = phone.replace(/\D/g, "");

        if (!name || !email || phoneNumbers.length < 10) {

            showToast("Confira as informações preenchidas.");
            return;
        }

        const duplicatedEmail = users.some(function (user) {

            return user.email.toLowerCase() === email.toLowerCase() &&
                String(user.id) !== id;
        });

        if (duplicatedEmail) {

            showToast("Já existe um usuário com esse e-mail.");
            return;
        }

        const userData = {
            name: name,
            email: email,
            phone: phone
        };

        if (id) {

            const index = users.findIndex(function (user) {
                return user.id === Number(id);
            });

            if (index !== -1) {

                users[index] = {
                    ...users[index],
                    ...userData
                };
            }

            showToast("Usuário atualizado com sucesso!");

        } else {

            users.push({
                id: nextId++,
                ...userData
            });

            showToast("Usuário cadastrado com sucesso!");
        }

        currentPage = 1;

        closeModal();
        renderUsers();
    });

    tableBody.addEventListener("click", function (event) {

        const actionButton = event.target.closest("[data-action]");

        if (!actionButton) {
            return;
        }

        const action = actionButton.dataset.action;
        const userId = Number(actionButton.dataset.id);

        const user = users.find(function (item) {
            return item.id === userId;
        });

        if (!user) {
            return;
        }

        if (action === "edit") {

            openModal(user);

        } else if (action === "delete") {

            const confirmed = confirm(
                `Deseja realmente excluir o usuário ${user.name}?`
            );

            if (confirmed) {

                users = users.filter(function (item) {
                    return item.id !== userId;
                });

                renderUsers();

                showToast("Usuário excluído com sucesso!");
            }
        }
    });

    searchInput.addEventListener("input", function () {

        currentPage = 1;
        renderUsers();
    });


    filterSelect.addEventListener("change", function () {

        currentPage = 1;
        renderUsers();
    });


    renderUsers();
    refreshIcons();

});
