'use strict';

/* ==========================================================================
   Лабораторная работа №6 (6.a + 6.b) — контроллер и глобальный модуль
   Вариант 13: АИС «Электронный реестр помещений»

   Текущий пользователь задаётся константой CURRENT_USER.
   Чтобы проверить гостевой режим, замените значение на null:
     const CURRENT_USER = null;
   либо выполните в консоли: PremisesApp.setUser(null);
   ========================================================================== */

const CURRENT_USER = {
  name: 'Иванов Алексей Андреевич',
  role: 'Администратор',
  login: 'admin',
};

const collection = new PremiseCollection(INITIAL_PREMISES);

const view = new PremisesView(collection, {
  user: CURRENT_USER,
  top: 6,
  filter: { sortBy: 'createdAt', sortOrder: 'desc' },
});

function nextId() {
  let number = 1;
  let id = '';
  do {
    id = `PR-${String(number).padStart(3, '0')}`;
    number += 1;
  } while (collection.getObj(id));
  return id;
}

function describeError() {
  return 'объект не прошёл проверку: проверьте обязательные поля, номер помещения, площадь, стоимость, статус и вид ремонта.';
}

const PremisesApp = {
  /* ====================== 6.a. Методы коллекции ====================== */

  getObjs(skip, top, filterConfig) {
    return collection.getObjs(skip, top, filterConfig);
  },

  getObj(id) {
    return collection.getObj(id);
  },

  validateObj(obj) {
    return collection.validateObj(obj);
  },

  count(filterConfig) {
    return collection.count(filterConfig);
  },

  addObj(obj) {
    const ok = collection.addObj(obj);
    if (ok) {
      view.refresh();
      view.showMessage(`Объект ${obj.id} добавлен в коллекцию.`, 'success');
    } else {
      view.showMessage(`Не удалось добавить объект: ${describeError()}`, 'error');
    }
    return ok;
  },

  editObj(id, patch) {
    const ok = collection.editObj(id, patch);
    if (ok) {
      view.refresh();
      view.showMessage(`Объект ${id} изменён.`, 'success');
      if (view.state.detailId === id) {
        const updated = collection.getObj(id);
        if (updated) view.renderDetails(updated);
      }
    } else {
      view.showMessage(
        `Не удалось изменить объект ${id}: проверьте поля (id, author и createdAt изменять нельзя).`,
        'error'
      );
    }
    return ok;
  },

  removeObj(id) {
    const ok = collection.removeObj(id);
    if (ok) {
      view.refresh();
      view.showMessage(`Объект ${id} удалён из коллекции.`, 'success');
      if (view.state.detailId === id || view.state.editingId === id) {
        view.state.detailId = null;
        view.state.editingId = null;
      }
    } else {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
    }
    return ok;
  },

  addAll(objs) {
    const added = collection.addAll(objs);
    view.refresh();
    view.showMessage(`Добавлено объектов: ${added.length}.`, added.length ? 'success' : 'warning');
    return added;
  },

  clear() {
    collection.clear();
    view.state.skip = 0;
    view.state.detailId = null;
    view.state.editingId = null;
    view.refresh();
    view.showMessage('Коллекция очищена.', 'warning');
    return true;
  },

  /* ====================== 6.b. Работа с DOM ====================== */

  refresh() {
    view.refresh();
    return true;
  },

  showRegistry() {
    view.showScreen('registry');
    return true;
  },

  showDetails(id) {
    const obj = collection.getObj(id);
    if (!obj) {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
      return false;
    }
    view.renderDetails(obj);
    view.showScreen('details');
    return true;
  },

  openAddForm() {
    view.openForm('add', null);
    view.showScreen('form');
    return true;
  },

  openEditForm(id) {
    const obj = collection.getObj(id);
    if (!obj) {
      view.showMessage(`Объект с id «${id}» не найден.`, 'error');
      return false;
    }
    view.openForm('edit', obj);
    view.showScreen('form');
    return true;
  },

  submitForm() {
    const data = view.readForm();
    if (view.state.formMode === 'edit' && view.state.editingId) {
      const ok = PremisesApp.editObj(view.state.editingId, data);
      if (ok) {
        view.showScreen('registry');
      }
      return ok;
    }

    const newObj = {
      id: nextId(),
      description: data.description,
      createdAt: new Date(),
      author: view.state.user ? view.state.user.name : 'Неизвестный автор',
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
      view.refresh();
      view.showMessage(`Объект ${newObj.id} добавлен в коллекцию.`, 'success');
      view.showScreen('registry');
    } else {
      view.showMessage(`Не удалось сохранить помещение: ${describeError()}`, 'error');
    }
    return ok;
  },

  applyFilters(filterConfig) {
    view.setFilter(filterConfig);
    return collection.count(view.state.filter);
  },

  applyFiltersFromUI() {
    const config = view.readFilterForm();
    const found = PremisesApp.applyFilters(config);
    view.showMessage(`Фильтр применён: найдено помещений — ${found}.`, 'info');
    return found;
  },

  resetFilters() {
    PremisesApp.applyFilters({ sortBy: 'createdAt', sortOrder: 'desc' });
    view.clearMessage();
    return collection.count(view.state.filter);
  },

  setPage(skip, top) {
    const ok = view.setPage(skip, top);
    if (!ok) {
      view.showMessage('Некорректные параметры пагинации: skip ≥ 0, top > 0, оба целые числа.', 'error');
    }
    return ok;
  },

  setUser(user) {
    if (user !== null && user !== undefined) {
      if (typeof user !== 'object' || typeof user.name !== 'string' || typeof user.role !== 'string') {
        view.showMessage('Пользователь должен быть объектом вида { name, role } или null.', 'error');
        return view.state.user;
      }
    }
    view.setUser(user || null);
    if (user) {
      view.showMessage(`Текущий пользователь: ${user.name} (${user.role}).`, 'info');
    } else {
      view.showMessage('Гостевой режим: доступен только просмотр, кнопки изменения скрыты.', 'warning');
    }
    return view.state.user;
  },

  getUser() {
    return view.state.user;
  },

  login(login, password) {
    const accounts = {
      admin: { password: 'admin123', user: { name: 'Иванов Алексей Андреевич', role: 'Администратор', login: 'admin' } },
      director: { password: 'director123', user: { name: 'Петров Виктор Иванович', role: 'Директор', login: 'director' } },
      manager: { password: 'manager123', user: { name: 'Сидорова Ксения Олеговна', role: 'Руководитель', login: 'manager' } },
    };
    const account = accounts[login];
    if (account && account.password === password) {
      view.setUser(account.user);
      view.showMessage(`Вход выполнен: ${account.user.name} (${account.user.role}).`, 'success');
      return true;
    }
    view.showMessage('Неверный логин или пароль.', 'error');
    return false;
  },

  logout() {
    view.setUser(null);
    view.showMessage('Гостевой режим: доступен только просмотр, кнопки изменения скрыты.', 'warning');
    return true;
  },

  showError(message) {
    view.showMessage(message || 'Недостаточно прав для выполнения операции.', 'error');
    return false;
  },

  getState() {
    return {
      skip: view.state.skip,
      top: view.state.top,
      filter: { ...view.state.filter },
      user: view.state.user ? { ...view.state.user } : null,
      formMode: view.state.formMode,
      editingId: view.state.editingId,
      detailId: view.state.detailId,
    };
  },
};

window.PremisesApp = PremisesApp;
window.premisesCollection = collection;
window.premisesView = view;
