'use strict';

/* ==========================================================================
   Лабораторная работа №7 — представление (View, MVC)
   Класс PremisesView отвечает только за отображение данных в DOM и чтение
   значений из форм. Обработчики событий находятся в контроллере (controller.js).
   ========================================================================== */

class PremisesView {
  constructor(collection, options = {}) {
    this.collection = collection;
    this.state = {
      skip: 0,
      top: options.top || 10,
      filter: options.filter ? { ...options.filter } : { sortBy: 'createdAt', sortOrder: 'desc' },
      user: options.user !== undefined ? options.user : null,
      formMode: null,
      editingId: null,
      detailId: null,
      pendingDeleteId: null,
    };

    const byId = (id) => document.getElementById(id);
    this.els = {
      screens: {
        login: byId('login-screen'),
        registry: byId('registry-screen'),
        details: byId('details-screen'),
        form: byId('form-screen'),
        reports: byId('reports-screen'),
      },
      userAvatar: byId('user-avatar'),
      userName: byId('user-name'),
      userRole: byId('user-role'),
      logoutBtn: byId('logout-btn'),
      message: byId('message-area'),

      loginForm: byId('login-form'),
      loginLogin: byId('login-login'),
      loginPassword: byId('login-password'),
      loginError: byId('login-error'),

      statTotal: byId('stat-total'),
      statAssigned: byId('stat-assigned'),
      statFree: byId('stat-free'),
      statRepair: byId('stat-repair'),
      statArea: byId('stat-area'),
      statNote: byId('stat-note'),
      storageNote: byId('storage-note'),

      filterForm: byId('filter-form'),
      filterSearch: byId('filter-search'),
      filterBuilding: byId('filter-building'),
      filterType: byId('filter-type'),
      filterStatus: byId('filter-status'),
      filterDepartment: byId('filter-department'),
      filterAuthor: byId('filter-author'),
      filterResetBtn: byId('filter-reset-btn'),
      sortField: byId('sort-field'),
      sortOrder: byId('sort-order'),
      activeFilters: byId('active-filters'),
      resultMeta: byId('result-meta'),
      list: byId('premises-list'),
      pagination: byId('pagination'),

      detailTitle: byId('detail-title'),
      detailDescription: byId('detail-description'),
      detailStatus: byId('detail-status'),
      detailNumber: byId('detail-number'),
      detailType: byId('detail-type'),
      detailDepartment: byId('detail-department'),
      detailBuilding: byId('detail-building'),
      detailFloor: byId('detail-floor'),
      detailRoom: byId('detail-room'),
      detailArea: byId('detail-area'),
      detailCost: byId('detail-cost'),
      detailRepair: byId('detail-repair'),
      detailAuthor: byId('detail-author'),
      detailCreated: byId('detail-created'),
      detailPhoto: byId('detail-photo'),
      detailEditBtn: byId('detail-edit-btn'),
      detailDeleteBtn: byId('detail-delete-btn'),

      formTitle: byId('form-title'),
      form: byId('premise-form'),
      formDescription: byId('form-description'),
      formType: byId('form-type'),
      formBuilding: byId('form-building'),
      formFloor: byId('form-floor'),
      formRoom: byId('form-room'),
      formArea: byId('form-area'),
      formCost: byId('form-cost'),
      formStatus: byId('form-status'),
      formDepartment: byId('form-department'),
      formRepair: byId('form-repair'),
      formPhoto: byId('form-photo'),
      formNumberPreview: byId('form-number-preview'),
      formAuthorNote: byId('form-author-note'),
      formSaveBtn: byId('form-save-btn'),
      formCancelBtn: byId('form-cancel-btn'),

      deleteDialog: byId('delete-dialog'),
      deleteForm: byId('delete-form'),
      deleteDialogText: byId('delete-dialog-text'),
      deleteCancelBtn: byId('delete-cancel-btn'),

      reportDateForm: byId('report-date-form'),
      reportDate: byId('report-date'),
      reportTreeForm: byId('report-tree-form'),
      reportDynamicsForm: byId('report-dynamics-form'),
      reportDepartment: byId('report-department'),
      reportYearFrom: byId('report-year-from'),
      reportYearTo: byId('report-year-to'),
      reportOutput: byId('report-output'),
    };

    this.refresh();
  }

  /* ---------- служебные (приватные) методы ---------- */

  _initials(name) {
    if (!name) return '?';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  _formatDate(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return '—';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}.${d.getFullYear()}`;
  }

  _formatMoney(value) {
    return `${Number(value).toLocaleString('ru-RU')} руб.`;
  }

  _canEdit() {
    const user = this.state.user;
    return Boolean(user && (user.role === 'Администратор' || user.role === 'Директор'));
  }

  _canDelete() {
    const user = this.state.user;
    return Boolean(user && user.role === 'Администратор');
  }

  _badgeForStatus(status) {
    const span = document.createElement('span');
    span.className = 'badge';
    if (status === 'Закреплено') span.classList.add('badge-success');
    else if (status === 'В ремонте') span.classList.add('badge-warning');
    else span.classList.add('badge-neutral');
    span.textContent = status;
    return span;
  }

  _actionButton(label, action, id, className, permission) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn btn-sm ${className}`;
    button.textContent = label;
    button.dataset.action = action;
    button.dataset.id = id;
    button.setAttribute('aria-label', `${label}: ${id}`);
    if (permission === 'edit') button.dataset.editOnly = '';
    if (permission === 'delete') button.dataset.deleteOnly = '';
    return button;
  }

  _fillSelect(select, items, placeholder, selectedValue) {
    if (!select) return;
    select.replaceChildren();
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = placeholder;
    select.append(empty);

    for (const item of items) {
      const option = document.createElement('option');
      option.value = String(item.value);
      option.textContent = String(item.label);
      select.append(option);
    }

    if (selectedValue !== undefined && selectedValue !== null && selectedValue !== '') {
      const normalized = String(selectedValue);
      if (Array.from(select.options).some((option) => option.value === normalized)) {
        select.value = normalized;
      }
    }
  }

  _syncFilterControls() {
    const filter = this.state.filter || {};
    const setValue = (element, value) => {
      if (!element) return;
      element.value = value === undefined || value === null ? '' : String(value);
    };
    setValue(this.els.filterSearch, filter.search || '');
    setValue(this.els.filterBuilding, filter.building || '');
    setValue(this.els.filterType, filter.type || '');
    setValue(this.els.filterStatus, filter.status || '');
    setValue(this.els.filterDepartment, filter.department || '');
    setValue(this.els.filterAuthor, filter.author || '');
    setValue(this.els.sortField, filter.sortBy || 'id');
    setValue(this.els.sortOrder, filter.sortOrder || 'asc');
  }

  _applyPermissions() {
    const user = this.state.user;
    const canEdit = this._canEdit();
    const canDelete = this._canDelete();

    document.querySelectorAll('[data-auth-only]').forEach((el) => {
      el.hidden = !user;
    });
    document.querySelectorAll('[data-edit-only]').forEach((el) => {
      el.hidden = !canEdit;
    });
    document.querySelectorAll('[data-delete-only]').forEach((el) => {
      el.hidden = !canDelete;
    });
    if (this.els.logoutBtn) this.els.logoutBtn.hidden = !user;
  }

  _createRecordCard(obj) {
    const li = document.createElement('li');
    li.className = 'record-card';
    li.dataset.id = obj.id;

    const number = document.createElement('span');
    number.className = 'record-number';
    number.textContent = obj.premiseNumber;
    number.setAttribute('aria-label', `Номер помещения ${obj.premiseNumber}`);

    const content = document.createElement('div');

    const headline = document.createElement('div');
    headline.className = 'record-headline';

    const title = document.createElement('h2');
    title.className = 'record-title';
    title.textContent = obj.description;

    headline.append(title, this._badgeForStatus(obj.status));

    const details = document.createElement('div');
    details.className = 'record-details';
    const detailLines = [
      `Корпус ${obj.building}, этаж ${obj.floor}, помещение ${obj.room}`,
      `Тип: ${obj.type}`,
      `Подразделение: ${obj.department}`,
      `Площадь: ${obj.area.toFixed(1)} м²`,
      `Стоимость: ${this._formatMoney(obj.cost)}`,
      `Автор: ${obj.author} · ${this._formatDate(obj.createdAt)}`,
    ];
    if (obj.status === 'В ремонте' && obj.repairType) {
      detailLines.push(`Вид ремонта: ${obj.repairType}`);
    }
    for (const line of detailLines) {
      const span = document.createElement('span');
      span.textContent = line;
      details.append(span);
    }

    content.append(headline, details);

    const actions = document.createElement('div');
    actions.className = 'record-actions';
    actions.append(this._actionButton('Просмотр', 'view', obj.id, 'btn-secondary'));
    if (this._canEdit()) {
      actions.append(this._actionButton('Изменить', 'edit', obj.id, 'btn-ghost', 'edit'));
    }
    if (this._canDelete()) {
      actions.append(this._actionButton('Удалить', 'delete', obj.id, 'btn-ghost', 'delete'));
    }

    li.append(number, content, actions);
    return li;
  }

  _renderLoadMore(total, shown) {
    const nav = this.els.pagination;
    if (!nav) return;
    nav.replaceChildren();

    if (total === 0) {
      const note = document.createElement('span');
      note.className = 'sort-label';
      note.textContent = 'Записей нет';
      nav.append(note);
      return;
    }

    const info = document.createElement('span');
    info.className = 'pagination-info';
    info.textContent = `Показано ${shown} из ${total}`;
    nav.append(info);

    if (shown < total) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-secondary';
      button.dataset.action = 'load-more';
      const rest = Math.min(10, total - shown);
      button.textContent = `Показать ещё ${rest}`;
      nav.append(button);
    } else {
      const note = document.createElement('span');
      note.className = 'sort-label';
      note.textContent = 'Все записи загружены';
      nav.append(note);
    }
  }

  /* ---------- отображение пользователя и прав ---------- */

  renderUser() {
    const user = this.state.user;
    if (user) {
      if (this.els.userAvatar) this.els.userAvatar.textContent = this._initials(user.name);
      if (this.els.userName) this.els.userName.textContent = user.name;
      if (this.els.userRole) this.els.userRole.textContent = user.role;
    } else {
      if (this.els.userAvatar) this.els.userAvatar.textContent = '?';
      if (this.els.userName) this.els.userName.textContent = 'Гость';
      if (this.els.userRole) this.els.userRole.textContent = 'Вход не выполнен';
    }
    this._applyPermissions();
  }

  /* ---------- сводные показатели ---------- */

  renderStats() {
    const all = this.collection.getAll();
    const assigned = all.filter((obj) => obj.status === 'Закреплено').length;
    const free = all.filter((obj) => obj.status === 'Свободно').length;
    const repair = all.filter((obj) => obj.status === 'В ремонте').length;
    const totalArea = all.reduce((sum, obj) => sum + obj.area, 0);

    if (this.els.statTotal) this.els.statTotal.textContent = String(all.length);
    if (this.els.statAssigned) this.els.statAssigned.textContent = String(assigned);
    if (this.els.statFree) this.els.statFree.textContent = String(free);
    if (this.els.statRepair) this.els.statRepair.textContent = String(repair);
    if (this.els.statArea) this.els.statArea.textContent = `${totalArea.toFixed(1)} м²`;
    if (this.els.statNote) {
      const shown = this.collection.count(this.state.filter);
      this.els.statNote.textContent = `Объектов в коллекции: ${all.length} · по текущему фильтру: ${shown}`;
    }
    if (this.els.storageNote) {
      this.els.storageNote.textContent = `localStorage: ключ ${window.STORAGE_KEY || 'premises_registry_v1'} · сохранено объектов: ${all.length}`;
    }
  }

  /* ---------- фильтры ---------- */

  populateFilterOptions() {
    const all = this.collection.getAll();
    const uniqueSorted = (values) =>
      Array.from(new Set(values.filter((v) => v !== undefined && v !== null && String(v) !== ''))).sort((a, b) =>
        String(a).localeCompare(String(b), 'ru', { numeric: true, sensitivity: 'base' })
      );

    const buildings = Array.from(new Set(all.map((obj) => obj.building))).sort((a, b) => a - b);
    const types = PREMISE_TYPES.filter((type) => all.some((obj) => obj.type === type));
    const statuses = PREMISE_STATUSES.filter((status) => all.some((obj) => obj.status === status));
    const departments = uniqueSorted(all.map((obj) => obj.department));
    const authors = uniqueSorted(all.map((obj) => obj.author));

    const filter = this.state.filter || {};
    this._fillSelect(
      this.els.filterBuilding,
      buildings.map((value) => ({ value, label: `Корпус ${value}` })),
      'Все корпуса',
      filter.building
    );
    this._fillSelect(
      this.els.filterType,
      types.map((value) => ({ value, label: value })),
      'Все типы',
      filter.type
    );
    this._fillSelect(
      this.els.filterStatus,
      statuses.map((value) => ({ value, label: value })),
      'Любой статус',
      filter.status
    );
    this._fillSelect(
      this.els.filterDepartment,
      departments.map((value) => ({ value, label: value })),
      'Все подразделения',
      filter.department
    );
    this._fillSelect(
      this.els.filterAuthor,
      authors.map((value) => ({ value, label: value })),
      'Все авторы',
      filter.author
    );

    if (this.els.sortField) {
      const sortOptions = [
        ['id', 'По ID'],
        ['createdAt', 'По дате создания'],
        ['description', 'По описанию'],
        ['premiseNumber', 'По номеру помещения'],
        ['building', 'По корпусу'],
        ['floor', 'По этажу'],
        ['room', 'По номеру на этаже'],
        ['type', 'По типу'],
        ['area', 'По площади'],
        ['cost', 'По стоимости'],
        ['status', 'По статусу'],
        ['department', 'По подразделению'],
        ['author', 'По автору'],
      ];
      this._fillSelect(
        this.els.sortField,
        sortOptions.map(([value, label]) => ({ value, label })),
        'Сортировка',
        filter.sortBy || 'createdAt'
      );
    }
    if (this.els.sortOrder) {
      const orderOptions = [
        ['asc', 'По возрастанию'],
        ['desc', 'По убыванию'],
      ];
      this._fillSelect(
        this.els.sortOrder,
        orderOptions.map(([value, label]) => ({ value, label })),
        'Порядок',
        filter.sortOrder || 'desc'
      );
    }

    if (this.els.reportDepartment) {
      const reportDepartments = uniqueSorted(
        all.map((obj) => obj.department).filter((value) => value !== 'Не закреплено')
      );
      this._fillSelect(
        this.els.reportDepartment,
        reportDepartments.map((value) => ({ value, label: value })),
        'Выберите подразделение',
        this.els.reportDepartment.value
      );
    }

    this._syncFilterControls();
  }

  renderActiveFilters() {
    const container = this.els.activeFilters;
    if (!container) return;
    container.replaceChildren();

    const filter = this.state.filter || {};
    const labels = {
      search: 'Поиск',
      building: 'Корпус',
      floor: 'Этаж',
      room: 'Номер на этаже',
      premiseNumber: 'Номер помещения',
      type: 'Тип',
      status: 'Статус',
      department: 'Подразделение',
      author: 'Автор',
      description: 'Описание',
      area: 'Площадь',
      areaMin: 'Площадь от',
      areaMax: 'Площадь до',
      costMin: 'Стоимость от',
      costMax: 'Стоимость до',
      createdAt: 'Дата создания',
      createdAtFrom: 'Дата от',
      createdAtTo: 'Дата до',
      hasPhoto: 'Есть фото',
    };

    const parts = [];
    for (const [key, value] of Object.entries(filter)) {
      if (key === 'sortBy' || key === 'sortOrder') continue;
      if (value === undefined || value === null || value === '') continue;
      const label = labels[key] || key;
      parts.push(`${label}: ${value}`);
    }

    if (parts.length === 0) {
      const span = document.createElement('span');
      span.textContent = 'Фильтры не заданы — показаны все объекты.';
      container.append(span);
      return;
    }

    const caption = document.createElement('span');
    caption.textContent = 'Активные фильтры:';
    container.append(caption);
    for (const part of parts) {
      const chip = document.createElement('span');
      chip.className = 'filter-chip';
      chip.textContent = part;
      container.append(chip);
    }

    const sortInfo = document.createElement('span');
    sortInfo.className = 'sort-label';
    const sortBy = filter.sortBy || 'id';
    const sortOrder = filter.sortOrder === 'desc' ? 'по убыванию' : 'по возрастанию';
    sortInfo.textContent = `Сортировка: ${sortBy} (${sortOrder})`;
    container.append(sortInfo);
  }

  /* ---------- список объектов ---------- */

  renderList() {
    const list = this.els.list;
    if (!list) return;

    const filter = { ...this.state.filter };
    const total = this.collection.count(filter);
    const top = Math.max(10, Number(this.state.top) || 10);
    this.state.top = Math.min(top, Math.max(10, total));
    const objs = this.collection.getObjs(0, this.state.top, filter);
    list.replaceChildren();

    if (objs.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-list';
      const strong = document.createElement('strong');
      strong.textContent = 'По заданным условиям ничего не найдено';
      const span = document.createElement('span');
      span.textContent = 'Измените фильтры и примените их снова или сбросьте условия поиска.';
      li.append(strong, span);
      list.append(li);
    } else {
      for (const obj of objs) {
        list.append(this._createRecordCard(obj));
      }
    }

    if (this.els.resultMeta) {
      if (total === 0) {
        this.els.resultMeta.textContent = 'Найдено 0 помещений';
      } else {
        this.els.resultMeta.textContent = `Найдено ${total} помещений, показано 1–${objs.length}`;
      }
    }

    this._renderLoadMore(total, objs.length);
    this._applyPermissions();
  }

  /* ---------- карточка просмотра ---------- */

  renderDetails(obj) {
    this.state.detailId = obj.id;
    const setText = (el, text) => {
      if (el) el.textContent = text;
    };
    setText(this.els.detailTitle, `Помещение ${obj.premiseNumber}`);
    setText(this.els.detailDescription, obj.description);
    setText(this.els.detailNumber, `${obj.premiseNumber} (корпус ${obj.building}, этаж ${obj.floor}, каб. ${obj.room})`);
    setText(this.els.detailType, obj.type);
    setText(this.els.detailDepartment, obj.department);
    setText(this.els.detailBuilding, String(obj.building));
    setText(this.els.detailFloor, String(obj.floor));
    setText(this.els.detailRoom, String(obj.room));
    setText(this.els.detailArea, `${obj.area.toFixed(1)} м²`);
    setText(this.els.detailCost, this._formatMoney(obj.cost));
    setText(this.els.detailRepair, obj.repairType || '—');
    setText(this.els.detailAuthor, obj.author);
    setText(this.els.detailCreated, this._formatDate(obj.createdAt));
    setText(this.els.detailPhoto, obj.photoLink || 'Не указана');
    if (this.els.detailNumber) this.els.detailNumber.closest('div')?.classList.add('detail-wide');

    if (this.els.detailStatus) {
      this.els.detailStatus.replaceChildren(this._badgeForStatus(obj.status));
    }
    if (this.els.detailEditBtn) {
      this.els.detailEditBtn.dataset.id = obj.id;
      this.els.detailEditBtn.dataset.editOnly = '';
    }
    if (this.els.detailDeleteBtn) {
      this.els.detailDeleteBtn.dataset.id = obj.id;
      this.els.detailDeleteBtn.dataset.deleteOnly = '';
    }
    this._applyPermissions();
  }

  /* ---------- форма добавления / редактирования ---------- */

  openForm(mode, obj = null) {
    this.state.formMode = mode;
    this.state.editingId = obj ? obj.id : null;
    const isEdit = mode === 'edit' && obj;

    const setValue = (el, value) => {
      if (el) el.value = value === undefined || value === null ? '' : String(value);
    };

    if (isEdit) {
      setValue(this.els.formDescription, obj.description);
      setValue(this.els.formType, obj.type);
      setValue(this.els.formBuilding, obj.building);
      setValue(this.els.formFloor, obj.floor);
      setValue(this.els.formRoom, obj.room);
      setValue(this.els.formArea, obj.area);
      setValue(this.els.formCost, obj.cost);
      setValue(this.els.formStatus, obj.status);
      setValue(this.els.formDepartment, obj.department);
      setValue(this.els.formRepair, obj.repairType || '');
      setValue(this.els.formPhoto, obj.photoLink || '');
      if (this.els.formTitle) this.els.formTitle.textContent = `Редактирование помещения ${obj.premiseNumber}`;
      if (this.els.formNumberPreview) this.els.formNumberPreview.textContent = obj.premiseNumber;
      if (this.els.formAuthorNote) {
        this.els.formAuthorNote.textContent = `Автор: ${obj.author} · создано ${this._formatDate(obj.createdAt)} · ID: ${obj.id}`;
      }
      if (this.els.formSaveBtn) this.els.formSaveBtn.textContent = 'Сохранить изменения';
    } else {
      setValue(this.els.formDescription, '');
      setValue(this.els.formType, 'Лаборатория');
      setValue(this.els.formBuilding, '');
      setValue(this.els.formFloor, '');
      setValue(this.els.formRoom, '');
      setValue(this.els.formArea, '');
      setValue(this.els.formCost, '');
      setValue(this.els.formStatus, 'Закреплено');
      setValue(this.els.formDepartment, '');
      setValue(this.els.formRepair, '');
      setValue(this.els.formPhoto, '');
      if (this.els.formTitle) this.els.formTitle.textContent = 'Добавить помещение';
      if (this.els.formNumberPreview) this.els.formNumberPreview.textContent = '—';
      if (this.els.formAuthorNote) {
        this.els.formAuthorNote.textContent = `Автор: ${
          this.state.user ? this.state.user.name : 'не определён (вход не выполнен)'
        } · дата создания: текущая дата`;
      }
      if (this.els.formSaveBtn) this.els.formSaveBtn.textContent = 'Добавить в коллекцию';
    }
    this.updateNumberPreview();
  }

  updateNumberPreview() {
    if (!this.els.formNumberPreview) return;
    const building = Number(this.els.formBuilding ? this.els.formBuilding.value : '');
    const floor = Number(this.els.formFloor ? this.els.formFloor.value : '');
    const room = Number(this.els.formRoom ? this.els.formRoom.value : '');
    const valid =
      Number.isInteger(building) && building >= 1 && building <= 99 &&
      Number.isInteger(floor) && floor >= 1 && floor <= 99 &&
      Number.isInteger(room) && room >= 1 && room <= 999;
    this.els.formNumberPreview.textContent = valid
      ? `${building}${floor}${String(room).padStart(2, '0')}`
      : '—';
  }

  readForm() {
    const value = (el) => (el ? String(el.value).trim() : '');
    const numberOrNaN = (el) => {
      const raw = value(el);
      return raw === '' ? NaN : Number(raw.replace(',', '.'));
    };

    const building = numberOrNaN(this.els.formBuilding);
    const floor = numberOrNaN(this.els.formFloor);
    const room = numberOrNaN(this.els.formRoom);

    return {
      description: value(this.els.formDescription),
      type: value(this.els.formType),
      building,
      floor,
      room,
      premiseNumber:
        Number.isFinite(building) && Number.isFinite(floor) && Number.isFinite(room)
          ? `${building}${floor}${String(room).padStart(2, '0')}`
          : '',
      area: numberOrNaN(this.els.formArea),
      cost: numberOrNaN(this.els.formCost),
      status: value(this.els.formStatus),
      department: value(this.els.formDepartment),
      repairType: value(this.els.formRepair),
      photoLink: value(this.els.formPhoto),
    };
  }

  readFilterForm() {
    const value = (el) => (el ? String(el.value).trim() : '');
    const config = {};

    const search = value(this.els.filterSearch);
    if (search) config.search = search;
    const building = value(this.els.filterBuilding);
    if (building) config.building = Number(building);
    for (const [key, el] of [
      ['type', this.els.filterType],
      ['status', this.els.filterStatus],
      ['department', this.els.filterDepartment],
      ['author', this.els.filterAuthor],
    ]) {
      const selected = value(el);
      if (selected) config[key] = selected;
    }
    config.sortBy = value(this.els.sortField) || 'id';
    config.sortOrder = value(this.els.sortOrder) || 'asc';
    return config;
  }

  /* ---------- диалог подтверждения удаления ---------- */

  openDeleteDialog(obj) {
    this.state.pendingDeleteId = obj.id;
    if (this.els.deleteDialogText) {
      this.els.deleteDialogText.textContent =
        `Помещение ${obj.premiseNumber}: «${obj.description}». ` +
        'Запись будет удалена из коллекции и из localStorage. Действие нельзя отменить.';
    }
    const dialog = this.els.deleteDialog;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  closeDeleteDialog() {
    this.state.pendingDeleteId = null;
    const dialog = this.els.deleteDialog;
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  /* ---------- отчёты по варианту 13 ---------- */

  _clearReportOutput() {
    if (this.els.reportOutput) this.els.reportOutput.replaceChildren();
    return this.els.reportOutput;
  }

  _reportHeader(title, subtitle) {
    const head = document.createElement('div');
    head.className = 'report-head';
    const textWrap = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.textContent = title;
    const p = document.createElement('p');
    p.className = 'report-subtitle';
    p.textContent = subtitle;
    textWrap.append(h2, p);
    head.append(textWrap);
    return head;
  }

  renderReportOnDate(dateLabel, groups) {
    const out = this._clearReportOutput();
    if (!out) return;
    out.append(
      this._reportHeader(
        'Помещения по подразделениям на дату',
        `Дата отчёта: ${dateLabel} · показаны закреплённые помещения, созданные не позднее указанной даты`
      )
    );
    if (!groups.length) {
      const empty = document.createElement('p');
      empty.className = 'report-empty';
      empty.textContent = 'На выбранную дату закреплённых помещений нет.';
      out.append(empty);
      return;
    }
    for (const group of groups) {
      const block = document.createElement('div');
      block.className = 'report-group';
      const h3 = document.createElement('h3');
      h3.textContent = `${group.department} — помещений: ${group.premises.length}`;
      const ul = document.createElement('ul');
      ul.className = 'report-list';
      for (const item of group.premises) {
        const li = document.createElement('li');
        li.textContent = `${item.premiseNumber} · ${item.type} · ${item.area.toFixed(1)} м² · ${item.status}`;
        ul.append(li);
      }
      block.append(h3, ul);
      out.append(block);
    }
  }

  renderReportTree(nodes) {
    const out = this._clearReportOutput();
    if (!out) return;
    out.append(
      this._reportHeader(
        'Иерархия подчинения подразделений',
        'Дерево подразделений предприятия с количеством и суммарной площадью закреплённых помещений'
      )
    );
    const list = document.createElement('div');
    list.className = 'tree-list';

    const renderNode = (node, level) => {
      const item = document.createElement('div');
      item.className = `tree-item${level > 1 ? ` tree-item--level-${Math.min(level, 3)}` : ''}`;
      const branch = document.createElement('span');
      branch.className = 'tree-branch';
      branch.textContent = level === 1 ? '▾' : '└';
      const label = document.createElement('span');
      label.textContent = `${node.name} — помещений: ${node.ownCount}, площадь: ${node.ownArea.toFixed(1)} м²`;
      item.append(branch, label);
      list.append(item);
      for (const child of node.children) renderNode(child, level + 1);
    };

    for (const node of nodes) renderNode(node, 1);
    out.append(list);
  }

  renderReportDynamics(department, yearFrom, yearTo, rows) {
    const out = this._clearReportOutput();
    if (!out) return;
    out.append(
      this._reportHeader(
        'Динамика площадей подразделения по годам',
        `Подразделение: ${department} · период: ${yearFrom}–${yearTo} гг. (по году создания записи)`
      )
    );
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'report-empty';
      empty.textContent = 'За выбранный период записей по этому подразделению нет.';
      out.append(empty);
      return;
    }
    const table = document.createElement('table');
    table.className = 'report-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const title of ['Год', 'Количество помещений', 'Суммарная площадь, м²']) {
      const th = document.createElement('th');
      th.textContent = title;
      headRow.append(th);
    }
    thead.append(headRow);
    const tbody = document.createElement('tbody');
    for (const row of rows) {
      const tr = document.createElement('tr');
      for (const value of [String(row.year), String(row.count), row.area.toFixed(1)]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(thead, tbody);
    out.append(table);
  }

  /* ---------- общие операции ---------- */

  setFilter(filterConfig) {
    this.state.filter = filterConfig && typeof filterConfig === 'object' ? { ...filterConfig } : {};
    this.state.skip = 0;
    this.state.top = 10;
    this._syncFilterControls();
    this.refresh();
  }

  loadMore() {
    const total = this.collection.count(this.state.filter);
    if (this.state.top >= total) return false;
    this.state.top += 10;
    this.renderList();
    return true;
  }

  setUser(user) {
    this.state.user = user || null;
    this.refresh();
  }

  showScreen(name) {
    const target = this.els.screens[name];
    if (!target) return false;
    Object.values(this.els.screens).forEach((screen) => {
      if (screen) screen.hidden = screen !== target;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }

  showMessage(text, type = 'info') {
    if (!this.els.message) return;
    this.els.message.hidden = false;
    this.els.message.className = `message-area message-${type}`;
    this.els.message.textContent = text;
  }

  clearMessage() {
    if (!this.els.message) return;
    this.els.message.hidden = true;
    this.els.message.textContent = '';
  }

  setLoginError(text) {
    if (!this.els.loginError) return;
    if (!text) {
      this.els.loginError.hidden = true;
      this.els.loginError.textContent = '';
      return;
    }
    this.els.loginError.hidden = false;
    this.els.loginError.textContent = text;
  }

  refresh() {
    this.renderUser();
    this.populateFilterOptions();
    this.renderStats();
    this.renderActiveFilters();
    this.renderList();
  }
}

window.PremisesView = PremisesView;
