"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

type CourseRecord = {
  id: string;
  user_id: string;
  subject_name: string;
  subject_code: string | null;
  semester: string;
  attended_classes: number;
  total_classes: number;
  icon: string;
  created_at: string;
  updated_at: string;
};

type ScheduleItem = {
  time: string;
  roomNumber: string;
  subject: string;
  type: string;
};

const TIMETABLE: Record<number, { label: string; classes: ScheduleItem[] }> = {
  0: {
    label: "Sunday",
    classes: [{ time: "Weekend", roomNumber: "Home", subject: "Self Study / Coding Practice", type: "Off" }],
  },
  1: {
    label: "Monday",
    classes: [
      { time: "09:00 - 10:00 AM", roomNumber: "CS-201", subject: "Data Structures & Algos", type: "Lecture" },
      { time: "10:15 - 11:15 AM", roomNumber: "CS-Lab 2", subject: "Operating Systems", type: "Lab" },
      { time: "12:00 - 01:00 PM", roomNumber: "CS-104", subject: "Database Systems", type: "Lecture" },
    ],
  },
  2: {
    label: "Tuesday",
    classes: [
      { time: "09:00 - 10:00 AM", roomNumber: "CS-105", subject: "Computer Networks", type: "Lecture" },
      { time: "11:00 - 12:00 PM", roomNumber: "CS-202", subject: "Software Engineering", type: "Lecture" },
      { time: "02:00 - 03:30 PM", roomNumber: "CS-Lab 1", subject: "Data Structures & Algos", type: "Lab" },
    ],
  },
  3: {
    label: "Wednesday",
    classes: [
      { time: "09:00 - 10:00 AM", roomNumber: "CS-104", subject: "Database Systems", type: "Lecture" },
      { time: "10:30 - 11:30 AM", roomNumber: "CS-201", subject: "Operating Systems", type: "Lecture" },
      { time: "01:00 - 02:30 PM", roomNumber: "CS-Lab 3", subject: "Computer Networks", type: "Lab" },
    ],
  },
  4: {
    label: "Thursday",
    classes: [
      { time: "09:30 - 10:30 AM", roomNumber: "CS-202", subject: "Software Engineering", type: "Lecture" },
      { time: "11:00 - 12:00 PM", roomNumber: "CS-201", subject: "Data Structures & Algos", type: "Tutorial" },
      { time: "02:00 - 03:30 PM", roomNumber: "CS-Lab 2", subject: "Database Systems", type: "Lab" },
    ],
  },
  5: {
    label: "Friday",
    classes: [
      { time: "09:00 - 10:00 AM", roomNumber: "CS-105", subject: "Computer Networks", type: "Lecture" },
      { time: "10:15 - 11:15 AM", roomNumber: "CS-201", subject: "Operating Systems", type: "Lecture" },
      { time: "11:30 - 12:30 PM", roomNumber: "CS-202", subject: "Software Engineering", type: "Seminar" },
    ],
  },
  6: {
    label: "Saturday",
    classes: [{ time: "10:00 - 12:00 PM", roomNumber: "Online / Lab", subject: "Competitive Programming & Git", type: "Workshop" }],
  },
};

export default function Home() {
  const [darkMode, setDarkMode] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  // Add New Course form state
  const [subjectName, setSubjectName] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [attendedInput, setAttendedInput] = useState("0");
  const [totalInput, setTotalInput] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [dayIndex, setDayIndex] = useState<number>(1);
  const [todayDayIndex, setTodayDayIndex] = useState<number>(1);
  const [clock, setClock] = useState("--:--:--");
  const [dateStr, setDateStr] = useState("");
  const [greeting, setGreeting] = useState("Welcome back, Zain Hissam!");

  useEffect(() => {
    document.body.classList.toggle("dark-theme", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClock(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      setDateStr(now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric", year: "numeric" }));
      const h = now.getHours();
      const g = h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
      setGreeting(`${g}, Zain Hissam!`);
    };
    const currentDay = new Date().getDay();
    setDayIndex(currentDay);
    setTodayDayIndex(currentDay);
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const fetchCourses = useCallback(async () => {
    if (!session) return;
    setCoursesLoading(true);
    setCoursesError(null);
    const { data, error } = await supabase
      .from("student_courses")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      setCoursesError(error.message);
    } else {
      setCourses(data || []);
    }
    setCoursesLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchCourses();
    } else {
      setCourses([]);
    }
  }, [session, fetchCourses]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const trimmedName = subjectName.trim();
    if (!trimmedName) return;

    setSubmitting(true);
    setFormError(null);

    const { error } = await supabase.from("student_courses").insert({
      user_id: session.user.id,
      subject_name: trimmedName,
      subject_code: subjectCode.trim() || null,
      semester: "4th Semester",
      attended_classes: Math.max(0, parseInt(attendedInput, 10) || 0),
      total_classes: Math.max(0, parseInt(totalInput, 10) || 0),
      icon: "menu_book",
    });

    if (error) {
      setFormError(error.message);
    } else {
      setSubjectName("");
      setSubjectCode("");
      setAttendedInput("0");
      setTotalInput("1");
      await fetchCourses();
    }
    setSubmitting(false);
  };

  const updateAttendance = async (course: CourseRecord, attendedClass: boolean) => {
    const { error } = await supabase
      .from("student_courses")
      .update({
        attended_classes: attendedClass ? course.attended_classes + 1 : course.attended_classes,
        total_classes: course.total_classes + 1,
      })
      .eq("id", course.id);

    if (error) {
      setCoursesError(error.message);
    } else {
      await fetchCourses();
    }
  };

  const deleteCourse = async (courseId: string) => {
    const { error } = await supabase
      .from("student_courses")
      .delete()
      .eq("id", courseId);

    if (error) {
      setCoursesError(error.message);
    } else {
      await fetchCourses();
    }
  };

  const circumference = 2 * Math.PI * 36;
  const totalAttended = courses.reduce((acc, c) => acc + c.attended_classes, 0);
  const totalClasses = courses.reduce((acc, c) => acc + c.total_classes, 0);
  const overallPct = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 0;

  const todayClasses = TIMETABLE[todayDayIndex]?.classes || [];
  const scheduleSummary =
    todayClasses.length === 0 || todayClasses[0].type === "Off"
      ? "Weekend mode: Great time for DSA practice or side projects."
      : `Today: ${todayClasses.length} sessions scheduled • First up: ${todayClasses[0].subject} (${todayClasses[0].time} in ${todayClasses[0].roomNumber})`;

  return (
    <>
      <header>
        <div className="logo">
          <img src="/images/logo.png" alt="UMS Logo" />
          <h2>
            U<span className="danger">M</span>S • Next.js + Supabase
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
          {session && (
            <button
              onClick={handleSignOut}
              style={{
                padding: "0.4rem 0.9rem",
                borderRadius: "0.5rem",
                border: "1px solid rgba(129,140,248,0.35)",
                background: "transparent",
                color: "var(--color-dark)",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Sign Out
            </button>
          )}
          <div className="theme-toggler" onClick={() => setDarkMode(!darkMode)} title="Toggle Theme">
            <span className={`material-icons-sharp ${!darkMode ? "active" : ""}`}>light_mode</span>
            <span className={`material-icons-sharp ${darkMode ? "active" : ""}`}>dark_mode</span>
          </div>
        </div>
      </header>

      {!isSupabaseConfigured ? (
        <div className="container" style={{ gridTemplateColumns: "1fr", maxWidth: "680px" }}>
          <div className="card-box">
            <h2>Supabase Configuration Required</h2>
            <p className="text-muted" style={{ marginTop: "0.5rem" }}>
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code>nextjs-dashboard/.env.local</code>, then restart the Next.js dev server.
            </p>
          </div>
        </div>
      ) : authLoading ? (
        <div className="container" style={{ gridTemplateColumns: "1fr", maxWidth: "500px" }}>
          <div className="card-box">
            <p>Checking authentication session...</p>
          </div>
        </div>
      ) : !session ? (
        <div className="container" style={{ gridTemplateColumns: "1fr", maxWidth: "440px" }}>
          <div className="card-box">
            <h2>Sign In to Student Dashboard</h2>
            <p className="text-muted" style={{ marginBottom: "1rem" }}>
              Sign in with your Supabase Auth account to load your courses.
            </p>
            <form onSubmit={handleSignIn} style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  padding: "0.65rem 0.9rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(129,140,248,0.3)",
                  background: "transparent",
                  color: "var(--color-dark)",
                }}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  padding: "0.65rem 0.9rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(129,140,248,0.3)",
                  background: "transparent",
                  color: "var(--color-dark)",
                }}
              />
              {authError && <p className="danger">{authError}</p>}
              <button
                type="submit"
                style={{
                  padding: "0.7rem",
                  borderRadius: "0.5rem",
                  border: "none",
                  background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="container">
          <aside>
            <div className="profile">
              <div className="top">
                <div className="profile-photo">
                  <img src="/images/profile-1.jpg" alt="Zain Hissam" />
                </div>
                <div>
                  <p>
                    Hey, <b>Zain Hissam</b>
                  </p>
                  <small className="text-muted">BSCS-4th Sem • 2nd Year</small>
                </div>
              </div>
              <div className="about">
                <div>
                  <h5>Program</h5>
                  <p>BS Computer Science (4th Semester)</p>
                </div>
                <div>
                  <h5>Year &amp; Roll</h5>
                  <p>2nd Year • CS-24-042</p>
                </div>
                <div>
                  <h5>Signed In As</h5>
                  <p>{session.user.email}</p>
                </div>
                <div>
                  <h5>Campus</h5>
                  <p>CS &amp; IT Block, Main Campus</p>
                </div>
              </div>
            </div>
          </aside>

          <main>
            <div className="hero-banner">
              <div className="hero-left">
                <span className="semester-pill">BSCS • Semester 4 (2nd Year)</span>
                <h1>{greeting}</h1>
                <p className="text-muted">{scheduleSummary}</p>
              </div>
              <div className="hero-right">
                <div className="live-clock">{clock}</div>
                <div className="live-date">{dateStr}</div>
              </div>
            </div>

            <div className="section-header">
              <h1>
                Live Attendance <small className="text-muted">(Supabase)</small>
              </h1>
              <span className="overall-badge">Overall: {overallPct}%</span>
            </div>

            {coursesError && (
              <div className="card-box" style={{ marginBottom: "1rem", borderColor: "var(--color-danger)" }}>
                <p className="danger">Error loading courses: {coursesError}</p>
              </div>
            )}

            {coursesLoading ? (
              <div className="card-box" style={{ marginBottom: "1.5rem" }}>
                <p>Loading your courses from Supabase...</p>
              </div>
            ) : courses.length === 0 ? (
              <div className="card-box" style={{ marginBottom: "1.5rem" }}>
                <p className="text-muted">No courses found for your account. Add one using the form on the right!</p>
              </div>
            ) : (
              <div className="subjects">
                {courses.map((course) => {
                  const pct =
                    course.total_classes > 0
                      ? Math.round((course.attended_classes / course.total_classes) * 100)
                      : 0;
                  const offset = circumference - (pct / 100) * circumference;
                  return (
                    <div className="subject-card" key={course.id} style={{ position: "relative" }}>
                      <button
                        onClick={() => deleteCourse(course.id)}
                        title="Delete Subject"
                        style={{
                          position: "absolute",
                          top: "0.9rem",
                          right: "0.9rem",
                          background: "transparent",
                          border: "none",
                          color: "var(--color-danger)",
                          fontSize: "1.2rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        &times;
                      </button>
                      <span className="material-icons-sharp">{course.icon || "menu_book"}</span>
                      <h3>{course.subject_name}</h3>
                      {course.subject_code && <small className="text-muted">{course.subject_code}</small>}
                      <h2>
                        {course.attended_classes}/{course.total_classes}
                      </h2>
                      <div className="progress">
                        <svg>
                          <circle
                            cx="38"
                            cy="38"
                            r="36"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                          />
                        </svg>
                        <div className="number">
                          <p>{pct}%</p>
                        </div>
                      </div>
                      <div className="att-controls">
                        <button
                          className="att-btn"
                          onClick={() => updateAttendance(course, false)}
                          title="Record Missed Class"
                        >
                          -
                        </button>
                        <small className="text-muted">Update</small>
                        <button
                          className="att-btn"
                          onClick={() => updateAttendance(course, true)}
                          title="Record Attended Class"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="timetable-card">
              <div className="timetable-header">
                <div className="day-nav">
                  <button onClick={() => setDayIndex((d) => (d === 0 ? 6 : d - 1))}>&lt;</button>
                  <h2>{TIMETABLE[dayIndex].label}&apos;s Timetable</h2>
                  <button onClick={() => setDayIndex((d) => (d === 6 ? 0 : d + 1))}>&gt;</button>
                </div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Room</th>
                    <th>Subject</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {TIMETABLE[dayIndex].classes.map((c, idx) => (
                    <tr key={idx}>
                      <td>{c.time}</td>
                      <td>{c.roomNumber}</td>
                      <td>{c.subject}</td>
                      <td>{c.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </main>

          <div className="right">
            <div className="card-box">
              <h2>Add New Course</h2>
              <form onSubmit={handleAddCourse} style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                <input
                  type="text"
                  placeholder="Subject Name (e.g. Linear Algebra)"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  required
                  style={{
                    padding: "0.55rem 0.85rem",
                    borderRadius: "0.5rem",
                    border: "1px solid rgba(129,140,248,0.3)",
                    background: "transparent",
                    color: "var(--color-dark)",
                  }}
                />
                <input
                  type="text"
                  placeholder="Course Code (e.g. CS-206)"
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  style={{
                    padding: "0.55rem 0.85rem",
                    borderRadius: "0.5rem",
                    border: "1px solid rgba(129,140,248,0.3)",
                    background: "transparent",
                    color: "var(--color-dark)",
                  }}
                />
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="number"
                    min="0"
                    placeholder="Attended"
                    value={attendedInput}
                    onChange={(e) => setAttendedInput(e.target.value)}
                    style={{
                      flex: 1,
                      padding: "0.55rem 0.85rem",
                      borderRadius: "0.5rem",
                      border: "1px solid rgba(129,140,248,0.3)",
                      background: "transparent",
                      color: "var(--color-dark)",
                    }}
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Total"
                    value={totalInput}
                    onChange={(e) => setTotalInput(e.target.value)}
                    style={{
                      flex: 1,
                      padding: "0.55rem 0.85rem",
                      borderRadius: "0.5rem",
                      border: "1px solid rgba(129,140,248,0.3)",
                      background: "transparent",
                      color: "var(--color-dark)",
                    }}
                  />
                </div>
                {formError && <p className="danger">{formError}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: "0.65rem",
                    borderRadius: "0.5rem",
                    border: "none",
                    background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                    color: "#fff",
                    fontWeight: 600,
                    cursor: "pointer",
                    opacity: submitting ? 0.6 : 1,
                  }}
                >
                  {submitting ? "Saving..." : "Add Course"}
                </button>
              </form>
            </div>

            <div className="card-box">
              <h2>Announcements</h2>
              <div className="message">
                <p>
                  <b>Academic</b> Summer training internship with Live Projects.
                </p>
                <small className="text-muted">2 Minutes Ago</small>
              </div>
              <div className="message">
                <p>
                  <b>Co-curricular</b> Global internship opportunity by Student organization.
                </p>
                <small className="text-muted">10 Minutes Ago</small>
              </div>
              <div className="message">
                <p>
                  <b>Examination</b> Instructions for Mid Term Examination.
                </p>
                <small className="text-muted">Yesterday</small>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
