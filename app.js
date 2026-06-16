// app.js — исправлено создание целей
(function () {
  const STORAGE_KEY = "bodyMeasurements";
  const GOALS_KEY = "userGoals";
  const TAB_KEY = "activeTab";

  // DOM элементы
  const form = document.getElementById("measureForm");
  const dateInput = document.getElementById("dateInput");
  const weightInput = document.getElementById("weightInput");
  const armInput = document.getElementById("armInput");
  const chestInput = document.getElementById("chestInput");
  const waistInput = document.getElementById("waistInput");
  const bellyInput = document.getElementById("bellyInput");
  const hipsInput = document.getElementById("hipsInput");
  const thighInput = document.getElementById("thighInput");
  const historyCards = document.getElementById("historyCards");
  const paramSelect = document.getElementById("paramSelect");
  const resetBtn = document.getElementById("resetBtn");
  const chartContainer = document.getElementById("chartContainer");
  const chartEmpty = document.getElementById("chartEmpty");

  // Цели
  const goalForm = document.getElementById("goalForm");
  const goalType = document.getElementById("goalType");
  const goalTarget = document.getElementById("goalTarget");
  const goalDeadline = document.getElementById("goalDeadline");
  const goalsList = document.getElementById("goalsList");

  // Модалка
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalClose = document.querySelector(".modal-close");
  const modalConfirm = document.querySelector(".modal-confirm");

  let mainChart = null;

  // --- Глобальная функция для переключения вкладок ---
  window.switchTab = function (tabName) {
    document.querySelectorAll(".tab-content").forEach((tab) => {
      tab.classList.remove("active");
    });

    const target = document.getElementById(`tab-${tabName}`);
    if (target) {
      target.classList.add("active");
    }

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.remove("active");
      if (btn.getAttribute("onclick") === `switchTab('${tabName}')`) {
        btn.classList.add("active");
      }
    });

    localStorage.setItem(TAB_KEY, tabName);

    if (tabName === "history") {
      renderHistory();
    } else if (tabName === "goals") {
      renderGoals();
    } else if (tabName === "dashboard") {
      updateChart();
    }
  };

  // --- Восстановление активной вкладки ---
  function restoreActiveTab() {
    const savedTab = localStorage.getItem(TAB_KEY) || "dashboard";
    switchTab(savedTab);
  }

  // --- Работа с данными ---
  function getMeasurements() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveMeasurements(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function getGoals() {
    try {
      const data = JSON.parse(localStorage.getItem(GOALS_KEY));
      // Проверяем, что это массив, если нет - возвращаем пустой массив
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveGoals(data) {
    // Убеждаемся, что сохраняем массив
    const goalsArray = Array.isArray(data) ? data : [];
    localStorage.setItem(GOALS_KEY, JSON.stringify(goalsArray));
  }

  function genId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
  }

  // --- Модальное окно ---
  function showModal(title, message, type = "info") {
    modalTitle.textContent = title;
    modalBody.textContent = message;
    modal.classList.add("active");

    if (type === "confirm") {
      return new Promise((resolve) => {
        modalConfirm.textContent = "Подтвердить";
        modalConfirm.onclick = () => {
          modal.classList.remove("active");
          resolve(true);
        };
        modalClose.onclick = () => {
          modal.classList.remove("active");
          resolve(false);
        };
      });
    } else {
      return new Promise((resolve) => {
        modalConfirm.textContent = "OK";
        modalConfirm.onclick = () => {
          modal.classList.remove("active");
          resolve(true);
        };
        modalClose.onclick = () => {
          modal.classList.remove("active");
          resolve(false);
        };
      });
    }
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.remove("active");
    }
  });

  // --- Рендер истории ---
  function renderHistory() {
    const data = getMeasurements();
    if (data.length === 0) {
      historyCards.innerHTML = `
        <div class="history-empty">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            <path d="M12 8v4l3 3"/>
          </svg>
          <p>Нет данных для отображения</p>
          <span>Добавьте первый замер на главной странице</span>
        </div>
      `;
      return;
    }

    const sorted = [...data].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );

    let cardsHtml = "";
    sorted.forEach((item) => {
      const params = [
        { label: "Вес", value: item.weight },
        { label: "Рука", value: item.arm },
        { label: "Грудь", value: item.chest },
        { label: "Талия", value: item.waist },
        { label: "Живот", value: item.belly },
        { label: "Бёдра", value: item.hips },
        { label: "Ляжка", value: item.thigh },
      ];

      const paramsHtml = params
        .filter((p) => p.value !== null && p.value !== undefined)
        .map(
          (p) =>
            `<span class="history-card-param"><span class="label">${p.label}:</span> <span class="value">${p.value}</span></span>`,
        )
        .join("");

      cardsHtml += `
        <div class="history-card-item" data-id="${item.id}">
          <div class="history-card-date">${item.date}</div>
          <div class="history-card-params">${paramsHtml}</div>
          <div class="history-card-actions">
            <button class="edit-btn" data-id="${item.id}">✎</button>
            <button class="delete-btn" data-id="${item.id}">✕</button>
          </div>
        </div>
      `;
    });
    historyCards.innerHTML = cardsHtml;

    document.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const confirmed = await showModal(
          "Удаление записи",
          "Вы уверены, что хотите удалить эту запись?",
          "confirm",
        );
        if (confirmed) {
          let records = getMeasurements();
          records = records.filter((r) => r.id !== id);
          saveMeasurements(records);
          renderHistory();
          updateChart();
          renderGoals();
        }
      });
    });

    document.querySelectorAll(".edit-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        editRecord(id);
      });
    });
  }

  function editRecord(id) {
    const records = getMeasurements();
    const record = records.find((r) => r.id === id);
    if (!record) return;

    dateInput.value = record.date;
    weightInput.value = record.weight ?? "";
    armInput.value = record.arm ?? "";
    chestInput.value = record.chest ?? "";
    waistInput.value = record.waist ?? "";
    bellyInput.value = record.belly ?? "";
    hipsInput.value = record.hips ?? "";
    thighInput.value = record.thigh ?? "";

    const updated = records.filter((r) => r.id !== id);
    saveMeasurements(updated);
    renderHistory();
    updateChart();
    renderGoals();
    form.scrollIntoView({ behavior: "smooth", block: "center" });

    switchTab("dashboard");
  }

  // --- Рендер целей ---
  function renderGoals() {
    const goals = getGoals();

    if (!goals || goals.length === 0) {
      goalsList.innerHTML = `
        <div class="goals-empty">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <p>Нет данных для отображения</p>
          <span>Создайте первую цель, чтобы отслеживать прогресс</span>
        </div>
      `;
      return;
    }

    const paramNames = {
      weight: "Вес",
      arm: "Рука",
      chest: "Грудь",
      waist: "Талия",
      belly: "Живот",
      hips: "Бёдра",
      thigh: "Ляжка",
    };

    const measurements = getMeasurements();
    const latest =
      measurements.length > 0
        ? [...measurements].sort(
            (a, b) => new Date(b.date) - new Date(a.date),
          )[0]
        : null;

    let html = "";
    goals.forEach((goal) => {
      const currentValue = latest ? latest[goal.type] : null;
      const progress =
        currentValue !== null && currentValue !== undefined
          ? Math.min(Math.round((currentValue / goal.target) * 100), 100)
          : 0;

      const isOverdue = new Date(goal.deadline) < new Date();
      const daysLeft = Math.ceil(
        (new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24),
      );

      html += `
        <div class="goal-card" data-id="${goal.id}">
          <div class="goal-info">
            <div class="goal-name">${paramNames[goal.type] || goal.type}</div>
            <div class="goal-details">
              <span>Текущий: <strong>${currentValue !== null && currentValue !== undefined ? currentValue : "—"}</strong></span>
              <span>Цель: <strong>${goal.target}</strong></span>
              <span>Дедлайн: <strong>${goal.deadline}</strong></span>
              <span class="goal-timer">${daysLeft > 0 ? `⏱ ${daysLeft} дн.` : "⏰ Срок истек"}</span>
            </div>
            <div class="goal-progress-bar">
              <div class="goal-progress-fill ${isOverdue ? "overdue" : ""}" style="width: ${progress}%"></div>
            </div>
          </div>
          <div class="goal-actions">
            <button class="btn-danger delete-goal" data-id="${goal.id}">Удалить</button>
          </div>
        </div>
      `;
    });
    goalsList.innerHTML = html;

    document.querySelectorAll(".delete-goal").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const confirmed = await showModal(
          "Удаление цели",
          "Вы уверены, что хотите удалить эту цель?",
          "confirm",
        );
        if (confirmed) {
          let goals = getGoals();
          goals = goals.filter((g) => g.id !== id);
          saveGoals(goals);
          renderGoals();
        }
      });
    });
  }

  // --- График ---
  function updateChart() {
    const data = getMeasurements();

    if (data.length === 0) {
      if (mainChart) {
        mainChart.destroy();
        mainChart = null;
      }
      chartEmpty.classList.add("show");
      document.getElementById("mainChart").style.display = "none";
      return;
    } else {
      chartEmpty.classList.remove("show");
      document.getElementById("mainChart").style.display = "block";
    }

    const sorted = [...data].sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );
    const labels = sorted.map((d) => d.date);

    const colors = {
      weight: "#2563eb",
      arm: "#0891b2",
      chest: "#7c3aed",
      waist: "#d97706",
      belly: "#dc2626",
      hips: "#16a34a",
      thigh: "#c026d3",
    };
    const paramMap = {
      weight: "Вес",
      arm: "Рука",
      chest: "Грудь",
      waist: "Талия",
      belly: "Живот",
      hips: "Бёдра",
      thigh: "Ляжка",
    };
    const selected = paramSelect.value;

    const allParams = [
      "weight",
      "arm",
      "chest",
      "waist",
      "belly",
      "hips",
      "thigh",
    ];
    let activeParams = allParams;
    if (selected !== "all") {
      activeParams = [selected];
    }

    const datasets = [];
    activeParams.forEach((key) => {
      const values = sorted.map((d) => d[key] ?? null);
      const isActive = selected === "all" || selected === key;
      const color = isActive ? colors[key] : "#cbd5e1";
      const borderWidth = isActive ? 3 : 1.5;
      const pointRadius = isActive ? 4 : 2;
      const label = paramMap[key] || key;
      datasets.push({
        label: label,
        data: values,
        borderColor: color,
        backgroundColor: color + "30",
        borderWidth: borderWidth,
        pointRadius: pointRadius,
        pointBackgroundColor: color,
        tension: 0.2,
        spanGaps: false,
        fill: false,
      });
    });

    if (mainChart) {
      mainChart.destroy();
    }

    const ctx = document.getElementById("mainChart").getContext("2d");
    mainChart = new Chart(ctx, {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { usePointStyle: true, padding: 12, font: { size: 11 } },
          },
          tooltip: { mode: "index", intersect: false },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 10, font: { size: 10 } },
          },
          y: {
            beginAtZero: false,
            grid: { color: "#e9edf3" },
            ticks: { font: { size: 10 } },
          },
        },
        interaction: { mode: "nearest", intersect: false },
      },
    });
  }

  // --- Обработка формы замера ---
  async function handleFormSubmit(e) {
    e.preventDefault();
    const date = dateInput.value;
    if (!date) {
      await showModal("Ошибка", "Выберите дату");
      return;
    }
    const weight = parseFloat(weightInput.value);
    if (!weight || weight < 20) {
      await showModal("Ошибка", "Введите корректный вес (мин 20 кг)");
      return;
    }

    const arm = armInput.value ? parseFloat(armInput.value) : null;
    const chest = chestInput.value ? parseFloat(chestInput.value) : null;
    const waist = waistInput.value ? parseFloat(waistInput.value) : null;
    const belly = bellyInput.value ? parseFloat(bellyInput.value) : null;
    const hips = hipsInput.value ? parseFloat(hipsInput.value) : null;
    const thigh = thighInput.value ? parseFloat(thighInput.value) : null;

    const hasParams = arm || chest || waist || belly || hips || thigh;
    if (!hasParams) {
      await showModal(
        "Ошибка",
        "Добавьте хотя бы один параметр кроме веса (рука, грудь, талия, живот, бёдра или ляжка)",
      );
      return;
    }

    const records = getMeasurements();
    const exist = records.find((r) => r.date === date);
    if (exist) {
      const confirmed = await showModal(
        "Запись существует",
        `Запись за ${date} уже существует. Заменить её?`,
        "confirm",
      );
      if (!confirmed) return;
      const filtered = records.filter((r) => r.date !== date);
      saveMeasurements(filtered);
    }

    const newRecord = {
      id: genId(),
      date,
      weight,
      arm,
      chest,
      waist,
      belly,
      hips,
      thigh,
    };
    const updated = [...getMeasurements(), newRecord];
    saveMeasurements(updated);
    renderHistory();
    updateChart();
    renderGoals();
    form.reset();
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;

    await showModal("Успешно", "Замер сохранен!");
  }

  // --- Обработка формы цели ---
  async function handleGoalSubmit(e) {
    e.preventDefault();
    const type = goalType.value;
    const target = parseFloat(goalTarget.value);
    const deadline = goalDeadline.value;

    if (!target || target < 1) {
      await showModal("Ошибка", "Введите корректное целевое значение");
      return;
    }
    if (!deadline) {
      await showModal("Ошибка", "Выберите дедлайн");
      return;
    }

    // Получаем текущий массив целей (гарантированно массив)
    let goals = getGoals();

    // Создаем новую цель
    const newGoal = {
      id: genId(),
      type: type,
      target: target,
      deadline: deadline,
      createdAt: new Date().toISOString(),
    };

    // Добавляем в массив
    goals.push(newGoal);

    // Сохраняем
    saveGoals(goals);

    // Обновляем отображение
    renderGoals();

    // Очищаем форму
    goalForm.reset();

    await showModal("Успешно", "Цель добавлена!");
  }

  // --- Сброс ---
  async function resetAll() {
    const confirmed = await showModal(
      "Сброс данных",
      "Удалить все замеры и цели?",
      "confirm",
    );
    if (confirmed) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(GOALS_KEY);
      renderHistory();
      updateChart();
      renderGoals();
    }
  }

  // --- Инициализация ---
  function init() {
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;

    // Сразу рендерим все секции
    renderHistory();
    updateChart();
    renderGoals();

    // Восстанавливаем активную вкладку
    restoreActiveTab();

    form.addEventListener("submit", handleFormSubmit);
    goalForm.addEventListener("submit", handleGoalSubmit);
    resetBtn.addEventListener("click", resetAll);
    paramSelect.addEventListener("change", updateChart);

    setInterval(() => {
      renderGoals();
    }, 60000);
  }

  // Запускаем
  document.addEventListener("DOMContentLoaded", init);
})();
