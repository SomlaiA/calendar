const $ = id => document.getElementById(id);

const STORAGE_EVENTS = "napjaim_events_v1";
const STORAGE_TODOS = "napjaim_todos_v1";

function loadStorage(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Nem sikerült betölteni az adatokat:", error);
    return [];
  }
}

let events = loadStorage(STORAGE_EVENTS);
let todos = loadStorage(STORAGE_TODOS);

let currentMonth = new Date();
let selectedDate = dateKey(new Date());
let calendarMode = "month";
let todoMode = "daily";
let editingEventId = null;
let editingTodoId = null;


// DÁTUMKEZELÉS

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function mondayOf(date) {
  const result = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const day = (result.getDay() + 6) % 7;

  result.setDate(result.getDate() - day);

  return result;
}

function saveEvents() {
  localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events));
}

function saveTodos() {
  localStorage.setItem(STORAGE_TODOS, JSON.stringify(todos));
}


// NÉZETEK

function showView(id) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("active");
  });

  $(id).classList.add("active");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function showHome() {
  showView("homeView");
}

function openCalendar() {
  showView("calendarView");
  renderCalendar();
}

function openTodo() {
  showView("todoView");
  renderTodos();
}


// FŐMENÜ DÁTUMA

$("todayText").textContent = new Intl.DateTimeFormat("hu-HU", {
  dateStyle: "full"
}).format(new Date());


// NAPTÁR NÉZETVÁLTÓ

function setCalendarMode(mode) {
  calendarMode = mode;

  const weekly = mode === "week";

  $("calendarViewToggle").classList.toggle("is-week", weekly);

  $("calendarViewToggle").setAttribute(
    "aria-pressed",
    String(weekly)
  );

  $("monthSwitchLabel").classList.toggle("active", !weekly);
  $("weekSwitchLabel").classList.toggle("active", weekly);

  $("weeklySummary").style.display = weekly ? "block" : "none";

  renderCalendar();
}

$("calendarViewToggle").addEventListener("click", () => {
  if (calendarMode === "month") {
    currentMonth = new Date();
    setCalendarMode("week");
  } else {
    setCalendarMode("month");
  }
});


// A NAPTÁR MA GOMBJA
// Közvetlenül a mai nap részleteit nyitja meg.

$("todayButton").addEventListener("click", () => {
  const today = new Date();
  const todayKey = dateKey(today);

  currentMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  openDay(todayKey);
});


// ELŐZŐ ÉS KÖVETKEZŐ HÓNAP / HÉT

$("prevMonth").addEventListener("click", () => {
  if (calendarMode === "month") {
    currentMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() - 1,
      1
    );
  } else {
    currentMonth.setDate(
      currentMonth.getDate() - 7
    );
  }

  renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
  if (calendarMode === "month") {
    currentMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + 1,
      1
    );
  } else {
    currentMonth.setDate(
      currentMonth.getDate() + 7
    );
  }

  renderCalendar();
});


// NAPTÁR MEGJELENÍTÉSE

function renderCalendar() {
  const grid = $("calendarDays");

  grid.innerHTML = "";

  const weekdayRow = document.querySelector(".weekday-row");
  const todayKey = dateKey(new Date());

  if (calendarMode === "month") {
    $("monthTitle").textContent = new Intl.DateTimeFormat("hu-HU", {
      month: "long",
      year: "numeric"
    }).format(currentMonth);

    weekdayRow.style.display = "grid";

    const first = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      1
    );

    const offset = (first.getDay() + 6) % 7;

    const start = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      1 - offset
    );

    for (let i = 0; i < 42; i++) {
      const date = new Date(start);

      date.setDate(start.getDate() + i);

      grid.appendChild(
        createDayCell(
          date,
          date.getMonth() !== currentMonth.getMonth(),
          todayKey
        )
      );
    }
  } else {
    weekdayRow.style.display = "grid";

    const start = mondayOf(currentMonth);

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const sameMonth = start.getMonth() === end.getMonth();

    const monthText = sameMonth
      ? new Intl.DateTimeFormat("hu-HU", {
          month: "long",
          year: "numeric"
        }).format(start)
      : `${new Intl.DateTimeFormat("hu-HU", {
          month: "short"
        }).format(start)} – ${new Intl.DateTimeFormat("hu-HU", {
          month: "short",
          year: "numeric"
        }).format(end)}`;

    $("monthTitle").textContent =
      `${monthText} · ${start.getDate()}–${end.getDate()}.`;

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);

      date.setDate(start.getDate() + i);

      grid.appendChild(
        createDayCell(date, false, todayKey)
      );
    }
  }

  if (calendarMode === "week") {
    renderWeeklySummary(mondayOf(currentMonth));
  }
}


// NAPTÁR NAPJAI

function createDayCell(date, muted, todayKey) {
  const key = dateKey(date);

  const dayEvents = events
    .filter(event => event.date === key)
    .sort((a, b) =>
      (a.time || "").localeCompare(b.time || "")
    );

  const button = document.createElement("button");

  button.type = "button";

  button.className = "day-cell" +
    (muted ? " muted" : "") +
    (key === todayKey ? " today" : "");

  const hasLove = dayEvents.some(
    event => event.category === "love"
  );

  const hasProgram = dayEvents.some(
    event => event.category === "program" || !event.category
  );

  if (hasLove) {
    button.classList.add("has-love-event");
  } else if (hasProgram) {
    button.classList.add("has-program-event");
  }

  button.setAttribute(
    "aria-label",
    `${key}, ${dayEvents.length} esemény`
  );

  const number = document.createElement("span");

  number.className = "day-number";
  number.textContent = date.getDate();

  button.appendChild(number);

  dayEvents.slice(0, 3).forEach(event => {
    const chip = document.createElement("span");

    chip.className = "event-chip " +
      (event.category === "love" ? "love-chip" : "program-chip");

    chip.textContent =
      `${event.time ? event.time + " · " : ""}${event.title}`;

    button.appendChild(chip);
  });

  if (dayEvents.length > 3) {
    const more = document.createElement("span");

    more.className = "event-chip";
    more.textContent = `+${dayEvents.length - 3} további`;

    button.appendChild(more);
  }

  button.addEventListener("click", () => {
    openDay(key);
  });

  return button;
}


// HETI ÖSSZEFOGLALÓ

function renderWeeklySummary(start) {
  const weekEvents = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(start);

    date.setDate(start.getDate() + i);

    const key = dateKey(date);

    events
      .filter(event => event.date === key)
      .forEach(event => {
        weekEvents.push({
          ...event,
          dateObject: date
        });
      });
  }

  const dayCount = new Set(
    weekEvents.map(event => event.date)
  ).size;

  $("summaryEventCount").textContent = weekEvents.length;
  $("summaryDayCount").textContent = dayCount;
  $("summaryTitle").textContent = "Ezen a héten";

  const list = $("summaryList");

  list.innerHTML = "";

  if (!weekEvents.length) {
    const empty = document.createElement("p");

    empty.textContent = "Erre a hétre még nincs esemény.";

    list.appendChild(empty);

    return;
  }

  weekEvents.sort((a, b) =>
    a.date.localeCompare(b.date) ||
    (a.time || "").localeCompare(b.time || "")
  );

  weekEvents.forEach(event => {
    const row = document.createElement("div");

    row.className = "summary-item";

    const date = document.createElement("span");

    date.textContent = new Intl.DateTimeFormat("hu-HU", {
      weekday: "short",
      day: "numeric"
    }).format(event.dateObject);

    const title = document.createElement("strong");

    title.textContent =
      `${event.time ? event.time + " · " : ""}${event.title}`;

    row.append(date, title);

    list.appendChild(row);
  });
}


// NAP RÉSZLETEI

function openDay(key) {
  selectedDate = key;

  const date = new Date(`${key}T12:00:00`);

  $("dayTitle").textContent =
    new Intl.DateTimeFormat("hu-HU", {
      weekday: "long"
    }).format(date) + ".";

  $("dayDateLarge").textContent =
    new Intl.DateTimeFormat("hu-HU", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(date);

  renderDayEvents();

  showView("dayView");
}

function renderDayEvents() {
  const list = $("dayEventList");

  list.innerHTML = "";

  const dayEvents = events
    .filter(event => event.date === selectedDate)
    .sort((a, b) =>
      (a.time || "").localeCompare(b.time || "")
    );

  if (!dayEvents.length) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.style.display = "block";
    empty.textContent = "Erre a napra még nincs esemény felvéve.";

    list.appendChild(empty);
  }

  dayEvents.forEach(event => {
    const card = document.createElement("article");

    card.className = "event-card " +
      (event.category === "love" ? "event-love" : "event-program");

    const content = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = event.title;

    const details = document.createElement("p");
    details.textContent = event.details || "";

    content.append(title, details);

    const side = document.createElement("div");

    const time = document.createElement("span");

    time.className = "event-time";
    time.textContent = event.time || "Egész nap";

    const edit = document.createElement("button");

    edit.type = "button";
    edit.className = "event-edit";
    edit.textContent = "Szerkesztés";

    edit.addEventListener("click", () => {
      openEventModal(event.id);
    });

    side.append(time, document.createElement("br"), edit);

    card.append(content, side);

    list.appendChild(card);
  });
}


// ESEMÉNYEK

$("addEventButton").addEventListener("click", () => {
  openEventModal();
});

function openEventModal(id = null) {
  editingEventId = id;

  const event = events.find(item => item.id === id);

  $("eventModalTitle").textContent =
    event ? "Esemény szerkesztése" : "Új esemény";

  $("eventName").value = event?.title || "";
  $("eventTime").value = event?.time || "";
  $("eventDetails").value = event?.details || "";

  const category = event?.category || "program";

  const radio = document.querySelector(
    `input[name="eventCategory"][value="${category}"]`
  );

  if (radio) {
    radio.checked = true;
  }

  $("deleteEventButton").style.visibility =
    event ? "visible" : "hidden";

  $("eventDialog").showModal();
}

$("eventForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    title: $("eventName").value.trim(),
    time: $("eventTime").value,
    details: $("eventDetails").value.trim(),
    date: selectedDate,
    category:
      document.querySelector('input[name="eventCategory"]:checked')?.value ||
      "program"
  };

  if (!data.title) return;

  if (editingEventId) {
    const existing = events.find(
      item => item.id === editingEventId
    );

    if (existing) {
      Object.assign(existing, data);
    }
  } else {
    events.push({
      id: crypto.randomUUID(),
      ...data
    });
  }

  saveEvents();

  $("eventDialog").close();

  renderDayEvents();
  renderCalendar();
});

$("deleteEventButton").addEventListener("click", () => {
  if (
    !editingEventId ||
    !confirm("Biztosan törlöd ezt az eseményt?")
  ) {
    return;
  }

  events = events.filter(
    event => event.id !== editingEventId
  );

  saveEvents();

  $("eventDialog").close();

  renderDayEvents();
  renderCalendar();
});


// TEENDŐK NAPI / HETI NÉZETE

function setTodoMode(mode) {
  todoMode = mode;

  const weekly = mode === "weekly";

  $("todoViewToggle").classList.toggle("is-week", weekly);

  $("todoViewToggle").setAttribute(
    "aria-pressed",
    String(weekly)
  );

  $("dailyTodoLabel").classList.toggle("active", !weekly);
  $("weeklyTodoLabel").classList.toggle("active", weekly);

  renderTodos();
}

$("todoViewToggle").addEventListener("click", () => {
  setTodoMode(
    todoMode === "daily" ? "weekly" : "daily"
  );
});


// KIPIPÁLT TEENDŐK TAKARÍTÁSA
//
// NAPI TEENDŐ:
// A kipipálás napján még megmarad.
// A következő napon törlődik.
//
// HETI TEENDŐ:
// A kipipálás hetében még megmarad.
// A következő hét hétfőjén törlődik.
//
// A kipipálatlan teendők nem törlődnek.

function cleanupCompletedTodos() {
  const today = dateKey(new Date());
  const currentMonday = dateKey(mondayOf(new Date()));

  let changed = false;

  // Régi, completedDate nélküli kipipált feladatok kezelése.
  todos.forEach(todo => {
    if (todo.done && !todo.completedDate) {
      todo.completedDate = today;
      changed = true;
    }
  });

  const remaining = todos.filter(todo => {
    if (!todo.done) {
      return true;
    }

    const completedDate = todo.completedDate || today;
    const type = todo.type || "daily";

    if (type === "weekly") {
      // A heti feladat a következő hét hétfőjén törlődik.
      return completedDate >= currentMonday;
    }

    // A napi feladat a következő napon törlődik.
    return completedDate >= today;
  });

  if (remaining.length !== todos.length) {
    todos = remaining;
    changed = true;
  }

  if (changed) {
    saveTodos();
  }
}


// TEENDŐK MEGJELENÍTÉSE

function renderTodos() {
  cleanupCompletedTodos();

  const grid = $("todoGrid");

  grid.innerHTML = "";

  const visibleTodos = todos.filter(todo =>
    (todo.type || "daily") === todoMode
  );

  const completed = visibleTodos.filter(
    todo => todo.done
  ).length;

  $("todoCount").textContent =
    `${visibleTodos.length} teendő · ${completed} kész`;

  $("todoEmpty").style.display =
    visibleTodos.length ? "none" : "block";

  $("todoEmpty").textContent = todoMode === "daily"
    ? "Még nincs mai teendőd. Hozz létre egyet!"
    : "Még nincs heti teendőd. Hozz létre egyet!";

  visibleTodos.forEach(todo => {
    const card = document.createElement("article");

    card.className = "todo-card-item " +
      (todoMode === "daily" ? "todo-daily" : "todo-weekly") +
      (todo.done ? " done" : "");

    const top = document.createElement("div");

    top.className = "todo-card-top";

    const check = document.createElement("input");

    check.type = "checkbox";
    check.className = "todo-check";
    check.checked = !!todo.done;
    check.setAttribute("aria-label", "Teendő készre jelölése");

    check.addEventListener("change", () => {
      todo.done = check.checked;

      todo.completedDate = check.checked
        ? dateKey(new Date())
        : null;

      saveTodos();
      renderTodos();
    });

    const edit = document.createElement("button");

    edit.type = "button";
    edit.className = "todo-edit";
    edit.textContent = "Szerkesztés";

    edit.addEventListener("click", () => {
      openTodoModal(todo.id);
    });

    top.append(check, edit);

    const badge = document.createElement("span");

    badge.className = "todo-type-badge";
    badge.textContent =
      todoMode === "daily" ? "MAI TEENDŐ" : "HETI TEENDŐ";

    const title = document.createElement("h3");

    title.className = "todo-title";
    title.textContent = todo.title;

    const note = document.createElement("p");

    note.className = "todo-note";
    note.textContent = todo.note || "";

    card.append(top, badge, title, note);

    grid.appendChild(card);
  });
}


// ÚJ TEENDŐ

$("addTodoButton").addEventListener("click", () => {
  openTodoModal();
});

function openTodoModal(id = null) {
  editingTodoId = id;

  const todo = todos.find(item => item.id === id);

  $("todoModalTitle").textContent =
    todo ? "Teendő szerkesztése" : "Új teendő";

  $("todoTitle").value = todo?.title || "";
  $("todoNote").value = todo?.note || "";

  const type = todo?.type || todoMode;

  const radio = document.querySelector(
    `input[name="todoType"][value="${type}"]`
  );

  if (radio) {
    radio.checked = true;
  }

  $("deleteTodoButton").style.visibility =
    todo ? "visible" : "hidden";

  $("todoDialog").showModal();
}


// TEENDŐ MENTÉSE

$("todoForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    title: $("todoTitle").value.trim(),
    note: $("todoNote").value.trim(),
    type:
      document.querySelector('input[name="todoType"]:checked')?.value ||
      todoMode
  };

  if (!data.title) return;

  if (editingTodoId) {
    const existing = todos.find(
      item => item.id === editingTodoId
    );

    if (existing) {
      Object.assign(existing, data);
    }
  } else {
    todos.unshift({
      id: crypto.randomUUID(),
      ...data,
      done: false,
      completedDate: null
    });
  }

  saveTodos();

  $("todoDialog").close();

  setTodoMode(data.type);
});


// TEENDŐ TÖRLÉSE

$("deleteTodoButton").addEventListener("click", () => {
  if (
    !editingTodoId ||
    !confirm("Biztosan törlöd ezt a teendőt?")
  ) {
    return;
  }

  todos = todos.filter(
    todo => todo.id !== editingTodoId
  );

  saveTodos();

  $("todoDialog").close();

  renderTodos();
});


// ÉJFÉLI FRISSÍTÉS

let lastTodoCleanupDate = dateKey(new Date());

function checkNewDay() {
  const today = dateKey(new Date());

  if (today !== lastTodoCleanupDate) {
    lastTodoCleanupDate = today;

    cleanupCompletedTodos();

    if ($("todoView").classList.contains("active")) {
      renderTodos();
    }

    if ($("homeView").classList.contains("active")) {
      $("todayText").textContent =
        new Intl.DateTimeFormat("hu-HU", {
          dateStyle: "full"
        }).format(new Date());
    }
  }
}

setInterval(checkNewDay, 30000);

window.addEventListener("focus", checkNewDay);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    checkNewDay();
  }
});


// MODALOK BEZÁRÁSA

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    $(button.dataset.close).close();
  });
});


// INDÍTÁS

setCalendarMode("month");
setTodoMode("daily");
renderCalendar();

// ===== MINIGAME =====

const GAME_DATE_KEY = "napjaim_game_date";
const GAME_NUMBER_KEY = "napjaim_game_number";
const GAME_PLAYED_KEY = "napjaim_game_played";
const GAME_WINS_KEY = "napjaim_game_wins";

// Mai dátum
function getGameToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
}

// Napi szám generálása
function prepareDailyGame() {
  const today = getGameToday();
  const savedDate = localStorage.getItem(GAME_DATE_KEY);

  if (savedDate !== today) {
    const randomNumber = Math.floor(Math.random() * 9) + 1;

    localStorage.setItem(GAME_DATE_KEY, today);
    localStorage.setItem(GAME_NUMBER_KEY, randomNumber);
    localStorage.setItem(GAME_PLAYED_KEY, "false");
  }
}

// Minigame megnyitása
function openMinigame() {
  prepareDailyGame();

  $("homeView").classList.remove("active");
  $("minigameScreen").classList.add("active");

  updateGameWins();
  renderMinigame();
}

// Visszalépés
function closeMinigame() {
  $("minigameScreen").classList.remove("active");
  showHome();

  updateGameWins();
}

// Találatok száma
function updateGameWins() {
  const wins = Number(
    localStorage.getItem(GAME_WINS_KEY) || 0
  );

  $("totalWins").textContent = wins;
}

// Játék kirajzolása
function renderMinigame() {
  prepareDailyGame();

  const played =
    localStorage.getItem(GAME_PLAYED_KEY) === "true";

  const correctNumber =
    Number(localStorage.getItem(GAME_NUMBER_KEY));

  const buttons = document.querySelectorAll(".game-grid button");

  buttons.forEach(button => {
    const number = Number(button.textContent);

    button.classList.remove("selected", "correct");

    button.disabled = played;

    if (played && number === correctNumber) {
      button.classList.add("correct");
    }
  });

  $("gameMessage").textContent = played
    ? "Mára már játszottál! Holnap újra próbálkozhatsz."
    : "Válassz egy számot 1 és 9 között!";
}

// Tippelés
function guessNumber(number) {
  prepareDailyGame();

  if (localStorage.getItem(GAME_PLAYED_KEY) === "true") {
    return;
  }

  const correctNumber =
    Number(localStorage.getItem(GAME_NUMBER_KEY));

  const buttons = document.querySelectorAll(".game-grid button");

  buttons.forEach(button => {
    const buttonNumber = Number(button.textContent);

    button.disabled = true;

    if (buttonNumber === number) {
      button.classList.add("selected");
    }

    if (buttonNumber === correctNumber) {
      button.classList.remove("selected");
      button.classList.add("correct");
    }
  });

  localStorage.setItem(GAME_PLAYED_KEY, "true");

  if (number === correctNumber) {
    const wins = Number(
      localStorage.getItem(GAME_WINS_KEY) || 0
    );

    localStorage.setItem(GAME_WINS_KEY, wins + 1);

    $("gameMessage").textContent =
      "Gratulálok! Eltaláltad! 🎉";

  } else {
    $("gameMessage").textContent =
      "Nem talált! A mai szám: " + correctNumber;
  }

  updateGameWins();
}

// Éjfél ellenőrzése
setInterval(() => {
  const oldDate = localStorage.getItem(GAME_DATE_KEY);

  if (oldDate !== getGameToday()) {
    prepareDailyGame();

    if ($("minigameScreen").classList.contains("active")) {
      renderMinigame();
    }
  }
}, 10000);

// Indítás
prepareDailyGame();
updateGameWins();