/*
 * Tela de usuários, que muda conforme o perfil logado:
 *
 *   Admin   -> usuários do sistema (admin e empresa)
 *              GET /usuario/listar · POST /auth/register
 *              PUT /usuario/alterar/{id} · DELETE /usuario/delete/{id}
 *
 *   Empresa -> caixas da empresa (logins do PDV)
 *              GET /caixa/listar · POST /caixa/cadastrar
 *              PUT /caixa/alterar/{id} · DELETE /caixa/delete/{id}
 *
 * A senha só é definida no cadastro: as rotas de alteração da API não a recebem.
 */
document.addEventListener("DOMContentLoaded", function () {

    const sessao = OmniAPI.sessao() || {};
    const ehAdmin = sessao.tipo === "admin";
    const itemsPerPage = 10;

    const MODOS = {
        usuarios: {
            titulo: "Usuários do sistema",
            descricao: "Cadastre administradores e empresas. Cada empresa tem seu próprio estoque, clientes e caixas.",
            singular: "usuário",
            plural: "usuários",
            adicionar: "Adicionar usuário",
            listar: "/usuario/listar?limit=1000",
            criar: function (dados) {
                return OmniAPI.post("/auth/register", {
                    nome: dados.nome,
                    login: dados.login,
                    email: dados.email || null,
                    telefone: dados.telefone || null,
                    tipo: dados.tipo,
                    senha: dados.senha
                });
            },
            alterar: function (id, dados) {
                return OmniAPI.put(`/usuario/alterar/${id}`, {
                    nome: dados.nome,
                    login: dados.login,
                    email: dados.email || null,
                    telefone: dados.telefone || null,
                    tipo: dados.tipo
                });
            },
            excluir: function (id) {
                return OmniAPI.delete(`/usuario/delete/${id}`);
            },
            colunas: ["Nome / Login", "E-mail", "WhatsApp", "Tipo", "Criado em"]
        },
        caixas: {
            titulo: "Caixas",
            descricao: "Cadastre os logins usados na frente de caixa (PDV). Cada caixa vende os produtos da sua empresa.",
            singular: "caixa",
            plural: "caixas",
            adicionar: "Adicionar caixa",
            listar: "/caixa/listar?limit=1000",
            criar: function (dados) {
                return OmniAPI.post("/caixa/cadastrar", {
                    nome: dados.nome,
                    login: dados.login,
                    senha: dados.senha
                });
            },
            alterar: function (id, dados) {
                return OmniAPI.put(`/caixa/alterar/${id}`, {
                    nome: dados.nome,
                    login: dados.login
                });
            },
            excluir: function (id) {
                return OmniAPI.delete(`/caixa/delete/${id}`);
            },
            colunas: ["Nome / Login", "Criado em"]
        }
    };

    const modo = MODOS[ehAdmin ? "usuarios" : "caixas"];

    const tableHead = document.getElementById("users-table-head");
    const tableBody = document.getElementById("users-table-body");
    const searchInput = document.getElementById("user-search");
    const filterWrap = document.getElementById("user-filter-wrap");
    const typeFilter = document.getElementById("user-filter");
    const resultCount = document.getElementById("users-result-count");
    const emptyMessage = document.getElementById("users-empty");
    const emptyTitle = document.getElementById("users-empty-title");
    const emptyText = document.getElementById("users-empty-text");

    const modal = document.getElementById("user-modal");
    const form = document.getElementById("user-form");
    const modalTitle = document.getElementById("user-modal-title");
    const modalDescription = document.getElementById("user-modal-description");
    const saveButton = document.getElementById("save-user-button");

    const idInput = document.getElementById("user-id");
    const nameInput = document.getElementById("user-name");
    const loginInput = document.getElementById("user-login");
    const emailInput = document.getElementById("user-email");
    const phoneInput = document.getElementById("user-phone");
    const typeInput = document.getElementById("user-type");
    const passwordField = document.getElementById("user-password-field");
    const passwordInput = document.getElementById("user-password");
    const passwordNote = document.getElementById("user-password-note");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");
    const pageNumbers = document.getElementById("page-numbers");
    const toast = document.getElementById("users-toast");

    let registros = [];
    let loadError = null;
    let currentPage = 1;

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character];
        });
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(showToast.timeout);
        showToast.timeout = setTimeout(function () {
            toast.classList.remove("show");
        }, 3200);
    }

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function formatDate(value) {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
        return match ? `${match[3]}/${match[2]}/${match[1]}` : "—";
    }

    function initials(text) {
        const parts = String(text || "?").trim().split(/\s+/).filter(Boolean);
        const letters = parts.length > 1
            ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
            : String(text || "?").slice(0, 2);
        return letters.toUpperCase();
    }

    function fromApi(item) {
        return {
            id: item.id,
            nome: item.nome || "",
            login: item.login || "",
            email: item.email || "",
            telefone: item.telefone || "",
            tipo: item.tipo || "",
            dataCriacao: item.dataCriacao || ""
        };
    }

    const ehVoce = registro => ehAdmin && registro.id === sessao.id;

    /* ---------- Cabeçalho da página ---------- */

    document.getElementById("users-page-title").textContent = modo.titulo;
    document.getElementById("users-page-description").textContent = modo.descricao;
    document.getElementById("add-user-label").textContent = modo.adicionar;
    document.title = `Omni Point | ${modo.titulo}`;
    searchInput.placeholder = ehAdmin ? "Buscar por nome, login ou e-mail..." : "Buscar por nome ou login...";
    filterWrap.hidden = !ehAdmin;

    form.querySelectorAll("[data-admin-only]").forEach(function (campo) {
        campo.hidden = !ehAdmin;
    });

    tableHead.innerHTML = modo.colunas
        .map(function (coluna) { return `<th>${escapeHTML(coluna)}</th>`; })
        .join("") + '<th class="users-actions-heading">Ações</th>';

    /* ---------- Listagem ---------- */

    function getFiltered() {
        const term = searchInput.value.trim().toLowerCase();
        const tipo = typeFilter.value;

        return registros.filter(function (registro) {
            const matchesSearch =
                registro.nome.toLowerCase().includes(term) ||
                registro.login.toLowerCase().includes(term) ||
                registro.email.toLowerCase().includes(term);

            const matchesType = !ehAdmin || tipo === "todos" || registro.tipo === tipo;

            return matchesSearch && matchesType;
        });
    }

    function showTableMessage(message) {
        tableBody.innerHTML = `
            <tr class="users-loading">
                <td colspan="${modo.colunas.length + 1}">${escapeHTML(message)}</td>
            </tr>
        `;
        emptyMessage.hidden = true;
    }

    function rowCells(registro) {
        const voce = ehVoce(registro) ? '<em class="user-you">(você)</em>' : "";

        const nomeCell = `
            <td>
                <div class="user-name-cell">
                    <div class="user-avatar">${escapeHTML(initials(registro.nome || registro.login))}</div>
                    <div class="user-name-info">
                        <strong>${escapeHTML(registro.nome || "—")}${voce}</strong>
                        <span class="user-login">${escapeHTML(registro.login)}</span>
                    </div>
                </div>
            </td>
        `;

        if (!ehAdmin) {
            return nomeCell + `<td>${formatDate(registro.dataCriacao)}</td>`;
        }

        const tipoLabel = { admin: "Administrador", empresa: "Empresa" }[registro.tipo] || registro.tipo || "—";

        return nomeCell + `
            <td>${registro.email ? escapeHTML(registro.email) : "—"}</td>
            <td>${registro.telefone ? escapeHTML(registro.telefone) : "—"}</td>
            <td><span class="user-type-badge ${registro.tipo === "admin" ? "admin" : ""}">${escapeHTML(tipoLabel)}</span></td>
            <td>${formatDate(registro.dataCriacao)}</td>
        `;
    }

    function render() {

        if (loadError) {
            tableBody.innerHTML = "";
            emptyTitle.textContent = `Não foi possível carregar os ${modo.plural}`;
            emptyText.textContent = loadError;
            emptyMessage.hidden = false;
            resultCount.textContent = "";
            renderPagination(1);
            refreshIcons();
            return;
        }

        const filtered = getFiltered();
        const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const start = (currentPage - 1) * itemsPerPage;
        const visible = filtered.slice(start, start + itemsPerPage);

        tableBody.innerHTML = "";

        visible.forEach(function (registro) {
            const voce = ehVoce(registro);
            const row = document.createElement("tr");

            row.innerHTML = rowCells(registro) + `
                <td>
                    <div class="user-actions">
                        <button type="button" class="user-action-button" data-action="edit" data-id="${registro.id}"
                            title="Editar" aria-label="Editar ${escapeHTML(registro.nome || registro.login)}">
                            <i data-lucide="pencil"></i>
                        </button>
                        <button type="button" class="user-action-button delete" data-action="delete" data-id="${registro.id}"
                            title="${voce ? "Você não pode excluir o próprio usuário" : "Excluir"}"
                            aria-label="Excluir ${escapeHTML(registro.nome || registro.login)}" ${voce ? "disabled" : ""}>
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        emptyTitle.textContent = registros.length
            ? "Nenhum registro encontrado"
            : `Nenhum ${modo.singular} cadastrado`;
        emptyText.textContent = registros.length
            ? "Tente pesquisar por outro nome ou login."
            : `Clique em "${modo.adicionar}" para cadastrar o primeiro.`;
        emptyMessage.hidden = filtered.length > 0;

        resultCount.textContent = filtered.length
            ? `Mostrando ${start + 1} a ${Math.min(start + itemsPerPage, filtered.length)} de ${filtered.length} registros`
            : "Nenhum registro encontrado";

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
                render();
            });

            pageNumbers.appendChild(button);
        }

        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
    }

    previousButton.addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage--;
            render();
        }
    });

    nextButton.addEventListener("click", function () {
        const totalPages = Math.max(1, Math.ceil(getFiltered().length / itemsPerPage));
        if (currentPage < totalPages) {
            currentPage++;
            render();
        }
    });

    async function load() {
        try {
            const data = await OmniAPI.get(modo.listar);
            registros = (Array.isArray(data) ? data : []).map(fromApi);
            loadError = null;
        } catch (error) {
            registros = [];
            loadError = error.message;
        }

        render();
    }

    const findById = id => registros.find(registro => registro.id === id);

    /* ---------- Modal ---------- */

    function openModal(registro = null) {
        form.reset();
        idInput.value = "";
        saveButton.disabled = false;
        loginInput.readOnly = false;
        typeInput.disabled = false;

        const editando = Boolean(registro);

        passwordField.hidden = editando;
        passwordInput.required = !editando;
        passwordNote.hidden = !editando;

        if (editando) {
            modalTitle.textContent = `Editar ${modo.singular}`;
            modalDescription.textContent = "Atualize as informações cadastradas.";

            idInput.value = registro.id;
            nameInput.value = registro.nome;
            loginInput.value = registro.login;
            emailInput.value = registro.email;
            phoneInput.value = registro.telefone;
            typeInput.value = registro.tipo === "admin" ? "admin" : "empresa";

            if (ehVoce(registro)) {
                loginInput.readOnly = true;
                typeInput.disabled = true;
                modalDescription.textContent = "Seu próprio usuário: login e tipo não podem ser alterados aqui.";
            }
        } else {
            modalTitle.textContent = modo.adicionar;
            modalDescription.textContent = ehAdmin
                ? "Empresas acessam a gestão; administradores também gerenciam usuários."
                : "Este login e senha serão usados para entrar no PDV como Caixa.";
            typeInput.value = "empresa";
        }

        modal.hidden = false;
        refreshIcons();
        nameInput.focus();
    }

    function closeModal() {
        modal.hidden = true;
        form.reset();
        saveButton.disabled = false;
    }

    document.getElementById("add-user-button").addEventListener("click", function () {
        openModal();
    });
    document.getElementById("close-user-modal").addEventListener("click", closeModal);
    document.getElementById("cancel-user").addEventListener("click", closeModal);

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

    /* Máscara (00) 00000-0000; aceita +55 colado do WhatsApp. */
    phoneInput.addEventListener("input", function () {
        let numeros = phoneInput.value.replace(/\D/g, "");
        if (numeros.startsWith("55") && numeros.length > 11) numeros = numeros.slice(2);
        numeros = numeros.slice(0, 11);
        phoneInput.value = numeros.length <= 10
            ? numeros.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2")
            : numeros.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
    });

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const id = idInput.value ? Number(idInput.value) : null;

        const dados = {
            nome: nameInput.value.trim(),
            login: loginInput.value.trim(),
            email: emailInput.value.trim(),
            telefone: phoneInput.value.trim(),
            tipo: typeInput.value,
            senha: passwordInput.value
        };

        if (dados.nome.length < 3) {
            showToast("O nome precisa ter pelo menos 3 caracteres.");
            return;
        }

        if (dados.login.length < 3 || /\s/.test(dados.login)) {
            showToast("O login precisa ter pelo menos 3 caracteres, sem espaços.");
            return;
        }

        if (ehAdmin && dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) {
            showToast("Informe um e-mail válido ou deixe o campo vazio.");
            return;
        }

        if (ehAdmin && dados.telefone && dados.telefone.replace(/\D/g, "").length < 10) {
            showToast("Informe o WhatsApp com DDD ou deixe o campo vazio.");
            return;
        }

        if (!id && dados.senha.length < 6) {
            showToast("A senha precisa ter pelo menos 6 caracteres.");
            return;
        }

        const loginRepetido = registros.some(function (registro) {
            return registro.login.toLowerCase() === dados.login.toLowerCase() && registro.id !== id;
        });

        if (loginRepetido) {
            showToast("Esse login já está em uso.");
            return;
        }

        saveButton.disabled = true;

        try {
            if (id) {
                const atualizado = await modo.alterar(id, dados);

                if (!atualizado) {
                    throw new Error("Registro não encontrado. Ele pode ter sido excluído.");
                }

                showToast("Alterações salvas!");
            } else {
                await modo.criar(dados);
                currentPage = 1;
                showToast(`${modo.singular.charAt(0).toUpperCase() + modo.singular.slice(1)} cadastrado com sucesso!`);
            }

            closeModal();
            await load();

        } catch (error) {
            showToast(error.message);
            saveButton.disabled = false;
        }
    });

    /* ---------- Exclusão ---------- */

    async function excluir(registro) {
        let aviso = "";

        if (!ehAdmin) {
            aviso = "\n\nQuem usa esse login não conseguirá mais entrar no PDV.";
        } else if (registro.tipo === "empresa") {
            aviso = "\n\nOs produtos, clientes e caixas cadastrados por essa empresa não são excluídos junto.";
        }

        const confirmado = window.confirm(
            `Excluir ${modo.singular} "${registro.nome || registro.login}" (login ${registro.login})?${aviso}`
        );

        if (!confirmado) {
            return;
        }

        try {
            const resultado = await modo.excluir(registro.id);

            if (!resultado) {
                throw new Error("Registro não encontrado. Ele pode já ter sido excluído.");
            }

            showToast("Excluído com sucesso!");
        } catch (error) {
            showToast(error.message);
        }

        await load();
    }

    tableBody.addEventListener("click", function (event) {
        const button = event.target.closest("[data-action]");

        if (!button || button.disabled) {
            return;
        }

        const registro = findById(Number(button.dataset.id));

        if (!registro) {
            return;
        }

        if (button.dataset.action === "edit") {
            openModal(registro);
        } else if (button.dataset.action === "delete") {
            excluir(registro);
        }
    });

    searchInput.addEventListener("input", function () {
        currentPage = 1;
        render();
    });

    typeFilter.addEventListener("change", function () {
        currentPage = 1;
        render();
    });

    showTableMessage("Carregando...");
    refreshIcons();
    load();

});
