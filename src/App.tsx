import { useEffect, useState, type FormEvent } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { employees, manager, scoreCategories, type Employee, type Review, type Scores } from "./data";
import { hasSupabaseConfig, supabase } from "./lib/supabase";

type User =
  | { role: "manager"; name: string }
  | { role: "employee"; name: string; employee: Employee };

type Coaching = { strength: string; focus: string; nextStep: string };

const emptyScores: Scores = { output_quality: 3, attendance: 3, teamwork: 3 };
const monthNow = new Date().toISOString().slice(0, 7);
const average = (review: Review) =>
  (review.output_quality + review.attendance + review.teamwork) / 3;
const monthName = (date: string) =>
  new Date(`${date.slice(0, 7)}-02T12:00:00`).toLocaleDateString("en", {
    month: "long",
    year: "numeric",
  });
const databaseMessage = (message: string) =>
  message.includes("employee_reviews") && message.toLowerCase().includes("schema cache")
    ? "The reviews table is not set up yet. Run supabase/schema.sql in your Supabase SQL Editor, then reload."
    : message;
const showToast = (type: "error" | "success", message: string) => {
  if (type === "error") toast.error(message, { autoClose: 8000 });
  else toast.success(message, { autoClose: 5000 });
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [employeeId, setEmployeeId] = useState(employees[0].id);
  const [reviewMonth, setReviewMonth] = useState(monthNow);
  const [scores, setScores] = useState<Scores>(emptyScores);
  const [comment, setComment] = useState("");
  const [coaching, setCoaching] = useState<Coaching | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedEmployee = employees.find((person) => person.id === employeeId) ?? employees[0];

  useEffect(() => {
    const client = supabase;
    if (!user || !client) {
      setReviews([]);
      return;
    }

    let active = true;
    const loadReviews = async () => {
      setLoading(true);
      try {
        let query = client
          .from("employee_reviews")
          .select("*")
          .order("review_month", { ascending: false });
        if (user.role === "employee") {
          query = query.eq("employee_id", user.employee.id);
        }
        const { data, error: loadError } = await query;
        if (loadError) {
          if (active) {
            showToast("error", `Could not load check-ins: ${databaseMessage(loadError.message)}`);
          }
          return;
        }
        if (active) setReviews((data ?? []) as Review[]);
      } catch (reason) {
        if (active) {
          const detail = reason instanceof Error ? reason.message : "Check your network and Supabase settings.";
          showToast("error", `Could not load check-ins: ${databaseMessage(detail)}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadReviews();
    return () => { active = false; };
  }, [user]);

  const login = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    toast.dismiss();
    if (values.get("role") === "manager") {
      if (values.get("email") !== manager.email || values.get("password") !== manager.password) {
        showToast("error", "Use the demo manager email and password shown below.");
        return;
      }
      setUser({ role: "manager", name: manager.name });
    } else {
      const employee = employees.find((person) => person.id === values.get("employee"));
      if (!employee) {
        showToast("error", "Choose an employee profile.");
        return;
      }
      setUser({ role: "employee", name: employee.name, employee });
    }
  };

  const saveReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      showToast("error", "Connect Supabase first. Follow the setup steps in README.md.");
      return;
    }
    if (!comment.trim()) {
      showToast("error", "Please add a written comment.");
      return;
    }
    setSaving(true);
    toast.dismiss();
    const { error: saveError } = await supabase.from("employee_reviews").upsert(
      {
        employee_id: selectedEmployee.id,
        review_month: `${reviewMonth}-01`,
        ...scores,
        comment: comment.trim(),
        manager_name: manager.name,
        created_at: new Date().toISOString(),
      },
      { onConflict: "employee_id,review_month" },
    );
    setSaving(false);
    if (saveError) {
      showToast("error", `Could not save this check-in: ${databaseMessage(saveError.message)}`);
      return;
    }
    showToast("success", `Saved a check-in for ${selectedEmployee.name}.`);
    setComment("");
    setCoaching(null);
    setScores(emptyScores);
    const { data, error: refreshError } = await supabase
      .from("employee_reviews")
      .select("*")
      .order("review_month", { ascending: false });
    if (refreshError) {
      showToast("error", `Saved, but could not refresh check-ins: ${databaseMessage(refreshError.message)}`);
    }
    else setReviews((data ?? []) as Review[]);
  };

  const getCoaching = async () => {
    toast.dismiss();
    if (!supabase) {
      showToast("error", "Connect Supabase and deploy the AI function. See README.md.");
      return;
    }
    if (!comment.trim()) {
      showToast("error", "Add a manager comment to get coaching based on this check-in.");
      return;
    }
    setLoading(true);
    const { data, error: aiError } = await supabase.functions.invoke("coach-review", {
      body: { scores, comment: comment.trim() },
    });
    setLoading(false);
    if (aiError) {
      let detail = aiError.message;
      if (aiError instanceof FunctionsHttpError) {
        try {
          const responseBody: unknown = await aiError.context.json();
          if (
            typeof responseBody === "object" &&
            responseBody !== null &&
            "error" in responseBody &&
            typeof responseBody.error === "string"
          ) {
            detail = responseBody.error;
          } else {
            detail = `The function returned HTTP ${aiError.context.status}.`;
          }
        } catch {
          detail = `The function returned HTTP ${aiError.context.status}.`;
        }
      }
      showToast("error", `AI coaching is unavailable: ${detail}`);
      return;
    }
    if (!data || !data.strength || !data.focus || !data.nextStep) {
      showToast("error", "The AI returned an unexpected response. Please try again.");
      return;
    }
    setCoaching(data as Coaching);
    showToast("success", "AI coaching nudge is ready.");
  };

  if (!user) {
    return (
      <>
        <Login onSubmit={login} />
        <ToastContainer position="top-right" newestOnTop theme="light" />
      </>
    );
  }

  const isManager = user.role === "manager";
  const employeeReviews = isManager
    ? reviews.filter((review) => review.employee_id === selectedEmployee.id)
    : reviews;

  return (
    <main className="page">
      <header className="header">
        <a className="brand" href="#">Crystal <span>People</span></a>
        <div className="user-area">
          <span>{user.name} · {isManager ? "Manager" : "Team member"}</span>
          <button className="button button-light" onClick={() => setUser(null)}>Sign out</button>
        </div>
      </header>

      {!hasSupabaseConfig && (
        <p className="notice">Preview mode: connect Supabase to save and view check-ins.</p>
      )}
      {isManager ? (
        <>
          <section className="intro">
            <p className="eyebrow">MONTHLY TEAM CHECK-INS</p>
            <h1>Make time for good work.</h1>
            <p>Recognize progress, share a useful note, and help your team keep growing.</p>
          </section>
          <div className="layout">
            <section className="card">
              <h2>Write a check-in</h2>
              <form onSubmit={saveReview}>
                <label>Team member
                  <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
                    {employees.map((person) => <option value={person.id} key={person.id}>{person.name} — {person.title}</option>)}
                  </select>
                </label>
                <label>Month
                  <input type="month" value={reviewMonth} max={monthNow} onChange={(event) => setReviewMonth(event.target.value)} required />
                </label>
                {scoreCategories.map((category) => (
                  <label key={category.key}>{category.label}
                    <select
                      value={scores[category.key]}
                      onChange={(event) => setScores({ ...scores, [category.key]: Number(event.target.value) })}
                    >
                      {[1, 2, 3, 4, 5].map((score) => <option value={score} key={score}>{score} / 5</option>)}
                    </select>
                  </label>
                ))}
                <label>Manager comment
                  <textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} required placeholder="What went well? What could help next month?" />
                </label>
                <div className="form-actions">
                  <div className="ai-action">
                    <button className="button button-light" type="button" onClick={getCoaching} disabled={loading}>
                      {loading ? "Thinking…" : "Get AI coaching"}
                    </button>
                  </div>
                  <button className="button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save check-in"}</button>
                </div>
              </form>
              {coaching && (
                <div className="coaching">
                  <strong>AI coaching nudge</strong>
                  <p><b>Recognize:</b> {coaching.strength}</p>
                  <p><b>Explore:</b> {coaching.focus}</p>
                  <p><b>Try next:</b> {coaching.nextStep}</p>
                  <small>Use your judgment; this is a private draft, not an employee rating.</small>
                </div>
              )}
            </section>
            <section className="card">
              <h2>Team check-ins <span className="count">{reviews.length}</span></h2>
              <p className="muted">Select a person to see their recent check-in.</p>
              {loading ? <p className="muted">Loading…</p> : reviews.length ? (
                <ul className="review-list">
                  {reviews.slice(0, 10).map((review) => {
                    const person = employees.find((item) => item.id === review.employee_id);
                    return person ? (
                      <li key={review.id}>
                        <button className="review-link" onClick={() => setEmployeeId(person.id)}>
                          <span><b>{person.name}</b><small>{monthName(review.review_month)}</small></span>
                          <strong>{average(review).toFixed(1)} / 5</strong>
                        </button>
                      </li>
                    ) : null;
                  })}
                </ul>
              ) : <p className="empty">No check-ins yet. Save the first one for {selectedEmployee.name}.</p>}
            </section>
          </div>
        </>
      ) : (
        <>
          <section className="intro">
            <p className="eyebrow">YOUR MONTHLY CHECK-INS</p>
            <h1>Your progress, in one place.</h1>
            <p>Look back on your feedback and celebrate how far you've come.</p>
          </section>
          <section className="card timeline">
            <h2>Your feedback timeline <span className="count">{employeeReviews.length}</span></h2>
            {loading ? <p className="muted">Loading your check-ins…</p> : employeeReviews.length ? (
              employeeReviews.map((review) => (
                <article className="timeline-item" key={review.id}>
                  <div className="timeline-heading">
                    <div><h3>{monthName(review.review_month)}</h3><span className="muted">A note from {review.manager_name}</span></div>
                    <strong className="overall-score">{average(review).toFixed(1)} / 5</strong>
                  </div>
                  <p className="comment">“{review.comment}”</p>
                  <div className="scores">
                    {scoreCategories.map((category) => (
                      <span key={category.key}>{category.label}<b>{review[category.key]} / 5</b></span>
                    ))}
                  </div>
                </article>
              ))
            ) : <p className="empty">Your manager's check-ins will appear here when they're ready.</p>}
          </section>
        </>
      )}
      <footer>Crystal Group · Monthly reflections</footer>
      <ToastContainer position="top-right" newestOnTop theme="light" />
    </main>
  );
}

function Login({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const [role, setRole] = useState<"manager" | "employee">("manager");
  return (
    <main className="login-page">
      <section className="login-card">
        <a className="brand" href="#">Crystal <span>People</span></a>
        <h1>Make space for good work.</h1>
        <p className="muted">Sign in to share or view your monthly check-ins.</p>
        <form onSubmit={onSubmit}>
          <label>Sign in as
            <select name="role" value={role} onChange={(event) => setRole(event.target.value as "manager" | "employee")}>
              <option value="manager">Manager</option>
              <option value="employee">Team member</option>
            </select>
          </label>
          {role === "manager" ? (
            <>
              <label>Email<input type="email" name="email" defaultValue={manager.email} required /></label>
              <label>Password<input type="password" name="password" defaultValue={manager.password} required /></label>
            </>
          ) : (
            <label>Your profile
              <select name="employee" defaultValue={employees[0].id}>
                {employees.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
              </select>
            </label>
          )}
          <button className="button login-button" type="submit">Continue</button>
        </form>
        <p className="demo">Demo manager: manager@crystal.test / crystal2026</p>
      </section>
    </main>
  );
}
