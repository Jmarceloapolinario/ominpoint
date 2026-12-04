document.addEventListener("DOMContentLoaded", function () {


    const toast = document.getElementById("components-toast");

    const deleteModal = document.getElementById("delete-modal");

    const progressFill = document.getElementById("progress-fill");

    const processingTitle = document.getElementById("processing-title");

    const processingStatus = document.getElementById("processing-status");

    const startProcessing = document.getElementById("start-processing");

    let processingInterval = null;

    function showToast(message) {

        toast.textContent = message;

        toast.classList.add("show");

        clearTimeout(showToast.timeout);

        showToast.timeout = setTimeout(function () {

            toast.classList.remove("show");

        }, 2500);
    }

    document.getElementById("demo-save").addEventListener("click", function () {

        showToast("Exemplo: dados salvos com sucesso!");

    });

    document.getElementById("demo-add").addEventListener("click", function () {

        showToast("Exemplo: item adicionado!");

    });

    document.getElementById("demo-cancel").addEventListener("click", function () {

        showToast("Ação cancelada.");

    });

    document.getElementById("demo-delete").addEventListener("click", function () {

        openDeleteModal();

    });

    function openDeleteModal() {

        deleteModal.hidden = false;

    }

    function closeDeleteModal() {

        deleteModal.hidden = true;

    }


    document.getElementById("cancel-delete").addEventListener("click", function () {

        showToast("Exclusão cancelada.");

    });


    document.getElementById("confirm-delete").addEventListener("click", function () {

        openDeleteModal();

    });


    document.getElementById("modal-cancel").addEventListener("click", function () {

        closeDeleteModal();

        showToast("Exclusão cancelada.");

    });

    document.getElementById("modal-confirm").addEventListener("click", function () {

        closeDeleteModal();

        showToast("Exemplo: produto excluído com sucesso!");

    });


    deleteModal.addEventListener("click", function (event) {

        if (event.target === deleteModal) {

            closeDeleteModal();

        }

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape" && !deleteModal.hidden) {

            closeDeleteModal();

        }

    });

    function runProcessing() {

        if (processingInterval) {

            return;
        }

        let progress = 0;

        progressFill.style.width = "0%";

        processingTitle.textContent = "Carregando produtos...";

        processingStatus.textContent = "Processando...";

        startProcessing.disabled = true;

        startProcessing.textContent = "Carregando...";

        processingInterval = setInterval(function () {

            progress += 10;

            progressFill.style.width = progress + "%";

            if (progress >= 100) {

                clearInterval(processingInterval);

                processingInterval = null;

                processingTitle.textContent = "Produtos carregados!";

                processingStatus.textContent = "Processamento concluído.";

                startProcessing.disabled = false;

                startProcessing.textContent = "Testar novamente";

                showToast("Carregamento de demonstração concluído.");

            }

        }, 180);

    }

    startProcessing.addEventListener("click", runProcessing);


    const requiredField = document.getElementById("required-field");

    requiredField.addEventListener("blur", function () {

        if (requiredField.value.trim() === "") {

            requiredField.style.borderColor = "#e8464e";

        } else {

            requiredField.style.borderColor = "#e5e8ee";

        }

    });

    requiredField.addEventListener("input", function () {

        requiredField.style.borderColor = "#e5e8ee";

    });


    const emailField = document.getElementById("email-field");

    emailField.addEventListener("input", function () {

        const emailIsValid =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value);

        if (emailIsValid) {

            emailField.style.borderColor = "#169b62";

            emailField.setAttribute("aria-invalid", "false");

        } else {

            emailField.style.borderColor = "#e46a70";

            emailField.setAttribute("aria-invalid", "true");

        }

    });

    if (window.lucide) {

        window.lucide.createIcons();

    }

});
