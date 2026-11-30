document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("settings-form");

    const discardButton = document.getElementById("discard-settings");

    const toast = document.getElementById("settings-toast");

    const tabs = document.querySelectorAll(".settings-tab");

    const basicPanel = document.getElementById("basic-panel");

    const comingSoonPanel = document.getElementById("coming-soon-panel");

    const storageKey = "omnipoint-configuracoes";


    const defaultSettings = {
        language: "Português (Brasil)",
        timezone: "América/São_Paulo",
        dateFormat: "DD/MM/AAAA",
        timeFormat: "24 horas",
        informationalNotices: "Mostrar dicas rápidas no painel",
        visualTheme: "Claro",
        showTips: true,
        openManual: false
    };


    function getFormSettings() {

        return {
            language: document.getElementById("language").value,
            timezone: document.getElementById("timezone").value,
            dateFormat: document.getElementById("date-format").value,
            timeFormat: document.getElementById("time-format").value,
            informationalNotices: document.getElementById("informational-notices").value,
            visualTheme: document.getElementById("visual-theme").value,

            showTips: document.getElementById("show-tips").checked,
            openManual: document.getElementById("open-manual").checked
        };
    }


    function applySettings(settings) {

        document.getElementById("language").value =
            settings.language;

        document.getElementById("timezone").value =
            settings.timezone;

        document.getElementById("date-format").value =
            settings.dateFormat;

        document.getElementById("time-format").value =
            settings.timeFormat;

        document.getElementById("informational-notices").value =
            settings.informationalNotices;

        document.getElementById("visual-theme").value =
            settings.visualTheme;

        document.getElementById("show-tips").checked =
            settings.showTips;

        document.getElementById("open-manual").checked =
            settings.openManual;
    }

    function loadSettings() {

        try {

            const savedSettings = localStorage.getItem(storageKey);

            if (savedSettings) {

                const parsedSettings = JSON.parse(savedSettings);

                return {
                    ...defaultSettings,
                    ...parsedSettings
                };
            }

        } catch (error) {

            console.error(
                "Erro ao carregar configurações:",
                error
            );
        }

        return { ...defaultSettings };
    }

    let savedSettings = loadSettings();

    applySettings(savedSettings);

    function showToast(message) {

        toast.textContent = message;

        toast.classList.add("show");

        clearTimeout(showToast.timeout);

        showToast.timeout = setTimeout(function () {

            toast.classList.remove("show");

        }, 2500);
    }


    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const currentSettings = getFormSettings();

        try {

            localStorage.setItem(
                storageKey,
                JSON.stringify(currentSettings)
            );

            savedSettings = { ...currentSettings };

            showToast("Configurações salvas com sucesso!");

        } catch (error) {

            console.error(
                "Erro ao salvar configurações:",
                error
            );

            showToast("Não foi possível salvar as configurações.");
        }

    });

    discardButton.addEventListener("click", function () {

        applySettings(savedSettings);

        showToast("Alterações descartadas.");
    });

    tabs.forEach(function (tab) {

        tab.addEventListener("click", function () {

            const selectedTab = tab.dataset.tab;

            tabs.forEach(function (item) {

                item.classList.remove("active");

            });

            tab.classList.add("active");

            if (selectedTab === "basic") {

                basicPanel.hidden = false;

                comingSoonPanel.hidden = true;

            } else {

                basicPanel.hidden = true;

                comingSoonPanel.hidden = false;
            }

        });

    });

    if (window.lucide) {

        window.lucide.createIcons();

    }

});
