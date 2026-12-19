import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  CssBaseline,
  IconButton,
  LinearProgress,
  Tab,
  Tabs,
  TextField,
  ThemeProvider,
  Tooltip,
  createTheme,
} from "@mui/material";
import {
  AddRounded,
  ArrowOutwardRounded,
  AutoAwesomeRounded,
  CheckCircleRounded,
  CloseRounded,
  DeleteOutlineRounded,
  EventAvailableRounded,
  InsertChartRounded,
  NotificationsActiveRounded,
  ScheduleRounded,
  TaskAltRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
} from "@mui/icons-material";

const TASKS_KEY = "daymark.tasks.v1";
const EVENTS_KEY = "daymark.events.v1";
const REPORTS_KEY = "daymark.reports.v1";
const FILTERS = ["All", "Today", "Upcoming", "Done"];
const VIEWS = ["Dashboard", "Calendar", "Reports"];
const EVENT_COLORS = ["#6657e8", "#39a6ff", "#ef7da5", "#29b89a", "#f2a93b"];

function readJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function formatDueDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function dateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localDateTimeValue(date = new Date()) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
}

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#5b4cf0", dark: "#4434cf", light: "#eeeafd" },
    secondary: { main: "#39a6ff" },
    background: { default: "#f6f7fc", paper: "#ffffff" },
    text: { primary: "#17172b", secondary: "#777894" },
  },
  shape: { borderRadius: 16 },
  typography: { fontFamily: '"Inter", "Segoe UI", Arial, sans-serif' },
});

function App() {
  const [tasks, setTasks] = useState(() => readJson(TASKS_KEY, []));
  const [events, setEvents] = useState(() => readJson(EVENTS_KEY, []));
  const [reports, setReports] = useState(() => readJson(REPORTS_KEY, []));
  const [view, setView] = useState("Dashboard");
  const [filter, setFilter] = useState("All");
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [error, setError] = useState("");
  const [permission, setPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "unsupported",
  );
  const titleInput = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); }
    catch (storageError) { setError(`Tasks could not be saved: ${storageError.message}`); }
  }, [tasks]);

  useEffect(() => {
    try { localStorage.setItem(EVENTS_KEY, JSON.stringify(events)); }
    catch (storageError) { setError(`Events could not be saved: ${storageError.message}`); }
  }, [events]);

  useEffect(() => {
    try { localStorage.setItem(REPORTS_KEY, JSON.stringify(reports)); }
    catch (storageError) { setError(`Reports could not be saved: ${storageError.message}`); }
  }, [reports]);

  useEffect(() => {
    if (permission !== "granted" || !("Notification" in window)) return undefined;

    const checkReminders = () => {
      const now = Date.now();
      const taskDue = tasks.filter((task) =>
        !task.completed && !task.reminded && task.dueAt && new Date(task.dueAt).getTime() <= now,
      );
      const eventDue = events.filter((event) =>
        !event.reminded && new Date(event.startsAt).getTime() <= now,
      );

      taskDue.forEach((task) => {
        new Notification("Daymark task reminder", { body: task.title, tag: `task-${task.id}` });
      });
      eventDue.forEach((event) => {
        new Notification("Daymark event reminder", { body: event.title, tag: `event-${event.id}` });
      });
      if (taskDue.length) setTasks((current) =>
        current.map((task) => taskDue.some((item) => item.id === task.id) ? { ...task, reminded: true } : task),
      );
      if (eventDue.length) setEvents((current) =>
        current.map((event) => eventDue.some((item) => item.id === event.id) ? { ...event, reminded: true } : event),
      );
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 15000);
    return () => window.clearInterval(timer);
  }, [permission, tasks, events]);

  const completedCount = tasks.filter((task) => task.completed).length;
  const openCount = tasks.length - completedCount;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    if (filter === "Done") return task.completed;
    if (filter === "Today") return !task.completed &&
      (!task.dueAt || sameDay(new Date(task.dueAt), new Date()));
    if (filter === "Upcoming") return !task.completed && task.dueAt &&
      new Date(task.dueAt).getTime() > Date.now() &&
      !sameDay(new Date(task.dueAt), new Date());
    return true;
  }).sort((a, b) => {
    if (!a.dueAt) return b.dueAt ? 1 : b.createdAt - a.createdAt;
    if (!b.dueAt) return -1;
    return new Date(a.dueAt) - new Date(b.dueAt);
  }), [tasks, filter]);

  const addTask = (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return titleInput.current?.focus();
    if (dueAt && new Date(dueAt).getTime() <= Date.now()) {
      setError("Choose a reminder time in the future.");
      return;
    }
    setTasks((current) => [{
      id: crypto.randomUUID(),
      title: cleanTitle,
      dueAt: dueAt ? new Date(dueAt).toISOString() : "",
      completed: false,
      reminded: false,
      createdAt: Date.now(),
    }, ...current]);
    setTitle("");
    setDueAt("");
    setError("");
  };

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      setError("Desktop notifications are not supported in this browser.");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const todayLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "long", month: "long", day: "numeric",
  }).format(new Date());

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <main className="app-shell">
        <header className="topbar">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView("Dashboard"); }} aria-label="Daymark home">
            <span className="brand-mark"><CheckCircleRounded /></span>
            <span>daymark<span className="brand-period">.</span></span>
          </a>
          <nav className="main-nav" aria-label="Primary navigation">
            {VIEWS.map((item) => (
              <button
                type="button"
                key={item}
                className={view === item ? "active" : ""}
                onClick={() => setView(item)}
              >
                {item}
              </button>
            ))}
          </nav>
          <div className="topbar-note"><span className="status-dot" /> Personal workspace</div>
        </header>

        {view === "Dashboard" && (
          <DashboardView
            todayLabel={todayLabel}
            progress={progress}
            completedCount={completedCount}
            openCount={openCount}
            tasks={tasks}
            filter={filter}
            setFilter={setFilter}
            title={title}
            setTitle={setTitle}
            dueAt={dueAt}
            setDueAt={setDueAt}
            titleInput={titleInput}
            addTask={addTask}
            visibleTasks={visibleTasks}
            permission={permission}
            enableNotifications={enableNotifications}
            error={error}
            setError={setError}
            setTasks={setTasks}
            events={events}
          />
        )}
        {view === "Calendar" && (
          <CalendarView
            events={events}
            setEvents={setEvents}
            permission={permission}
            enableNotifications={enableNotifications}
          />
        )}
        {view === "Reports" && (
          <ReportsView reports={reports} setReports={setReports} />
        )}

        <footer className="page-footer">
          <span>MADE FOR SMALL, MEANINGFUL PROGRESS</span>
          <span>PRIVATE · STORED ON THIS DEVICE</span>
        </footer>
      </main>
    </ThemeProvider>
  );
}

function DashboardView({
  todayLabel, progress, completedCount, openCount, tasks, filter, setFilter,
  title, setTitle, dueAt, setDueAt, titleInput, addTask, visibleTasks,
  permission, enableNotifications, error, setError, setTasks, events,
}) {
  return (
    <section className="workspace">
      <aside className="intro">
        <div className="eyebrow"><AutoAwesomeRounded /> TODAY'S OVERVIEW</div>
        <h1>Make space for<br /><span>what matters.</span></h1>
        <p className="intro-copy">Organize tasks, events, and daily reflections in one calm workspace.</p>
        <div className="date-card">
          <div className="date-icon"><ScheduleRounded /></div>
          <div><span className="date-caption">TODAY</span><strong>{todayLabel}</strong></div>
        </div>
        <div className="progress-card">
          <div className="progress-head"><span>DAILY PROGRESS</span><strong>{progress}%</strong></div>
          <LinearProgress
            variant="determinate"
            value={progress}
            className="progress-track"
            sx={{ height: 7, borderRadius: 99, backgroundColor: "#ececf7", "& .MuiLinearProgress-bar": { borderRadius: 99 } }}
          />
          <p>{completedCount ? `${completedCount} task${completedCount === 1 ? "" : "s"} completed` : "A fresh start. You’ve got this."}</p>
        </div>
        <div className="overview-events">
          <EventAvailableRounded />
          <div><strong>{events.filter((item) => sameDay(new Date(item.startsAt), new Date())).length}</strong><span>events today</span></div>
        </div>
      </aside>

      <section className="task-panel" aria-label="To-do list">
        <div className="panel-heading">
          <div><span className="panel-kicker">YOUR TO-DO LIST</span><h2>Today’s focus<span className="heading-period">.</span></h2></div>
          <div className="task-total"><TaskAltRounded /><span>{openCount} remaining</span></div>
        </div>

        <form className="add-form" onSubmit={addTask}>
          <div className="input-row">
            <AddRounded className="input-plus" />
            <TextField
              inputRef={titleInput}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What would you like to get done?"
              aria-label="New task"
              variant="standard"
              fullWidth
              slotProps={{ htmlInput: { maxLength: 140 } }}
              sx={{ "& .MuiInput-underline:before": { border: 0 }, "& .MuiInput-underline:after": { border: 0 }, "& .MuiInputBase-input": { py: 1 } }}
            />
            <Button className="add-button" type="submit" variant="contained" disabled={!title.trim()} endIcon={<ArrowOutwardRounded />}>
              Add task
            </Button>
          </div>
          <div className="reminder-row">
            <label className="reminder-label" htmlFor="due-at"><NotificationsActiveRounded /> Add a reminder</label>
            <TextField
              className="date-input"
              id="due-at"
              type="datetime-local"
              value={dueAt}
              size="small"
              variant="standard"
              onChange={(event) => setDueAt(event.target.value)}
              slotProps={{ htmlInput: { min: localDateTimeValue(), "aria-label": "Reminder date and time" } }}
            />
          </div>
        </form>

        {permission !== "granted" && (
          <button className="notification-banner" type="button" onClick={enableNotifications}>
            <span className="banner-icon"><NotificationsActiveRounded /></span>
            <span className="banner-copy"><strong>Never miss a moment</strong><small>Turn on desktop alerts for tasks and events.</small></span>
            {permission === "default" && <span className="banner-action">Enable <ArrowOutwardRounded /></span>}
          </button>
        )}

        <Tabs
          value={FILTERS.indexOf(filter)}
          onChange={(_, index) => setFilter(FILTERS[index])}
          className="filter-row"
          aria-label="Filter tasks"
        >
          {FILTERS.map((item) => {
            const count = item === "Done" ? completedCount
              : item === "Upcoming" ? tasks.filter((task) => !task.completed && task.dueAt && new Date(task.dueAt) > new Date()).length
              : item === "Today" ? openCount : tasks.length;
            return <Tab key={item} label={<span>{item}<em>{count}</em></span>} />;
          })}
        </Tabs>

        {error && (
          <Alert severity="error" className="error-message" action={
            <IconButton size="small" aria-label="Dismiss error" onClick={() => setError("")}><CloseRounded /></IconButton>
          }>{error}</Alert>
        )}

        <div className="task-list" aria-live="polite">
          {visibleTasks.length ? visibleTasks.map((task) => (
            <article className={`task-item ${task.completed ? "completed" : ""}`} key={task.id}>
              <Tooltip title={task.completed ? "Mark incomplete" : "Mark complete"}>
                <Checkbox
                  checked={task.completed}
                  onChange={() => setTasks((current) => current.map((item) =>
                    item.id === task.id ? { ...item, completed: !item.completed, reminded: true } : item,
                  ))}
                  icon={<span className="check-ring" />}
                  checkedIcon={<CheckCircleRounded />}
                  inputProps={{ "aria-label": task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}` }}
                />
              </Tooltip>
              <div className="task-content">
                <span className="task-title">{task.title}</span>
                {task.dueAt && <span className="task-due"><ScheduleRounded /> {formatDueDate(task.dueAt)}</span>}
              </div>
              {task.dueAt && !task.completed && (
                <span className={`reminder-indicator ${task.reminded ? "reminded" : ""}`}><NotificationsActiveRounded /></span>
              )}
              <Tooltip title="Delete task">
                <IconButton className="delete-button" onClick={() => setTasks((current) => current.filter((item) => item.id !== task.id))}>
                  <DeleteOutlineRounded />
                </IconButton>
              </Tooltip>
            </article>
          )) : (
            <div className="empty-state">
              <div className="empty-icon">{filter === "Done" ? <CheckCircleRounded /> : <TaskAltRounded />}</div>
              <strong>{filter === "Done" ? "Nothing checked off yet" : "A little space to begin"}</strong>
              <p>{filter === "Done" ? "Complete a task and it will find its way here." : "Add a task above and take it one step at a time."}</p>
            </div>
          )}
        </div>
        <footer className="panel-footer">
          <span><span className="footer-sparkle">✦</span> Saved locally</span>
          {completedCount > 0 && (
            <button className="clear-completed" type="button" onClick={() =>
              setTasks((current) => current.filter((task) => !task.completed))
            }>Clear completed</button>
          )}
        </footer>
      </section>
    </section>
  );
}

function CalendarView({ events, setEvents, permission, enableNotifications }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [eventTitle, setEventTitle] = useState("");
  const [startsAt, setStartsAt] = useState(localDateTimeValue(new Date(Date.now() + 3600000)));
  const [category, setCategory] = useState("Work");
  const [color, setColor] = useState(EVENT_COLORS[0]);

  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);

  const selectedKey = dateKey(selectedDate);
  const selectedEvents = events
    .filter((event) => dateKey(event.startsAt) === selectedKey)
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

  const addEvent = (event) => {
    event.preventDefault();
    const cleanTitle = eventTitle.trim();
    if (!cleanTitle) return;
    if (new Date(startsAt).getTime() <= Date.now()) return;
    setEvents((current) => [{
      id: crypto.randomUUID(),
      title: cleanTitle,
      startsAt: new Date(startsAt).toISOString(),
      category,
      color,
      reminded: false,
      createdAt: Date.now(),
    }, ...current]);
    setEventTitle("");
  };

  const changeMonth = (amount) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  return (
    <section className="calendar-page">
      <div className="view-heading">
        <div><span className="panel-kicker">YOUR SCHEDULE</span><h1>Calendar<span className="heading-period">.</span></h1></div>
        {permission !== "granted" && (
          <Button variant="outlined" startIcon={<NotificationsActiveRounded />} onClick={enableNotifications} className="notify-button">
            Enable reminders
          </Button>
        )}
      </div>

      <div className="calendar-layout">
        <section className="calendar-card" aria-label="Monthly calendar">
          <div className="calendar-toolbar">
            <h2>{new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(month)}</h2>
            <div>
              <IconButton aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeftRounded /></IconButton>
              <Button
                className="today-button"
                onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(now); }}
              >Today</Button>
              <IconButton aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRightRounded /></IconButton>
            </div>
          </div>
          <div className="weekdays">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="calendar-grid">
            {calendarDays.map((date) => {
              const dayEvents = events.filter((event) => dateKey(event.startsAt) === dateKey(date));
              return (
                <button
                  type="button"
                  key={date.toISOString()}
                  className={`calendar-day ${date.getMonth() !== month.getMonth() ? "muted-day" : ""} ${sameDay(date, selectedDate) ? "selected-day" : ""}`}
                  onClick={() => setSelectedDate(date)}
                >
                  <span className={sameDay(date, new Date()) ? "today-number" : ""}>{date.getDate()}</span>
                  <div className="day-events">
                    {dayEvents.slice(0, 3).map((event) => (
                      <span key={event.id} style={{ backgroundColor: event.color }}>{event.title}</span>
                    ))}
                    {dayEvents.length > 3 && <small>+{dayEvents.length - 3} more</small>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="event-sidebar">
          <div className="selected-date">
            <span>{new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(selectedDate)}</span>
            <strong>{new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" }).format(selectedDate)}</strong>
          </div>
          <form className="event-form" onSubmit={addEvent}>
            <span className="form-label">NEW EVENT</span>
            <TextField
              value={eventTitle}
              onChange={(event) => setEventTitle(event.target.value)}
              placeholder="Event name"
              size="small"
              fullWidth
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <TextField
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              size="small"
              fullWidth
              slotProps={{ htmlInput: { min: localDateTimeValue() } }}
            />
            <TextField
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Category"
              size="small"
              fullWidth
            />
            <div className="color-picker" aria-label="Event color">
              {EVENT_COLORS.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={color === item ? "active" : ""}
                  style={{ backgroundColor: item }}
                  aria-label={`Use ${item} event color`}
                  onClick={() => setColor(item)}
                />
              ))}
            </div>
            <Button type="submit" variant="contained" className="event-add-button" startIcon={<AddRounded />} disabled={!eventTitle.trim()}>
              Add event
            </Button>
          </form>

          <div className="agenda">
            <span className="form-label">AGENDA</span>
            {selectedEvents.length ? selectedEvents.map((event) => (
              <article className="agenda-item" key={event.id}>
                <span className="agenda-dot" style={{ backgroundColor: event.color }} />
                <div><strong>{event.title}</strong><small>{new Date(event.startsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · {event.category}</small></div>
                <IconButton size="small" onClick={() => setEvents((current) => current.filter((item) => item.id !== event.id))} aria-label={`Delete ${event.title}`}>
                  <DeleteOutlineRounded />
                </IconButton>
              </article>
            )) : (
              <div className="agenda-empty"><EventAvailableRounded /><span>No events scheduled</span></div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

function ReportsView({ reports, setReports }) {
  const [reportDate, setReportDate] = useState(dateKey(new Date()));
  const [reportTitle, setReportTitle] = useState("");
  const [reportBody, setReportBody] = useState("");
  const [mood, setMood] = useState("Focused");

  const groupedReports = useMemo(() => [...reports].sort((a, b) => b.date.localeCompare(a.date)), [reports]);

  const saveReport = (event) => {
    event.preventDefault();
    if (!reportTitle.trim() || !reportBody.trim()) return;
    setReports((current) => [{
      id: crypto.randomUUID(),
      date: reportDate,
      title: reportTitle.trim(),
      body: reportBody.trim(),
      mood,
      createdAt: Date.now(),
    }, ...current]);
    setReportTitle("");
    setReportBody("");
  };

  return (
    <section className="reports-page">
      <div className="view-heading">
        <div><span className="panel-kicker">DAILY JOURNEY</span><h1>Reports<span className="heading-period">.</span></h1></div>
        <div className="report-stat"><InsertChartRounded /><span><strong>{reports.length}</strong> entries</span></div>
      </div>
      <div className="reports-layout">
        <form className="report-editor" onSubmit={saveReport}>
          <div className="editor-heading"><div><span className="form-label">TODAY'S REPORT</span><h2>Capture the day</h2></div><TextField type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} size="small" /></div>
          <TextField
            value={reportTitle}
            onChange={(event) => setReportTitle(event.target.value)}
            placeholder="Report title"
            variant="standard"
            fullWidth
            className="report-title-input"
          />
          <TextField
            value={reportBody}
            onChange={(event) => setReportBody(event.target.value)}
            placeholder="What did you accomplish? What needs attention?"
            multiline
            minRows={8}
            fullWidth
          />
          <div className="report-actions">
            <div className="mood-picker">
              {["Focused", "Great", "Calm", "Tired"].map((item) => (
                <button type="button" key={item} className={mood === item ? "active" : ""} onClick={() => setMood(item)}>{item}</button>
              ))}
            </div>
            <Button type="submit" variant="contained" className="save-report-button" startIcon={<CheckCircleRounded />} disabled={!reportTitle.trim() || !reportBody.trim()}>
              Save report
            </Button>
          </div>
        </form>

        <aside className="report-history">
          <div className="history-heading"><span className="form-label">HISTORY</span><strong>{groupedReports.length} reports</strong></div>
          {groupedReports.length ? groupedReports.map((report) => (
            <article className="history-item" key={report.id}>
              <div className="history-date">
                <strong>{new Date(`${report.date}T12:00:00`).toLocaleDateString(undefined, { day: "2-digit" })}</strong>
                <span>{new Date(`${report.date}T12:00:00`).toLocaleDateString(undefined, { month: "short" })}</span>
              </div>
              <div className="history-content"><div><strong>{report.title}</strong><span>{report.mood}</span></div><p>{report.body}</p></div>
              <IconButton size="small" aria-label={`Delete ${report.title}`} onClick={() => setReports((current) => current.filter((item) => item.id !== report.id))}>
                <DeleteOutlineRounded />
              </IconButton>
            </article>
          )) : (
            <div className="history-empty"><InsertChartRounded /><strong>No reports yet</strong><p>Your first daily reflection will appear here.</p></div>
          )}
        </aside>
      </div>
    </section>
  );
}

export default App;

