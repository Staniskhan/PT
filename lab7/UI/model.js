'use strict';

/* ==========================================================================
   Лабораторная работа №7 — модель данных (MVC), сохранение в localStorage
   Вариант 13: АИС «Электронный реестр помещений»
   Объект информации ObjInf — сведения о помещении предприятия.
   Закрытые поля и методы обозначены нижним подчёркиванием (_privateField).
   ========================================================================== */

const PREMISE_TYPES = [
  'Лаборатория',
  'Кабинет руководителя',
  'Приёмная руководителя',
  'Учебное помещение',
  'Цех',
  'Столовая',
  'Склад',
];

const PREMISE_STATUSES = ['Закреплено', 'Свободно', 'В ремонте'];
const REPAIR_TYPES = ['Плановый', 'Форс-мажор'];

/* Ключ localStorage, под которым хранится коллекция помещений. */
const STORAGE_KEY = 'premises_registry_v1';

/* Иерархия подразделений предприятия для отчёта «Дерево подчинения». */
const DEPARTMENT_TREE = [
  {
    name: 'Дирекция',
    children: [
      {
        name: 'Управление делами',
        children: [
          { name: 'Административно-хозяйственный отдел', children: [] },
          { name: 'Медпункт', children: [] },
          { name: 'Столовая', children: [] },
        ],
      },
      { name: 'Отдел информатизации', children: [] },
      { name: 'Производственный участок', children: [] },
      {
        name: 'Учебный блок',
        children: [
          { name: 'Кафедра информатики', children: [] },
          { name: 'Кафедра технологий программирования', children: [] },
          { name: 'Лаборатория № 5', children: [] },
        ],
      },
    ],
  },
];

const SORT_FIELDS = [
  'id',
  'description',
  'createdAt',
  'author',
  'photoLink',
  'premiseNumber',
  'building',
  'floor',
  'room',
  'type',
  'area',
  'cost',
  'status',
  'department',
  'repairType',
];

/* 24 исходных объекта ObjInf (минимум по заданию — 20). */
const INITIAL_PREMISES = [
  {
    id: 'PR-001',
    description: 'Лаборатория прикладной информатики (корпус 1, этаж 4, каб. 105)',
    createdAt: new Date('2026-01-15T09:10:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-14105.jpg',
    premiseNumber: '14105',
    building: 1,
    floor: 4,
    room: 105,
    type: 'Лаборатория',
    area: 68.0,
    cost: 184500,
    status: 'Закреплено',
    department: 'Лаборатория № 5',
    repairType: '',
  },
  {
    id: 'PR-002',
    description: 'Лаборатория сетевых технологий (корпус 1, этаж 4, каб. 106)',
    createdAt: new Date('2026-01-18T10:25:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-14106.jpg',
    premiseNumber: '14106',
    building: 1,
    floor: 4,
    room: 106,
    type: 'Лаборатория',
    area: 64.5,
    cost: 172000,
    status: 'Закреплено',
    department: 'Лаборатория № 5',
    repairType: '',
  },
  {
    id: 'PR-003',
    description: 'Кабинет начальника отдела информатизации (корпус 1, этаж 2, каб. 03)',
    createdAt: new Date('2026-02-02T11:40:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-1203.jpg',
    premiseNumber: '1203',
    building: 1,
    floor: 2,
    room: 3,
    type: 'Кабинет руководителя',
    area: 32.0,
    cost: 98000,
    status: 'Закреплено',
    department: 'Отдел информатизации',
    repairType: '',
  },
  {
    id: 'PR-004',
    description: 'Приёмная отдела информатизации (корпус 1, этаж 2, каб. 04)',
    createdAt: new Date('2026-02-05T14:05:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-1204.jpg',
    premiseNumber: '1204',
    building: 1,
    floor: 2,
    room: 4,
    type: 'Приёмная руководителя',
    area: 24.0,
    cost: 71000,
    status: 'Закреплено',
    department: 'Отдел информатизации',
    repairType: '',
  },
  {
    id: 'PR-005',
    description: 'Складское помещение медпункта (корпус 3, этаж 1, каб. 09)',
    createdAt: new Date('2026-02-11T08:30:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '3109',
    building: 3,
    floor: 1,
    room: 9,
    type: 'Склад',
    area: 45.0,
    cost: 92000,
    status: 'В ремонте',
    department: 'Медпункт',
    repairType: 'Форс-мажор',
  },
  {
    id: 'PR-006',
    description: 'Учебный класс корпуса 2 (корпус 2, этаж 1, каб. 08)',
    createdAt: new Date('2026-02-14T15:15:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '2108',
    building: 2,
    floor: 1,
    room: 8,
    type: 'Учебное помещение',
    area: 52.0,
    cost: 132000,
    status: 'Свободно',
    department: 'Не закреплено',
    repairType: '',
  },
  {
    id: 'PR-007',
    description: 'Учебная аудитория кафедры информатики (корпус 2, этаж 1, каб. 09)',
    createdAt: new Date('2026-03-01T09:00:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-2109.jpg',
    premiseNumber: '2109',
    building: 2,
    floor: 1,
    room: 9,
    type: 'Учебное помещение',
    area: 51.5,
    cost: 130500,
    status: 'Закреплено',
    department: 'Кафедра информатики',
    repairType: '',
  },
  {
    id: 'PR-008',
    description: 'Лаборатория кафедры информатики (корпус 2, этаж 2, каб. 10)',
    createdAt: new Date('2026-03-03T13:20:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-2210.jpg',
    premiseNumber: '2210',
    building: 2,
    floor: 2,
    room: 10,
    type: 'Лаборатория',
    area: 60.0,
    cost: 165000,
    status: 'Закреплено',
    department: 'Кафедра информатики',
    repairType: '',
  },
  {
    id: 'PR-009',
    description: 'Кабинет руководителя управления делами (корпус 1, этаж 2, каб. 01)',
    createdAt: new Date('2026-03-10T10:10:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-1201.jpg',
    premiseNumber: '1201',
    building: 1,
    floor: 2,
    room: 1,
    type: 'Кабинет руководителя',
    area: 30.5,
    cost: 102000,
    status: 'Закреплено',
    department: 'Управление делами',
    repairType: '',
  },
  {
    id: 'PR-010',
    description: 'Приёмная управления делами (корпус 1, этаж 2, каб. 02)',
    createdAt: new Date('2026-03-12T11:45:00'),
    author: 'Иванов А. А.',
    photoLink: '',
    premiseNumber: '1202',
    building: 1,
    floor: 2,
    room: 2,
    type: 'Приёмная руководителя',
    area: 22.0,
    cost: 68000,
    status: 'Закреплено',
    department: 'Управление делами',
    repairType: '',
  },
  {
    id: 'PR-011',
    description: 'Производственный цех № 1 (корпус 1, этаж 1, каб. 01)',
    createdAt: new Date('2026-03-20T08:05:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '1101',
    building: 1,
    floor: 1,
    room: 1,
    type: 'Цех',
    area: 120.0,
    cost: 240000,
    status: 'В ремонте',
    department: 'Производственный участок',
    repairType: 'Плановый',
  },
  {
    id: 'PR-012',
    description: 'Столовая предприятия (корпус 1, этаж 1, каб. 02)',
    createdAt: new Date('2026-03-27T12:00:00'),
    author: 'Смирнова Е. В.',
    photoLink: 'photos/premise-1102.jpg',
    premiseNumber: '1102',
    building: 1,
    floor: 1,
    room: 2,
    type: 'Столовая',
    area: 95.0,
    cost: 215000,
    status: 'Закреплено',
    department: 'Столовая',
    repairType: '',
  },
  {
    id: 'PR-013',
    description: 'Свободное складское помещение корпуса 3 (корпус 3, этаж 3, каб. 01)',
    createdAt: new Date('2026-04-02T09:50:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '3301',
    building: 3,
    floor: 3,
    room: 1,
    type: 'Склад',
    area: 40.0,
    cost: 84000,
    status: 'Свободно',
    department: 'Не закреплено',
    repairType: '',
  },
  {
    id: 'PR-014',
    description: 'Склад административно-хозяйственного отдела (корпус 3, этаж 3, каб. 02)',
    createdAt: new Date('2026-04-06T10:35:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '3302',
    building: 3,
    floor: 3,
    room: 2,
    type: 'Склад',
    area: 42.5,
    cost: 88000,
    status: 'Закреплено',
    department: 'Административно-хозяйственный отдел',
    repairType: '',
  },
  {
    id: 'PR-015',
    description: 'Лаборатория технических измерений (корпус 2, этаж 4, каб. 05)',
    createdAt: new Date('2026-04-11T14:25:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-2405.jpg',
    premiseNumber: '2405',
    building: 2,
    floor: 4,
    room: 5,
    type: 'Лаборатория',
    area: 55.0,
    cost: 151000,
    status: 'Закреплено',
    department: 'Лаборатория № 5',
    repairType: '',
  },
  {
    id: 'PR-016',
    description: 'Лаборатория робототехники на плановом ремонте (корпус 2, этаж 4, каб. 06)',
    createdAt: new Date('2026-04-18T16:00:00'),
    author: 'Иванов А. А.',
    photoLink: '',
    premiseNumber: '2406',
    building: 2,
    floor: 4,
    room: 6,
    type: 'Лаборатория',
    area: 58.0,
    cost: 158000,
    status: 'В ремонте',
    department: 'Лаборатория № 5',
    repairType: 'Плановый',
  },
  {
    id: 'PR-017',
    description: 'Учебная аудитория кафедры технологий программирования (корпус 2, этаж 3, каб. 08)',
    createdAt: new Date('2026-05-04T09:30:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '2308',
    building: 2,
    floor: 3,
    room: 8,
    type: 'Учебное помещение',
    area: 48.0,
    cost: 121000,
    status: 'Закреплено',
    department: 'Кафедра технологий программирования',
    repairType: '',
  },
  {
    id: 'PR-018',
    description: 'Кабинет заведующего кафедрой (корпус 2, этаж 3, каб. 09)',
    createdAt: new Date('2026-05-06T11:10:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '2309',
    building: 2,
    floor: 3,
    room: 9,
    type: 'Кабинет руководителя',
    area: 29.0,
    cost: 95000,
    status: 'Закреплено',
    department: 'Кафедра технологий программирования',
    repairType: '',
  },
  {
    id: 'PR-019',
    description: 'Приёмная корпуса 1, свободна к закреплению (корпус 1, этаж 5, каб. 02)',
    createdAt: new Date('2026-05-12T13:15:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '1502',
    building: 1,
    floor: 5,
    room: 2,
    type: 'Приёмная руководителя',
    area: 20.5,
    cost: 64000,
    status: 'Свободно',
    department: 'Не закреплено',
    repairType: '',
  },
  {
    id: 'PR-020',
    description: 'Столовая производственного корпуса (корпус 3, этаж 5, каб. 04)',
    createdAt: new Date('2026-05-19T12:40:00'),
    author: 'Смирнова Е. В.',
    photoLink: '',
    premiseNumber: '3504',
    building: 3,
    floor: 5,
    room: 4,
    type: 'Столовая',
    area: 88.0,
    cost: 205000,
    status: 'Закреплено',
    department: 'Столовая',
    repairType: '',
  },
  {
    id: 'PR-021',
    description: 'Производственный цех № 2 (корпус 1, этаж 1, каб. 10)',
    createdAt: new Date('2026-06-01T08:20:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '1110',
    building: 1,
    floor: 1,
    room: 10,
    type: 'Цех',
    area: 115.5,
    cost: 232000,
    status: 'Закреплено',
    department: 'Производственный участок',
    repairType: '',
  },
  {
    id: 'PR-022',
    description: 'Лаборатория корпуса 3 (корпус 3, этаж 2, каб. 05)',
    createdAt: new Date('2026-06-08T10:05:00'),
    author: 'Иванов А. А.',
    photoLink: 'photos/premise-3205.jpg',
    premiseNumber: '3205',
    building: 3,
    floor: 2,
    room: 5,
    type: 'Лаборатория',
    area: 63.0,
    cost: 176000,
    status: 'Закреплено',
    department: 'Лаборатория № 5',
    repairType: '',
  },
  {
    id: 'PR-023',
    description: 'Свободная лаборатория на четвёртом этаже (корпус 1, этаж 4, каб. 107)',
    createdAt: new Date('2026-06-15T15:45:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '14107',
    building: 1,
    floor: 4,
    room: 107,
    type: 'Лаборатория',
    area: 66.0,
    cost: 181000,
    status: 'Свободно',
    department: 'Не закреплено',
    repairType: '',
  },
  {
    id: 'PR-024',
    description: 'Складской комплекс административно-хозяйственного отдела (корпус 4, этаж 5, каб. 01)',
    createdAt: new Date('2026-06-22T09:35:00'),
    author: 'Козлов Д. С.',
    photoLink: '',
    premiseNumber: '4501',
    building: 4,
    floor: 5,
    room: 1,
    type: 'Склад',
    area: 70.0,
    cost: 148000,
    status: 'Закреплено',
    department: 'Административно-хозяйственный отдел',
    repairType: '',
  },
];

class PremiseCollection {
  constructor(objs = []) {
    this._objs = [];
    if (Array.isArray(objs)) {
      this.addAll(objs);
    }
  }

  /* ---------- служебные (приватные) методы ---------- */

  _cloneObj(obj) {
    return {
      id: obj.id.trim(),
      description: obj.description.trim(),
      createdAt: new Date(obj.createdAt.getTime()),
      author: obj.author.trim(),
      photoLink: typeof obj.photoLink === 'string' ? obj.photoLink.trim() : '',
      premiseNumber: String(obj.premiseNumber),
      building: obj.building,
      floor: obj.floor,
      room: obj.room,
      type: obj.type,
      area: obj.area,
      cost: obj.cost,
      status: obj.status,
      department: obj.department.trim(),
      repairType: typeof obj.repairType === 'string' ? obj.repairType : '',
    };
  }

  _hasDuplicatePremiseNumber(premiseNumber, exceptIndex = -1) {
    return this._objs.some((obj, index) => index !== exceptIndex && obj.premiseNumber === premiseNumber);
  }

  _normalize(value) {
    return String(value ?? '').trim().toLowerCase();
  }

  _toDate(value) {
    if (value instanceof Date) return new Date(value.getTime());
    if (typeof value === 'string' && value.trim() !== '') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date;
    }
    return null;
  }

  _sameDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  _matchesFilter(obj, filter) {
    if (!filter || typeof filter !== 'object') return true;

    if (filter.search !== undefined && filter.search !== null && String(filter.search).trim() !== '') {
      const query = this._normalize(filter.search);
      const haystack = [
        obj.id,
        obj.description,
        obj.premiseNumber,
        obj.type,
        obj.status,
        obj.department,
        obj.author,
        obj.repairType,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    const exactFields = ['id', 'author', 'type', 'status', 'department', 'premiseNumber', 'repairType'];
    for (const field of exactFields) {
      const value = filter[field];
      if (value === undefined || value === null || String(value).trim() === '') continue;
      if (this._normalize(obj[field]) !== this._normalize(value)) return false;
    }

    const substringFields = ['description', 'photoLink'];
    for (const field of substringFields) {
      const value = filter[field];
      if (value === undefined || value === null || String(value).trim() === '') continue;
      if (!this._normalize(obj[field]).includes(this._normalize(value))) return false;
    }

    const numericExactFields = ['building', 'floor', 'room'];
    for (const field of numericExactFields) {
      const value = filter[field];
      if (value === undefined || value === null || value === '') continue;
      const number = Number(value);
      if (!Number.isFinite(number) || obj[field] !== number) return false;
    }

    const numericRanges = [
      ['area', 'areaMin', 'areaMax'],
      ['cost', 'costMin', 'costMax'],
    ];
    for (const [field, minKey, maxKey] of numericRanges) {
      if (filter[field] !== undefined && filter[field] !== null && filter[field] !== '') {
        const exact = Number(filter[field]);
        if (!Number.isFinite(exact) || obj[field] !== exact) return false;
      }
      if (filter[minKey] !== undefined && filter[minKey] !== null && filter[minKey] !== '') {
        const min = Number(filter[minKey]);
        if (!Number.isFinite(min) || obj[field] < min) return false;
      }
      if (filter[maxKey] !== undefined && filter[maxKey] !== null && filter[maxKey] !== '') {
        const max = Number(filter[maxKey]);
        if (!Number.isFinite(max) || obj[field] > max) return false;
      }
    }

    if (filter.createdAt !== undefined && filter.createdAt !== null && String(filter.createdAt) !== '') {
      const date = this._toDate(filter.createdAt);
      if (!date || !this._sameDay(obj.createdAt, date)) return false;
    }
    if (filter.createdAtFrom !== undefined && filter.createdAtFrom !== null && String(filter.createdAtFrom) !== '') {
      const date = this._toDate(filter.createdAtFrom);
      if (!date || obj.createdAt.getTime() < date.getTime()) return false;
    }
    if (filter.createdAtTo !== undefined && filter.createdAtTo !== null && String(filter.createdAtTo) !== '') {
      const date = this._toDate(filter.createdAtTo);
      if (!date) return false;
      const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
      if (obj.createdAt.getTime() > endOfDay.getTime()) return false;
    }

    if (filter.hasPhoto === true && !obj.photoLink) return false;
    if (filter.hasPhoto === false && obj.photoLink) return false;

    return true;
  }

  _sortObjs(objs, filterConfig) {
    let sortBy = 'id';
    let sortOrder = 'asc';
    if (filterConfig && typeof filterConfig === 'object') {
      if (typeof filterConfig.sortBy === 'string' && SORT_FIELDS.includes(filterConfig.sortBy)) {
        sortBy = filterConfig.sortBy;
      }
      if (filterConfig.sortOrder === 'desc') {
        sortOrder = 'desc';
      }
    }
    const direction = sortOrder === 'desc' ? -1 : 1;

    return objs.slice().sort((a, b) => {
      const left = a[sortBy];
      const right = b[sortBy];
      let result = 0;
      if (left instanceof Date && right instanceof Date) {
        result = left.getTime() - right.getTime();
      } else if (typeof left === 'number' && typeof right === 'number') {
        result = left - right;
      } else {
        result = String(left ?? '').localeCompare(String(right ?? ''), 'ru', {
          numeric: true,
          sensitivity: 'base',
        });
      }
      if (result === 0) {
        result = String(a.id).localeCompare(String(b.id), 'ru', { numeric: true });
      }
      return result * direction;
    });
  }

  _filterAndSort(filterConfig) {
    const filter = filterConfig && typeof filterConfig === 'object' ? filterConfig : {};
    const filtered = this._objs.filter((obj) => this._matchesFilter(obj, filter));
    return this._sortObjs(filtered, filter);
  }

  /* ---------- открытые методы класса коллекции ---------- */

  get size() {
    return this._objs.length;
  }

  validateObj(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;

    if (typeof obj.id !== 'string' || obj.id.trim() === '' || obj.id.trim().length > 64) return false;

    if (typeof obj.description !== 'string') return false;
    if (obj.description.trim() === '' || obj.description.trim().length >= 200) return false;

    if (!(obj.createdAt instanceof Date) || Number.isNaN(obj.createdAt.getTime())) return false;

    if (typeof obj.author !== 'string' || obj.author.trim() === '') return false;

    if (obj.photoLink !== undefined && obj.photoLink !== null && typeof obj.photoLink !== 'string') {
      return false;
    }

    if (typeof obj.premiseNumber !== 'string' || !/^\d{3,7}$/.test(obj.premiseNumber)) return false;

    if (!Number.isInteger(obj.building) || obj.building < 1 || obj.building > 99) return false;
    if (!Number.isInteger(obj.floor) || obj.floor < 1 || obj.floor > 99) return false;
    if (!Number.isInteger(obj.room) || obj.room < 1 || obj.room > 999) return false;
    const expectedNumber = `${obj.building}${obj.floor}${String(obj.room).padStart(2, '0')}`;
    if (obj.premiseNumber !== expectedNumber) return false;

    if (!PREMISE_TYPES.includes(obj.type)) return false;
    if (typeof obj.area !== 'number' || !Number.isFinite(obj.area) || obj.area <= 0 || obj.area > 100000) {
      return false;
    }
    if (typeof obj.cost !== 'number' || !Number.isFinite(obj.cost) || obj.cost < 0) return false;
    if (!PREMISE_STATUSES.includes(obj.status)) return false;
    if (typeof obj.department !== 'string' || obj.department.trim() === '') return false;

    if (obj.status === 'В ремонте') {
      if (!REPAIR_TYPES.includes(obj.repairType)) return false;
    } else if (
      obj.repairType !== undefined &&
      obj.repairType !== null &&
      obj.repairType !== '' &&
      !REPAIR_TYPES.includes(obj.repairType)
    ) {
      return false;
    }

    return true;
  }

  getObjs(skip = 0, top = 10, filterConfig = null) {
    const skipValue = skip === undefined ? 0 : skip;
    const topValue = top === undefined ? 10 : top;
    if (!Number.isInteger(skipValue) || skipValue < 0) return [];
    if (!Number.isInteger(topValue) || topValue < 0) return [];
    if (
      filterConfig !== undefined &&
      filterConfig !== null &&
      (typeof filterConfig !== 'object' || Array.isArray(filterConfig))
    ) {
      return [];
    }

    const sorted = this._filterAndSort(filterConfig);
    return sorted.slice(skipValue, skipValue + topValue).map((obj) => this._cloneObj(obj));
  }

  getAll() {
    return this._objs.map((obj) => this._cloneObj(obj));
  }

  count(filterConfig = null) {
    if (
      filterConfig !== undefined &&
      filterConfig !== null &&
      (typeof filterConfig !== 'object' || Array.isArray(filterConfig))
    ) {
      return 0;
    }
    return this._filterAndSort(filterConfig).length;
  }

  getObj(id) {
    if (typeof id !== 'string' || id.trim() === '') return null;
    const found = this._objs.find((obj) => obj.id === id);
    return found ? this._cloneObj(found) : null;
  }

  addObj(obj) {
    if (!this.validateObj(obj)) return false;
    if (this._objs.some((item) => item.id === obj.id.trim())) return false;
    if (this._hasDuplicatePremiseNumber(obj.premiseNumber)) return false;
    this._objs.push(this._cloneObj(obj));
    this.save();
    return true;
  }

  editObj(id, patch) {
    if (typeof id !== 'string' || id.trim() === '') return false;
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return false;

    const index = this._objs.findIndex((obj) => obj.id === id);
    if (index === -1) return false;

    if (
      Object.prototype.hasOwnProperty.call(patch, 'id') ||
      Object.prototype.hasOwnProperty.call(patch, 'author') ||
      Object.prototype.hasOwnProperty.call(patch, 'createdAt')
    ) {
      return false;
    }

    const merged = { ...this._objs[index], ...patch };
    if (!this.validateObj(merged)) return false;
    if (this._hasDuplicatePremiseNumber(merged.premiseNumber, index)) return false;

    this._objs[index] = this._cloneObj(merged);
    this.save();
    return true;
  }

  removeObj(id) {
    if (typeof id !== 'string' || id.trim() === '') return false;
    const index = this._objs.findIndex((obj) => obj.id === id);
    if (index === -1) return false;
    this._objs.splice(index, 1);
    this.save();
    return true;
  }

  addAll(objs) {
    if (!Array.isArray(objs)) return [];
    const added = [];
    for (const obj of objs) {
      if (this.addObj(obj)) {
        added.push(this.getObj(obj.id));
      }
    }
    return added;
  }

  /* ---------- сохранение и восстановление localStorage ---------- */

  _serializeObj(obj) {
    const copy = this._cloneObj(obj);
    copy.createdAt = copy.createdAt.toISOString();
    return copy;
  }

  save() {
    try {
      const payload = {
        version: 1,
        savedAt: new Date().toISOString(),
        items: this._objs.map((obj) => this._serializeObj(obj)),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (error) {
      return false;
    }
  }

  restore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.items)
          ? parsed.items
          : null;
      if (!items) return null;

      const restored = [];
      const seenIds = new Set();
      const seenNumbers = new Set();
      for (const rawItem of items) {
        if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
        const createdAt = this._toDate(rawItem.createdAt);
        if (!createdAt) continue;
        const obj = { ...rawItem, createdAt };
        if (!this.validateObj(obj)) continue;
        if (seenIds.has(obj.id.trim()) || seenNumbers.has(obj.premiseNumber)) continue;
        seenIds.add(obj.id.trim());
        seenNumbers.add(obj.premiseNumber);
        restored.push(this._cloneObj(obj));
      }
      this._objs = restored;
      return restored.length;
    } catch (error) {
      return null;
    }
  }

  clear() {
    this._objs = [];
    this.save();
    return true;
  }
}

window.STORAGE_KEY = STORAGE_KEY;
window.DEPARTMENT_TREE = DEPARTMENT_TREE;
window.PREMISE_TYPES = PREMISE_TYPES;
window.PREMISE_STATUSES = PREMISE_STATUSES;
window.REPAIR_TYPES = REPAIR_TYPES;
window.SORT_FIELDS = SORT_FIELDS;
window.INITIAL_PREMISES = INITIAL_PREMISES;
window.PremiseCollection = PremiseCollection;
