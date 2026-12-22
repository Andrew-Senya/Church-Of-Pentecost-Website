import { useEffect, useState } from "react";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  CloudUpload,
  Inbox,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Trash2,
  UsersRound,
} from "lucide-react";
import { gooeyToast } from "goey-toast";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const { request } = useAuth();
  const [data, setData] = useState({
    content: { settings: {}, sermons: [] },
    stats: {},
    inquiries: [],
    prayers: [],
    notifications: [],
    events: [],
  });
  const [busy, setBusy] = useState("");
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
    await request("/admin/service", {
      method: "PUT",
      body: JSON.stringify(Object.fromEntries(form)),
    });
    gooeyToast.success("Service information updated");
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
  const createEvent = async (form) => {
    const result = await request("/admin/events", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) });
    const emailSent = result.delivery?.email?.sent || 0;
    const smsSent = result.delivery?.sms?.sent || 0;
    if (!result.delivery?.email?.configured && !result.delivery?.sms?.configured) gooeyToast.warning("Event published; external delivery is not configured", { description: "Add Resend and Arkesel credentials to deliver event details by email and SMS." });
    else gooeyToast.success("Event published and members notified", { description: `${emailSent} registered emails and ${smsSent} registered phone numbers accepted for delivery. ${result.delivery?.membersWithoutValidPhone || 0} invalid or missing phone numbers skipped.` });
  };
  const uploadSermon = async (form) => {
    await request("/admin/sermons", { method: "POST", body: form });
    gooeyToast.success("Sermon published", {
      description:
        "The video is stored in Cloudinary and visible on the website.",
    });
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
    if (!window.confirm("Remove this sermon and its Cloudinary video?")) return;
    try {
      await request(`/admin/sermons/${id}`, { method: "DELETE" });
      await load();
      gooeyToast.success("Sermon removed");
    } catch (error) {
      gooeyToast.error("Sermon could not be removed", {
        description: error.message,
      });
    }
  };
  const removeEvent = async (id) => {
    if (!window.confirm("Remove this event from the website?")) return;
    try { await request(`/admin/events/${id}`, { method: "DELETE" }); await load(); gooeyToast.success("Event removed"); }
    catch (error) { gooeyToast.error("Event could not be removed", { description: error.message }); }
  };
  const settings = data.content?.settings || {};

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
                <small>Homepage service bar</small>
                <h2>Next worship service</h2>
              </div>
            </header>
            <form onSubmit={submit(updateService)}>
              <label>
                Service label
                <input
                  name="serviceName"
                  defaultValue={settings.serviceName || "Next worship service"}
                  required
                />
              </label>
              <label>
                Date and time
                <input
                  name="serviceTime"
                  defaultValue={settings.serviceTime || ""}
                  placeholder="Sunday, 8:00 AM"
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
        <section className="admin-card admin-events">
          <header>
            <CalendarClock />
            <div>
              <small>Email and SMS event delivery</small>
              <h2>Publish an upcoming event</h2>
            </div>
          </header>
          <form className="admin-event-form" onSubmit={submit(createEvent)}>
            <label>Event title<input name="title" required placeholder="Youth worship night" /></label>
            <label>Date and time<input name="startsAt" type="datetime-local" required /></label>
            <label>Location<input name="location" required defaultValue={settings.location || "Pentecost Junction, Feyiase, Ashanti Region, Ghana"} /></label>
            <label className="admin-event-description">Event details<textarea name="description" rows="4" required placeholder="Describe the event and anything members should bring or knowâ€¦" /></label>
            <button className="button button--primary" disabled={Boolean(busy)}>Publish and notify members</button>
          </form>
          <div className="admin-event-list">
            {data.events?.map((event) => <article key={event._id}><CalendarClock /><span><strong>{event.title}</strong><small>{new Date(event.startsAt).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</small><small><MapPin /> {event.location}</small></span><button onClick={() => removeEvent(event._id)} aria-label={`Remove ${event.title}`}><Trash2 /></button></article>)}
          </div>
        </section>
        <section className="admin-card admin-sermons">
          <header>
            <CloudUpload />
            <div>
              <small>Cloudinary media library</small>
              <h2>Publish latest sermon</h2>
            </div>
          </header>
          <form className="admin-sermon-form" onSubmit={submit(uploadSermon)}>
            <label>
              Title
              <input name="title" required />
            </label>
            <label>
              Preacher
              <input name="preacher" required />
            </label>
            <label>
              Category
              <input name="category" placeholder="Faith" />
            </label>
            <label>
              Scripture
              <input name="scripture" placeholder="John 3:16" />
            </label>
            <label>
              Date
              <input name="date" type="date" required />
            </label>
            <label className="admin-file">
              Sermon video
              <input name="media" type="file" accept="video/*" required />
              <small>MP4, WebM or MOV; maximum 100 MB.</small>
            </label>
            <button className="button button--yellow" disabled={Boolean(busy)}>
              {busy === "uploadSermon"
                ? "Uploading to Cloudinary…"
                : "Upload and publish"}
            </button>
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
                </span>
                <button
                  onClick={() => removeSermon(sermon._id)}
                  aria-label={`Remove ${sermon.title}`}
                >
                  <Trash2 />
                </button>
              </article>
            ))}
          </div>
        </section>
        <section className="admin-card admin-inbox">
          <header>
            <MessageSquareText />
            <div>
              <small>Member care</small>
              <h2>Messages from members</h2>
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
                  <p>{item.message}</p>
                  <small>
                    {item.member?.fullName} · {item.member?.email} ·{" "}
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
            <p className="empty-state">No member messages yet.</p>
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
