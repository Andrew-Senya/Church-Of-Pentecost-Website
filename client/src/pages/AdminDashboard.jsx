import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  CloudUpload,
  Inbox,
  MapPin,
  MessageSquareText,
  Pencil,
  Radio,
  ShieldCheck,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { gooeyToast } from "goey-toast";
import { useAuth } from "../context/AuthContext";
import LiveStatus from "../components/LiveStatus";

function liveDeliverySummary(service) {
  if (!service?.alertStatus) return "";
  if (service.alertStatus === "sending") return "Sending member alerts…";
  const report = service.delivery;
  if (!report) return "Member alert delivery could not be verified.";
  if (!report.members) return "There were no active members to notify.";

  const email = report.email.configured
    ? `Email provider accepted ${report.email.sent} of ${report.email.attempted}.`
    : "Email delivery is not configured.";
  const sms = report.sms.configured
    ? `${report.sms.sandbox ? "SMS sandbox" : "SMS provider"} accepted ${report.sms.sent} of ${report.sms.attempted}.${report.sms.sandbox ? " Test mode is active." : ""}`
    : "SMS delivery is not configured.";
  const noPhone = report.membersWithoutValidPhone
    ? ` ${report.membersWithoutValidPhone} member(s) skipped for missing or invalid phone numbers.`
    : "";
  return `${email} ${sms}${noPhone}`;
}

function PageTextForm({ page, onSubmit, busy }) {
  return (
    <form className="admin-page-text" key={JSON.stringify(page)} onSubmit={onSubmit}>
      <label>Page heading<input name="title" required maxLength={100} defaultValue={page?.title} /></label>
      <label>Introduction<textarea name="introduction" required maxLength={500} rows="3" defaultValue={page?.introduction} /></label>
      <button className="button button--primary" disabled={Boolean(busy) || !page}>Save page text</button>
    </form>
  );
}

function sermonFileError(name, file) {
  if (!file) return "";
  if (!file.size) return "The selected file is empty.";
  const megabyte = 1024 * 1024;
  if (name === "media") {
    if (!file.type.startsWith("video/") && !/\.(mp4|m4v|mov|webm|avi|mkv|wmv|3gp|mpeg|mpg)$/i.test(file.name)) {
      return "Choose a video for the public recording.";
    }
    return file.size > 100 * megabyte ? "Video recordings must be 100 MB or smaller." : "";
  }

  if (!/\.(pdf|docx|mp3|m4a|wav|mp4)$/i.test(file.name)) {
    return "Choose a PDF, Word (.docx), MP3, M4A, WAV or MP4 file.";
  }
  if (/\.(pdf|docx)$/i.test(file.name)) return file.size > 10 * megabyte ? "Documents must be 10 MB or smaller." : "";
  return file.size > 50 * megabyte ? "Audio and video downloads must be 50 MB or smaller." : "";
}

function SermonFileField({ name, label, help, currentFile, selection, onSelect, disabled }) {
  const input = useRef(null);
  const descriptionId = `sermon-${name}-description`;

  return (
    <div className="admin-sermon-file"
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        event.preventDefault();
        if (!disabled && event.dataTransfer.files.length) onSelect(name, event.dataTransfer.files);
      }}
    >
      <strong>{label}</strong>
      <input
        ref={input}
        type="file"
        hidden
        disabled={disabled}
        onChange={event => {
          if (event.currentTarget.files.length) onSelect(name, event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
      <div className="admin-sermon-file__actions">
        <button type="button" className="button admin-event-cancel" disabled={disabled}
          aria-label={`Browse files for ${label.toLowerCase()}`} aria-describedby={descriptionId}
          onClick={() => input.current?.click()}
        >Browse files</button>
        {(selection?.file || selection?.error) && (
          <button type="button" className="text-link" disabled={disabled} onClick={() => onSelect(name, [])}>Clear selection</button>
        )}
      </div>
      <small id={descriptionId}>Drag a file here or use Browse files. {help}</small>
      {currentFile && <small>Current file: {currentFile}</small>}
      <div aria-live="polite">
        {selection?.file && <small className="admin-sermon-file__selection">Selected: {selection.file.name}</small>}
        {selection?.error && <small className="admin-sermon-file__error">{selection.error}</small>}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { request } = useAuth();
  const { hash } = useLocation();
  const [data, setData] = useState({
    content: { settings: {}, sermons: [] },
    stats: {},
    inquiries: [],
    prayers: [],
    notifications: [],
    events: [],
  });
  const [busy, setBusy] = useState("");
  const [editingEvent, setEditingEvent] = useState(null);
  const [editingSermon, setEditingSermon] = useState(null);
  const [sermonFiles, setSermonFiles] = useState({});
  const load = () =>
    request("/admin/overview")
      .then(setData)
      .catch((error) =>
        gooeyToast.error("Admin data could not load", {
          description: error.message,
        }),
      );
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!["#admin-calendar", "#admin-sermons", "#admin-live"].includes(hash)) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  useEffect(() => {
    if (!editingEvent) return;
    const form = document.getElementById("admin-event-form");
    form?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [editingEvent]);
  useEffect(() => {
    if (!editingSermon) return;
    const form = document.getElementById("admin-sermon-form");
    form?.scrollIntoView({ block: "center" });
    form?.elements.namedItem("title")?.focus({ preventScroll: true });
  }, [editingSermon]);
  const submit = (handler) => async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(handler.name);
    try {
      await handler(new FormData(form));
      form.reset();
      await load();
    } catch (error) {
      gooeyToast.error("Update failed", { description: error.message });
    } finally {
      setBusy("");
    }
  };
  const updateService = async (form) => {
    const result = await request("/admin/service", {
      method: "PUT",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const emailSent = result.delivery?.email?.sent || 0;
    const smsSent = result.delivery?.sms?.sent || 0;
    if (!result.delivery?.email?.configured && !result.delivery?.sms?.configured) gooeyToast.warning("Next service updated", { description: "The service is on the website, Events page and member dashboards. External email and SMS delivery is not configured." });
    else gooeyToast.success("Next service updated and members notified", { description: `${emailSent} registered emails and ${smsSent} registered phone numbers accepted for delivery.` });
  };
  const sendNotification = async (form) => {
    const result = await request("/admin/notifications", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const emailSent = result.delivery?.email?.sent || 0;
    const smsSent = result.delivery?.sms?.sent || 0;
    if (!result.delivery?.email?.configured && !result.delivery?.sms?.configured) gooeyToast.warning("Website updated; external delivery is not configured", { description: "Add Resend and Arkesel credentials to deliver email and SMS." });
    else gooeyToast.success("Website and members updated", { description: `${emailSent} registered email${emailSent === 1 ? "" : "s"} and ${smsSent} registered phone number${smsSent === 1 ? "" : "s"} accepted. ${result.delivery?.membersWithoutValidPhone || 0} member${result.delivery?.membersWithoutValidPhone === 1 ? "" : "s"} skipped for missing or invalid phone numbers.` });
  };
  const saveCalendarPage = async (form) => {
    const { calendarPage } = await request("/admin/calendar-page", {
      method: "PUT",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    setData(previous => ({ ...previous, calendarPage }));
    gooeyToast.success("Events page updated");
  };
  const live = data.content?.liveService;
  const saveLiveService = async (form) => {
    const alreadyLive = Boolean(live?.isLive);
    const { liveService } = await request(alreadyLive ? "/admin/live" : "/admin/live/start", {
      method: alreadyLive ? "PATCH" : "POST",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    setData(previous => ({ ...previous, content: { ...previous.content, liveService } }));

    if (alreadyLive) {
      gooeyToast.success("Live broadcast details updated");
      return;
    }
    const description = liveDeliverySummary(liveService);
    const report = liveService.delivery;
    if (!report || !report.email.configured || !report.sms.configured || report.sms.sandbox ||
      report.email.failed || report.sms.failed || !report.members || report.membersWithoutValidPhone) {
      gooeyToast.warning("You are live. Check member alert results.", { description });
    } else {
      gooeyToast.success("You are live", { description });
    }
  };

  const endLiveService = async () => {
    setBusy("endLiveService");
    try {
      const { liveService } = await request("/admin/live/end", { method: "POST" });
      setData(previous => ({ ...previous, content: { ...previous.content, liveService } }));
      gooeyToast.success("Live service ended");
      await load();
    } catch (error) {
      gooeyToast.error("Could not end the live service", { description: error.message });
    } finally {
      setBusy("");
    }
  };
  const saveSermonsPage = async (form) => {
    const { sermonsPage } = await request("/admin/sermons-page", {
      method: "PUT",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    setData(previous => ({ ...previous, sermonsPage }));
    gooeyToast.success("Sermons page updated");
  };
  const saveEvent = async (form) => {
    const updating = Boolean(editingEvent?._id);
    const result = await request(updating ? `/admin/events/${editingEvent._id}` : "/admin/events", { method: updating ? "PATCH" : "POST", body: JSON.stringify(Object.fromEntries(form)) });
    const emailSent = result.delivery?.email?.sent || 0;
    const smsSent = result.delivery?.sms?.sent || 0;
    setEditingEvent(null);
    if (!result.delivery?.email?.configured && !result.delivery?.sms?.configured) gooeyToast.warning(`Event ${updating ? "updated" : "published"}; external delivery is not configured`, { description: "The update is available on the website and member dashboards. Add Resend and Arkesel credentials for email and SMS." });
    else gooeyToast.success(`Event ${updating ? "updated" : "published"} and members notified`, { description: `${emailSent} registered emails and ${smsSent} registered phone numbers accepted for delivery. ${result.delivery?.membersWithoutValidPhone || 0} invalid or missing phone numbers skipped.` });
  };
  const selectSermonFile = (name, files) => {
    const file = files[0];
    const error = files.length > 1 ? "Choose one file for this field." : sermonFileError(name, file);
    setSermonFiles(previous => ({ ...previous, [name]: { file, error } }));
  };
  const saveSermon = async (form) => {
    for (const [name, selection] of Object.entries(sermonFiles)) {
      if (selection.error) throw new Error(selection.error);
      if (selection.file) form.set(name, selection.file);
    }
    const hasDownload = Boolean(form.get("download")?.size);
    if (editingSermon) {
      await request(`/admin/sermons/${editingSermon._id}`, {
        method: "PATCH",
        body: form,
      });
      setEditingSermon(null);
      setSermonFiles({});
      gooeyToast.success(hasDownload ? "Member download updated" : "Sermon details updated");
      return;
    }
    if (!hasDownload && !form.get("media")?.size) throw new Error("Choose a sermon video or a member download.");
    await request("/admin/sermons", { method: "POST", body: form });
    setSermonFiles({});
    gooeyToast.success("Sermon published");
  };
  const setInquiryStatus = async (id, status) => {
    try {
      await request(`/admin/inquiries/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
      gooeyToast.success(
        status === "resolved" ? "Message resolved" : "Message marked as read",
      );
    } catch (error) {
      gooeyToast.error("Message could not update", {
        description: error.message,
      });
    }
  };
  const acceptPrayer = async (id) => {
    setBusy(`prayer-${id}`);
    try {
      const result = await request(`/admin/prayers/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "accepted" }),
      });
      await load();
      gooeyToast.success("Prayer request accepted", {
        description: result.memberNotified
          ? "The member has been notified in their dashboard. Email and SMS delivery were also attempted."
          : "The request was accepted, but no registered member matched its email address.",
      });
    } catch (error) {
      gooeyToast.error("Prayer request could not be accepted", {
        description: error.message,
      });
    } finally {
      setBusy("");
    }
  };
  const removePrayer = async (id) => {
    if (!window.confirm("Permanently delete this prayer request?")) return;
    setBusy(`prayer-${id}`);
    try {
      await request(`/admin/prayers/${id}`, { method: "DELETE" });
      await load();
      gooeyToast.success("Prayer request deleted");
    } catch (error) {
      gooeyToast.error("Prayer request could not be deleted", {
        description: error.message,
      });
    } finally {
      setBusy("");
    }
  };
  const removeSermon = async (id) => {
    if (!window.confirm("Remove this sermon and its uploaded files?")) return;
    setBusy("removeSermon");
    try {
      await request(`/admin/sermons/${id}`, { method: "DELETE" });
      if (editingSermon?._id === id) {
        setEditingSermon(null);
        setSermonFiles({});
      }
      await load();
      gooeyToast.success("Sermon removed");
    } catch (error) {
      gooeyToast.error("Sermon could not be removed", {
        description: error.message,
      });
    } finally {
      setBusy("");
    }
  };
  const removeEvent = async (event) => {
    const ended = new Date(event.startsAt).getTime() < Date.now();
    const question = ended ? "Permanently delete this completed event from the Events page?" : "Cancel this event and notify all registered members?";
    if (!window.confirm(question)) return;
    setBusy("removeEvent");
    try {
      const result = await request(`/admin/events/${event._id}`, { method: "DELETE" });
      if (editingEvent?._id === event._id) setEditingEvent(null);
      await load();
      if (result.delivery === null) gooeyToast.success("Completed event deleted from the Events page");
      else gooeyToast.success("Event removed and members notified", {
        description: `${result.delivery?.email?.sent || 0} emails and ${result.delivery?.sms?.sent || 0} SMS messages accepted for delivery.`,
      });
    } catch (error) {
      gooeyToast.error("Event could not be removed", { description: error.message });
    } finally {
      setBusy("");
    }
  };
  const settings = data.content?.settings || {};
  const legacySermonDate = editingSermon?.date && !/^\d{4}-\d{2}-\d{2}$/.test(editingSermon.date);

  return (
    <main className="admin-page">
      <section className="admin-hero">
        <div className="container">
          <p className="eyebrow eyebrow--light">
            <span /> Secure administration
          </p>
          <h1>Church Admin Portal</h1>
          <p>
            Update the congregation, publish sermons and respond to members.
          </p>
          <div className="admin-hero__actions">
            <a className="button button--yellow" href="#admin-live">Manage live service</a>
            <a className="button button--yellow" href="#admin-calendar">Manage Events page</a>
            <a className="button button--yellow" href="#admin-sermons">Manage Sermons page</a>
          </div>
        </div>
      </section>
      <div className="container admin-content">
        <div className="admin-stats">
          <article>
            <UsersRound />
            <span>
              <strong>{data.stats?.members || 0}</strong>Active members
            </span>
          </article>
          <article>
            <Inbox />
            <span>
              <strong>{data.stats?.unreadMessages || 0}</strong>New messages
            </span>
          </article>
          <article>
            <CloudUpload />
            <span>
              <strong>{data.content?.sermons?.length || 0}</strong>Published
              sermons
            </span>
          </article>
        </div>
        <div className="admin-grid">
          <section className="admin-card">
            <header>
              <CalendarClock />
              <div>
                <small>Homepage and Events page</small>
                <h2>Next worship service</h2>
              </div>
            </header>
            <p className="admin-event-help">A Sunday date sets the time for the recurring Sunday services listed on the Events page.</p>
            <form id="admin-service-form" onSubmit={submit(updateService)}>
              <label>
                Service label
                <input
                  name="serviceName"
                  defaultValue={settings.serviceName || "Next worship service"}
                  required
                />
              </label>
              <label>
                Date and time (Ghana)
                <input
                  name="serviceStartsAt"
                  type="datetime-local"
                  defaultValue={settings.serviceStartsAt ? new Date(settings.serviceStartsAt).toISOString().slice(0, 16) : ""}
                  required
                />
              </label>
              <label>
                Location
                <input
                  name="location"
                  defaultValue={settings.location || ""}
                  required
                />
              </label>
              <button
                className="button button--primary"
                disabled={Boolean(busy)}
              >
                Save service update
              </button>
            </form>
          </section>
          <section className="admin-card">
            <header>
              <BellRing />
              <div>
                <small>Member communication</small>
                <h2>Notify all members</h2>
              </div>
            </header>
            <form onSubmit={submit(sendNotification)}>
              <label>
                Title
                <input
                  name="title"
                  required
                  placeholder="Important church update"
                />
              </label>
              <label>
                Category
                <select name="category">
                  <option value="general">General</option>
                  <option value="pastoral">Pastoral</option>
                  <option value="event">Event</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
              <label>
                Message
                <textarea
                  name="body"
                  rows="5"
                  required
                  placeholder="Write the message members should receive…"
                />
              </label>
              <button
                className="button button--primary"
                disabled={Boolean(busy)}
              >
                Publish notification
              </button>
            </form>
          </section>
        </div>
        <section id="admin-live" className="admin-card admin-live">
          <header>
            <Radio />
            <h2>Manage live service</h2>
            <div className="admin-live__header-status"><LiveStatus isLive={Boolean(live?.isLive)} /></div>
          </header>
          <p>Start streaming on your platform first. Going live here updates the homepage and Events page and sends email and SMS alerts to active members.</p>
          <form key={JSON.stringify([live?.isLive, live?.title, live?.streamUrl])} onSubmit={submit(saveLiveService)}>
            <label>Service title<input name="title" maxLength={100} required defaultValue={live?.isLive ? live.title : "Sunday worship service"} /></label>
            <label>Public broadcast link
              <input name="streamUrl" type="url" maxLength={2000} placeholder="Paste the HTTPS link to the broadcast" required defaultValue={live?.isLive ? live.streamUrl : ""} />
            </label>
            <div className="live-links">
              <button className="button button--primary" disabled={Boolean(busy)}>
                {busy === "saveLiveService" ? "Saving…" : live?.isLive ? "Save broadcast details" : "Go live and notify members"}
              </button>
              {live?.isLive && <button className="button button--red" type="button" onClick={endLiveService} disabled={Boolean(busy)}>End live service</button>}
              <Link className="text-link" to="/live">View live service page</Link>
            </div>
          </form>
          {liveDeliverySummary(live) && <p className="admin-live__feedback" role="status">{liveDeliverySummary(live)}</p>}
        </section>
        <section id="admin-calendar" className="admin-card admin-events">
          <header>
            <CalendarClock />
            <div>
              <h2>Manage Events page</h2>
            </div>
          </header>
          <div className="admin-page-links">
            <Link className="text-link" to="/events">View Events page</Link>
            <a className="text-link" href="#admin-service-form">Edit Sunday worship schedule</a>
          </div>
          <PageTextForm page={data.calendarPage} onSubmit={submit(saveCalendarPage)} busy={busy} />
          <h3>{editingEvent ? "Update calendar event" : "Publish a calendar event"}</h3>
          <p className="admin-event-help">Published events appear on the Events page. The next three upcoming events also appear on the homepage.</p>
          <form id="admin-event-form" key={editingEvent?._id || "new-event"} className="admin-event-form" onSubmit={submit(saveEvent)}>
            <label>Event title<input name="title" required placeholder="Youth worship night" defaultValue={editingEvent?.title || ""} /></label>
            <label>Date and time (Ghana)<input name="startsAt" type="datetime-local" required defaultValue={editingEvent?.startsAt ? new Date(editingEvent.startsAt).toISOString().slice(0, 16) : ""} /></label>
            <label>Location<input name="location" required defaultValue={editingEvent?.location || settings.location || "Pentecost Junction, Feyiase, Ashanti Region, Ghana"} /></label>
            <label className="admin-event-description">Event details<textarea name="description" rows="4" required placeholder="Describe the event and anything members should bring or knowâ€¦" defaultValue={editingEvent?.description || ""} /></label>
            <div className="admin-event-form__actions">
              <button className="button button--primary" disabled={Boolean(busy)}>{editingEvent ? "Save update and notify members" : "Publish and notify members"}</button>
              {editingEvent && <button type="button" className="button admin-event-cancel" onClick={() => setEditingEvent(null)}><X size={16} /> Cancel editing</button>}
            </div>
          </form>
          <div className="admin-event-list">
            {data.events?.map((event, index) => {
              const ended = new Date(event.startsAt).getTime() < Date.now();
              return <article key={event._id} className={ended ? "admin-event--ended" : ""}>
                <CalendarClock />
                <span>
                  <strong>{ended ? "Ended — " : index < 3 ? `Homepage card ${index + 1}: ` : ""}{event.isNextService ? "Next service — " : ""}{event.title}</strong>
                  <small>{new Date(event.startsAt).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" })}</small>
                  <small><MapPin /> {event.location}</small>
                </span>
                <div className="admin-event-list__actions">
                  {event.isNextService ? (
                    <button className="event-edit" disabled={Boolean(busy)} onClick={() => document.getElementById("admin-service-form")?.scrollIntoView({ behavior: "smooth", block: "center" })} aria-label="Edit worship service schedule"><Pencil /></button>
                  ) : (
                    <button className="event-edit" disabled={Boolean(busy)} onClick={() => setEditingEvent(event)} aria-label={`Edit ${event.title}`}><Pencil /></button>
                  )}
                  {(ended || !event.isNextService) && (
                    <button className={ended ? "event-delete-ended" : undefined} disabled={Boolean(busy)} onClick={() => removeEvent(event)} aria-label={`Delete ${event.title}`}>
                      <Trash2 /> {ended && "Delete ended event"}
                    </button>
                  )}
                </div>
              </article>;
            })}
            {!data.events?.length && <p className="empty-state">No calendar events yet. Publish three upcoming events to fill all homepage cards.</p>}
          </div>
        </section>
        <section className="admin-card admin-sermons" id="admin-sermons">
          <header>
            <CloudUpload />
            <div>
              <h2>Manage Sermons page</h2>
            </div>
          </header>
          <div className="admin-page-links"><Link className="text-link" to="/sermons">View Sermons page</Link></div>
          <PageTextForm page={data.sermonsPage} onSubmit={submit(saveSermonsPage)} busy={busy} />
          <h3>{editingSermon ? "Edit sermon" : "Publish a sermon"}</h3>
          <form id="admin-sermon-form" key={editingSermon?._id || "new-sermon"} className="admin-sermon-form" onSubmit={submit(saveSermon)}>
            <label>
              Title
              <input name="title" defaultValue={editingSermon?.title || ""} required />
            </label>
            <label>
              Preacher
              <input name="preacher" defaultValue={editingSermon?.preacher || ""} required />
            </label>
            <label>
              Category
              <input name="category" placeholder="Faith" defaultValue={editingSermon?.category || ""} />
            </label>
            <label>
              Scripture
              <input name="scripture" placeholder="John 3:16" defaultValue={editingSermon?.scripture || ""} />
            </label>
            <label>
              Date
              <input name="date" type={legacySermonDate ? "text" : "date"} defaultValue={editingSermon?.date || ""} required={!editingSermon} />
            </label>
            {!editingSermon && (
              <SermonFileField name="media" label="Public video recording" help="Maximum 100 MB."
                selection={sermonFiles.media} onSelect={selectSermonFile} disabled={Boolean(busy)}
              />
            )}
            <SermonFileField name="download" label={editingSermon?.download?.filename ? "Replace member download" : "Member download"}
              help="PDF or Word (.docx) up to 10 MB. MP3, M4A, WAV or MP4 up to 50 MB." currentFile={editingSermon?.download?.filename}
              selection={sermonFiles.download} onSelect={selectSermonFile} disabled={Boolean(busy)}
            />
            <div className="admin-sermon-edit-actions">
              <button className={`button ${editingSermon ? "button--primary" : "button--yellow"}`} disabled={Boolean(busy)}>
                {busy === "saveSermon" ? "Saving sermon…" : editingSermon ? "Save sermon" : "Upload and publish"}
              </button>
              {editingSermon && (
                <button type="button" className="button admin-event-cancel" disabled={Boolean(busy)} onClick={() => {
                  setEditingSermon(null);
                  setSermonFiles({});
                }}>Cancel editing</button>
              )}
            </div>
          </form>
          <div className="admin-sermon-list">
            {data.content?.sermons?.map((sermon) => (
              <article key={sermon._id}>
                <div
                  className="admin-sermon-thumb"
                  style={
                    sermon.thumbnailUrl
                      ? { backgroundImage: `url(${sermon.thumbnailUrl})` }
                      : undefined
                  }
                />
                <span>
                  <strong>{sermon.title}</strong>
                  <small>
                    {sermon.preacher} · {sermon.date}
                  </small>
                  {sermon.download?.filename && <small>Member download: {sermon.download.filename}</small>}
                </span>
                <div className="admin-sermon-list__actions">
                  <button className="sermon-edit" disabled={Boolean(busy)} onClick={() => {
                    setEditingSermon(sermon);
                    setSermonFiles({});
                  }} aria-label={`Edit ${sermon.title}`}>
                    <Pencil />
                  </button>
                  <button disabled={Boolean(busy)} onClick={() => removeSermon(sermon._id)} aria-label={`Remove ${sermon.title}`}>
                    <Trash2 />
                  </button>
                </div>
              </article>
            ))}
            {!data.content?.sermons?.length && <p className="empty-state">No published sermons yet. Upload a recording or a member download to publish the first sermon.</p>}
          </div>
        </section>
        <section className="admin-card admin-inbox">
          <header>
            <MessageSquareText />
            <div>
              <small>Church inbox</small>
              <h2>Messages from members and visitors</h2>
            </div>
          </header>
          {data.inquiries?.length ? (
            data.inquiries.map((item) => (
              <article
                key={item._id}
                className={item.status === "new" ? "is-new" : ""}
              >
                <div>
                  <span className="message-item__tag">{item.status}</span>
                  <h3>{item.subject}</h3>
                  <p className="admin-inquiry-message">{item.message}</p>
                  <small>
                    {item.member?.fullName || item.visitor?.name || "Sender unavailable"}
                    {item.visitor && " (Visitor)"}
                    {(item.member?.email || item.visitor?.email) && (
                      <> · <a className="admin-inquiry-email" href={`mailto:${encodeURIComponent(item.member?.email || item.visitor.email)}`}>
                        {item.member?.email || item.visitor.email}
                      </a></>
                    )}
                    {" · "}
                    {new Date(item.createdAt).toLocaleDateString("en-GB")}
                  </small>
                </div>
                <div className="admin-inbox__actions">
                  {item.status === "new" && (
                    <button onClick={() => setInquiryStatus(item._id, "read")}>
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() => setInquiryStatus(item._id, "resolved")}
                  >
                    <CheckCircle2 /> Resolve
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">No messages from members or visitors yet.</p>
          )}
        </section>
        <section className="admin-card admin-inbox">
          <header>
            <ShieldCheck />
            <div>
              <small>Pastoral care</small>
              <h2>Prayer requests</h2>
            </div>
          </header>
          {data.prayers?.length ? (
            data.prayers.map((prayer) => (
              <article key={prayer._id} className={prayer.status === "new" ? "is-new" : ""}>
                <div>
                  <span className="message-item__tag">{prayer.status}</span>
                  <h3>{prayer.name}</h3>
                  <p>{prayer.message}</p>
                  <small>
                    {prayer.email || "No email provided"} ·{" "}
                    {new Date(prayer.createdAt).toLocaleDateString("en-GB")}
                  </small>
                </div>
                <div className="admin-inbox__actions">
                  {prayer.status !== "accepted" && (
                    <button
                      type="button"
                      disabled={busy === `prayer-${prayer._id}`}
                      onClick={() => acceptPrayer(prayer._id)}
                    >
                      <CheckCircle2 /> Accept
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-action--danger"
                    disabled={busy === `prayer-${prayer._id}`}
                    onClick={() => removePrayer(prayer._id)}
                  >
                    <Trash2 /> Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">No prayer requests yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
