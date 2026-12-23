'use strict';

/* ==========================================================================
   Лабораторная работа №7 — контроллер (Controller, MVC)
   Вариант 13: АИС «Электронный реестр помещений»

   Контроллер оформлен как замыкание IIFE: снаружи (в глобальной области)
   не появляется ни одной функции или переменной контроллера. Он подписывается
   на события форм, кнопок и делегированные события динамического списка,
   вызывает методы модели и представления.
   ========================================================================== */

(function () {
  const SESSION_KEY = 'premises_session_v1';

  const ACCOUNTS = {
    admin: {
      password: 'admin123',
      user: { name: 'Иванов Алексей Андреевич', role: 'Администратор', login: 'admin' },
    },
    director: {
      password: 'director123',
      user: { name: 'Петров Виктор Иванович', role: 'Директор', login: 'director' },
    },
    manager: {
      password: 'manager123',
      user: { name: 'Сидорова Ксения Олеговна', role: 'Руководитель', login: 'manager' },
    },
  };

  /* ---------- хранилище: модель + восстановление один раз на старте ---------- */

  const collection = new PremiseCollection();
  const restoredCount = collection.restore();
  if (restoredCount === null) {
    collection.addAll(INITIAL_PREMISES);
    collection.save();
  }

  function currentUserFromSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const user = JSON.parse(raw);
      if (
        user &&
        typeof user.name === 'string' &&
        typeof user.role === 'string' &&
        typeof user.login === 'string'
      ) {
        return user;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  function saveSession(user) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } catch (error) {
      /* сессия не сохранится, но приложение продолжит работать */
    }
  }

  function removeSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* игнорируем недоступность localStorage */
    }
  }

  let currentUser = currentUserFromSession();
  const view = new PremisesView(collection, { top: 10, user: currentUser });

  /* ---------- вспомогательные функции ---------- */

  function canEdit(user) {
    return Boolean(user && (user.role === 'Администратор' || user.role === 'Директор'));
  }

  function canDelete(user) {
    return Boolean(user && user.role === 'Администратор');
  }

  function nextId() {
    const used = new Set(collection.getAll().map((obj) => obj.id));
    let number = 1;
    let id = '';
    do {
      id = `PR-${String(number).padStart(3, '0')}`;
      number += 1;
    } while (used.has(id));
    return id;
  }

  function describeError() {
    return 'проверьте обязательные поля, уникальность полного номера, площадь, стоимость, статус и вид ремонта.';
  }

  function formatDateInput(value) {
    if (!value) return '—';
    const parts = String(value).split('-');
    if (parts.length !== 3) return String(value);
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }

  function showRegistry() {
    if (!currentUser) {
      view.showScreen('login');
      return false;
    }
    view.clearMessage();
    view.showScreen('registry');
    return true;
  }

  function showReports() {
    if (!currentUser) {
      view.showScreen('login');
      return false;
    }
    view.clearMessage();
    view.showScreen('reports');
    return true;
  }

  function showDetails(id) {
    const obj = collection.getObj(id);
    if (!obj) {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
      return false;
    }
    view.clearMessage();
    view.renderDetails(obj);
    view.showScreen('details');
    return true;
  }

  function openAddForm() {
    if (!canEdit(currentUser)) {
      view.showMessage('Недостаточно прав для добавления помещения.', 'error');
      return false;
    }
    view.clearMessage();
    view.openForm('add', null);
    view.showScreen('form');
    return true;
  }

  function openEditForm(id) {
    if (!canEdit(currentUser)) {
      view.showMessage('Недостаточно прав для редактирования помещения.', 'error');
      return false;
    }
    const obj = collection.getObj(id);
    if (!obj) {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
      return false;
    }
    view.clearMessage();
    view.openForm('edit', obj);
    view.showScreen('form');
    return true;
  }

  function openDeleteDialog(id) {
    if (!canDelete(currentUser)) {
      view.showMessage('Недостаточно прав для удаления помещения.', 'error');
      return false;
    }
    const obj = collection.getObj(id);
    if (!obj) {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
      return false;
    }
    view.openDeleteDialog(obj);
    return true;
  }

  function submitPremiseForm() {
    if (!currentUser) {
      view.showMessage('Сначала войдите в систему.', 'warning');
      view.showScreen('login');
      return false;
    }
    if (!canEdit(currentUser)) {
      view.showMessage('Недостаточно прав для сохранения помещения.', 'error');
      return false;
    }

    const data = view.readForm();

    if (view.state.formMode === 'edit' && view.state.editingId) {
      const id = view.state.editingId;
      const ok = collection.editObj(id, data);
      if (ok) {
        const updated = collection.getObj(id);
        view.refresh();
        view.showScreen('registry');
        view.showMessage(
          `Помещение ${updated ? updated.premiseNumber : id} изменено и сохранено в localStorage.`,
          'success'
        );
      } else {
        view.showMessage(`Не удалось сохранить изменения: ${describeError()}`, 'error');
      }
      return ok;
    }

    const newObj = {
      id: nextId(),
      description: data.description,
      createdAt: new Date(),
      author: currentUser.name,
      photoLink: data.photoLink,
      premiseNumber: data.premiseNumber,
      building: data.building,
      floor: data.floor,
      room: data.room,
      type: data.type,
      area: data.area,
      cost: data.cost,
      status: data.status,
      department: data.department,
      repairType: data.repairType,
    };

    const ok = collection.addObj(newObj);
    if (ok) {
      view.state.detailId = null;
      view.refresh();
      view.showScreen('registry');
      view.showMessage(
        `Помещение ${newObj.premiseNumber} (${newObj.id}) добавлено и сохранено в localStorage.`,
        'success'
      );
    } else {
      view.showMessage(`Не удалось добавить помещение: ${describeError()}`, 'error');
    }
    return ok;
  }

  /* ---------- отчёты варианта 13 ---------- */

  function buildTree(nodes) {
    const all = collection.getAll().filter(
      (obj) => obj.status !== 'Свободно' && obj.department !== 'Не закреплено'
    );
    return nodes.map((node) => {
      const own = all.filter((obj) => obj.department === node.name);
      return {
        name: node.name,
        ownCount: own.length,
        ownArea: own.reduce((sum, obj) => sum + obj.area, 0),
        children: buildTree(node.children || []),
      };
    });
  }

  function reportOnDate() {
    const dateValue = view.els.reportDate ? view.els.reportDate.value : '';
    if (!dateValue) {
      view.showMessage('Укажите дату для построения отчёта.', 'warning');
      return false;
    }
    const endOfDay = new Date(`${dateValue}T23:59:59`);
    if (Number.isNaN(endOfDay.getTime())) {
      view.showMessage('Некорректная дата отчёта.', 'error');
      return false;
    }
    const filtered = collection
      .getAll()
      .filter(
        (obj) =>
          obj.department !== 'Не закреплено' &&
          obj.status !== 'Свободно' &&
          obj.createdAt.getTime() <= endOfDay.getTime()
      );
    const map = new Map();
    for (const obj of filtered) {
      if (!map.has(obj.department)) map.set(obj.department, []);
      map.get(obj.department).push(obj);
    }
    const groups = Array.from(map.entries())
      .map(([department, list]) => ({
        department,
        premises: list.slice().sort((a, b) =>
          a.premiseNumber.localeCompare(b.premiseNumber, 'ru', { numeric: true })
        ),
      }))
      .sort((a, b) => a.department.localeCompare(b.department, 'ru'));
    view.renderReportOnDate(formatDateInput(dateValue), groups);
    view.clearMessage();
    return true;
  }

  function reportTree() {
    view.renderReportTree(buildTree(DEPARTMENT_TREE));
    view.clearMessage();
    return true;
  }

  function reportDynamics() {
    const department = view.els.reportDepartment ? view.els.reportDepartment.value : '';
    const yearFrom = Number(view.els.reportYearFrom ? view.els.reportYearFrom.value : '');
    const yearTo = Number(view.els.reportYearTo ? view.els.reportYearTo.value : '');
    if (!department) {
      view.showMessage('Выберите подразделение для отчёта.', 'warning');
      return false;
    }
    if (
      !Number.isInteger(yearFrom) ||
      !Number.isInteger(yearTo) ||
      yearFrom > yearTo ||
      yearFrom < 1900 ||
      yearTo > 2200
    ) {
      view.showMessage(
        'Проверьте период: год начала должен быть целым числом и не больше года окончания.',
        'error'
      );
      return false;
    }
    const all = collection.getAll().filter((obj) => obj.department === department);
    const rows = [];
    for (let year = yearFrom; year <= yearTo; year += 1) {
      const list = all.filter((obj) => obj.createdAt.getFullYear() === year);
      rows.push({
        year,
        count: list.length,
        area: list.reduce((sum, obj) => sum + obj.area, 0),
      });
    }
    view.renderReportDynamics(department, yearFrom, yearTo, rows);
    view.clearMessage();
    return true;
  }

  /* ---------- обработчики событий ---------- */

  function bindEvents() {
    /* Навигация: обычные ссылки-якоря превращаются в переключение экранов SPA */
    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const target = link.dataset.nav;
        if (target === 'registry') {
          showRegistry();
          const href = link.getAttribute('href') || '';
          if (href.startsWith('#') && href.length > 1) {
            const anchor = document.getElementById(href.slice(1));
            if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } else if (target === 'reports') {
          showReports();
        }
      });
    });

    /* Вход: форма обрабатывается по событию submit */
    if (view.els.loginForm) {
      view.els.loginForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const login = view.els.loginLogin ? view.els.loginLogin.value.trim() : '';
        const password = view.els.loginPassword ? view.els.loginPassword.value : '';
        if (!login || !password) {
          view.setLoginError('Введите логин и пароль.');
          return;
        }
        const account = ACCOUNTS[login];
        if (account && account.password === password) {
          currentUser = { ...account.user };
          saveSession(currentUser);
          view.setLoginError('');
          view.setUser(currentUser);
          view.clearMessage();
          view.showMessage(`Вход выполнен: ${currentUser.name} (${currentUser.role}).`, 'success');
          view.showScreen('registry');
          view.els.loginForm.reset();
        } else {
          view.setLoginError('Неверный логин или пароль.');
          view.showMessage('Неверный логин или пароль.', 'error');
          if (view.els.loginPassword) {
            view.els.loginPassword.focus();
            view.els.loginPassword.select();
          }
        }
      });
    }

    /* Выход из системы */
    if (view.els.logoutBtn) {
      view.els.logoutBtn.addEventListener('click', () => {
        currentUser = null;
        removeSession();
        view.setUser(null);
        view.setLoginError('');
        view.clearMessage();
        view.showMessage('Вы вышли из системы. Выполните вход снова.', 'info');
        view.showScreen('login');
      });
    }

    /* Кнопка добавления на главном экране */
    const addBtn = document.getElementById('add-premise-btn');
    if (addBtn) addBtn.addEventListener('click', () => openAddForm());

    /* Блок фильтров: отправка формы по submit, сброс — отдельной кнопкой */
    if (view.els.filterForm) {
      view.els.filterForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
          view.showScreen('login');
          return;
        }
        const config = view.readFilterForm();
        view.setFilter(config);
        const found = collection.count(config);
        view.showMessage(`Фильтр применён: найдено помещений — ${found}.`, 'info');
      });
    }
    if (view.els.filterResetBtn) {
      view.els.filterResetBtn.addEventListener('click', () => {
        if (view.els.filterForm) view.els.filterForm.reset();
        view.setFilter({ sortBy: 'createdAt', sortOrder: 'desc' });
        view.showMessage('Фильтры сброшены, показаны все помещения.', 'info');
      });
    }

    /* Форма добавления / редактирования: отправка по submit */
    if (view.els.form) {
      view.els.form.addEventListener('submit', (event) => {
        event.preventDefault();
        submitPremiseForm();
      });
    }
    if (view.els.formCancelBtn) {
      view.els.formCancelBtn.addEventListener('click', () => {
        showRegistry();
      });
    }

    /* Живое обновление полного номера по событию input */
    [view.els.formBuilding, view.els.formFloor, view.els.formRoom].forEach((input) => {
      if (input) input.addEventListener('input', () => view.updateNumberPreview());
    });

    /* Делегирование событий динамического списка помещений */
    if (view.els.list) {
      view.els.list.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;
        const { action, id } = button.dataset;
        if (action === 'view') showDetails(id);
        else if (action === 'edit') openEditForm(id);
        else if (action === 'delete') openDeleteDialog(id);
      });
    }

    /* Делегирование кнопки «Показать ещё 10» в блоке пагинации */
    if (view.els.pagination) {
      view.els.pagination.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action="load-more"]');
        if (!button) return;
        if (view.loadMore()) {
          view.showMessage('Загружены следующие 10 помещений.', 'info');
        }
      });
    }

    /* Кнопки карточки просмотра */
    if (view.els.detailEditBtn) {
      view.els.detailEditBtn.addEventListener('click', () => {
        const id = view.state.detailId;
        if (id) openEditForm(id);
      });
    }
    if (view.els.detailDeleteBtn) {
      view.els.detailDeleteBtn.addEventListener('click', () => {
        const id = view.state.detailId;
        if (id) openDeleteDialog(id);
      });
    }

    /* Диалог подтверждения удаления */
    if (view.els.deleteForm) {
      view.els.deleteForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const id = view.state.pendingDeleteId;
        if (!id) {
          view.closeDeleteDialog();
          return;
        }
        if (!canDelete(currentUser)) {
          view.closeDeleteDialog();
          view.showMessage('Недостаточно прав для удаления помещения.', 'error');
          return;
        }
        const obj = collection.getObj(id);
        const ok = collection.removeObj(id);
        view.closeDeleteDialog();
        if (ok) {
          if (view.state.detailId === id) {
            view.state.detailId = null;
            view.showScreen('registry');
          }
          view.refresh();
          view.showMessage(
            `Помещение ${obj ? obj.premiseNumber : id} удалено из коллекции и localStorage.`,
            'success'
          );
        } else {
          view.showMessage('Не удалось удалить помещение: запись не найдена.', 'error');
        }
      });
    }
    if (view.els.deleteCancelBtn) {
      view.els.deleteCancelBtn.addEventListener('click', () => view.closeDeleteDialog());
    }

    /* Формы отчётов */
    if (view.els.reportDateForm) {
      view.els.reportDateForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
          view.showScreen('login');
          return;
        }
        reportOnDate();
      });
    }
    if (view.els.reportTreeForm) {
      view.els.reportTreeForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
          view.showScreen('login');
          return;
        }
        reportTree();
      });
    }
    if (view.els.reportDynamicsForm) {
      view.els.reportDynamicsForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
          view.showScreen('login');
          return;
        }
        reportDynamics();
      });
    }
  }

  /* ---------- запуск приложения ---------- */

  function init() {
    bindEvents();
    if (currentUser) {
      view.showScreen('registry');
      if (restoredCount === null) {
        view.showMessage(
          'Демо-данные загружены (24 помещения) и сохранены в localStorage.',
          'info'
        );
      } else {
        view.showMessage(
          `Коллекция восстановлена из localStorage: объектов — ${restoredCount}.`,
          'info'
        );
      }
    } else {
      view.showScreen('login');
      view.clearMessage();
    }
  }

  init();
})();
