import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
const API_BASE = "https://hrmbackend.stackenzo.com/api/dailyUpdate";

export default function DailyUpdate() {
    const [email, setEmail] = useState("");
    const [employee, setEmployee] = useState(null);

    const [tasks, setTasks] = useState([]);
    const [history, setHistory] = useState([]);

    const [otherWork, setOtherWork] = useState("");
    const [remarks, setRemarks] = useState("");

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState("today");
const navigator=useNavigate()
    // NEW: controls the full-screen success page
    const [submitted, setSubmitted] = useState(false);
    const [submittedInfo, setSubmittedInfo] = useState({
        message: "",
        taskCount: 0,
        time: ""
    });

    const [message, setMessage] = useState({
        type: "",
        text: ""
    });

    const showMessage = (type, text) => {
        setMessage({ type, text });
    };

    // ==========================================
    // FETCH EMPLOYEE TASKS
    // ==========================================
    const fetchTasks = async () => {
        if (!email.trim()) {
            showMessage("error", "Please enter your email address.");
            return;
        }

        try {
            setLoading(true);
            setMessage({ type: "", text: "" });

            const response = await fetch(
                `${API_BASE}/tasks?email=${encodeURIComponent(email.trim())}`
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to fetch tasks.");
            }

            setEmployee(result.employee || null);

            const fetchedTasks = (result.tasks || []).map(task => ({
                ...task,
                completion_percentage: Number(
                    task.completion_percentage ??
                    task.progress_percentage ??
                    0
                ),
                work_description: task.work_description || ""
            }));

            setTasks(fetchedTasks);

            setOtherWork(result.other_work || "");
            setRemarks(result.remarks || "");

            showMessage(
                "success",
                `Tasks loaded successfully. ${fetchedTasks.length} task(s) found.`
            );

            await fetchHistory(email.trim());

        } catch (error) {
            setEmployee(null);
            setTasks([]);
            setHistory([]);
            showMessage("error", error.message);
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // FETCH HISTORY
    // ==========================================
    const fetchHistory = async (employeeEmail = email) => {
        try {
            const response = await fetch(
                `${API_BASE}/history?email=${encodeURIComponent(employeeEmail)}`
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to fetch history.");
            }

            setHistory(result.reports || result.history || []);
        } catch (error) {
            console.error("History fetch error:", error);
        }
    };

    // ==========================================
    // UPDATE TASK PROGRESS
    // ==========================================
    const updateTask = (taskAssigneeId, field, value) => {
        setTasks(previous =>
            previous.map(task =>
                task.task_assignee_id === taskAssigneeId
                    ? { ...task, [field]: value }
                    : task
            )
        );
    };

    // ==========================================
    // SUBMIT DAILY UPDATE
    // ==========================================
    const submitReport = async () => {
        try {
            setSubmitting(true);
            setMessage({ type: "", text: "" });

            const taskUpdates = tasks
                .filter(task => {
                    return (
                        task.can_update_progress !== false &&
                        task.assignment_status !== "WAITING_TO_ACCEPT"
                    );
                })
                .filter(task => {
                    return (
                        Number(task.completion_percentage) > 0 ||
                        task.work_description.trim() !== ""
                    );
                })
                .map(task => ({
                    task_assignee_id: task.task_assignee_id,
                    completion_percentage: Number(
                        task.completion_percentage
                    ),
                    work_description: task.work_description.trim()
                }));

            const response = await fetch(`${API_BASE}/submit`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email.trim(),
                    task_updates: taskUpdates,
                    other_work: otherWork.trim(),
                    remarks: remarks.trim()
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Report submission failed.");
            }

            // Refresh history in the background
            await fetchHistory(email.trim());

            // Switch to full-screen success page
            setSubmittedInfo({
                message:
                    result.message || "Your daily update has been submitted successfully!",
                taskCount: taskUpdates.length,
                time: new Date().toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit"
                })
            });
            setSubmitted(true);
            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            showMessage("error", error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // ==========================================
    // SUCCESS PAGE ACTIONS
    // ==========================================
    const editReport = () => {
        setSubmitted(false);
        setActiveTab("today");
        setMessage({ type: "", text: "" });
    };

    const viewHistory = () => {
        setSubmitted(false);
        setActiveTab("history");
        setMessage({ type: "", text: "" });
    };

    const signOut = () => {
        navigator("/dashboard")
    };

    const getInitials = name => {
        if (!name) return "E";

        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part[0])
            .join("")
            .toUpperCase();
    };

    const formatDate = date => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusColor = status => {
        switch (status) {
            case "COMPLETED":
                return "bg-emerald-100 text-emerald-700";
            case "IN_PROGRESS":
                return "bg-blue-100 text-blue-700";
            case "WAITING_TO_ACCEPT":
                return "bg-amber-100 text-amber-700";
            default:
                return "bg-slate-100 text-slate-600";
        }
    };

    // ==========================================
    // FULL-SCREEN SUCCESS PAGE
    // ==========================================
    if (submitted) {
        return (
            <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
                <div className="flex-1 flex items-center justify-center px-5 py-10">
                    <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center">

                        {/* Check icon */}
                        <div className="mx-auto w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mb-6">
                            <svg
                                className="w-10 h-10 text-emerald-600"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                            Successfully Submitted!
                        </h1>

                        <p className="text-slate-500 mt-3">
                            {submittedInfo.message}
                        </p>

                        {/* Summary */}
                        <div className="mt-7 grid grid-cols-2 gap-3 text-left">
                            <div className="bg-slate-50 rounded-xl p-4">
                                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                                    Employee
                                </p>
                                <p className="font-semibold text-sm mt-1 truncate">
                                    {employee?.full_name || email}
                                </p>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-4">
                                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                                    Submitted At
                                </p>
                                <p className="font-semibold text-sm mt-1">
                                    {formatDate(new Date())}, {submittedInfo.time}
                                </p>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-4 col-span-2">
                                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                                    Tasks Updated
                                </p>
                                <p className="font-semibold text-sm mt-1">
                                    {submittedInfo.taskCount} task(s)
                                </p>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-8 flex flex-col gap-3">
                            <button
                                onClick={viewHistory}
                                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3"
                            >
                                View Report History
                            </button>

                            <button
                                onClick={editReport}
                                className="rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-6 py-3"
                            >
                                Edit Today's Report
                            </button>

                            <button
                                onClick={signOut}
                                className="text-sm font-semibold text-slate-500 hover:text-slate-700 mt-2"
                            >
                                Dashboard
                            </button>
                        </div>
                    </div>
                </div>

                <footer className="border-t border-slate-200 bg-white">
                    <div className="max-w-6xl mx-auto px-5 py-5 text-center text-xs text-slate-400">
                        Powered by Stackenzo | Employee Daily Reporting
                    </div>
                </footer>
            </div>
        );
    }

    // ==========================================
    // MAIN FORM
    // ==========================================
    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">

            {/* HEADER */}
            <header className="bg-white border-b border-slate-200">
                <div className="max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Daily Work Update
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Track your progress and submit your daily report.
                        </p>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                        Employee Portal
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-5 py-8">

                {/* EMAIL LOGIN */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
                    <h2 className="text-lg font-semibold">
                        Employee Verification
                    </h2>

                    <p className="text-sm text-slate-500 mt-1 mb-5">
                        Enter your registered company email address to load your tasks.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === "Enter") fetchTasks();
                            }}
                            placeholder="Enter your registered email"
                            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                        />

                        <button
                            onClick={fetchTasks}
                            disabled={loading}
                            className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-7 py-3"
                        >
                            {loading ? "Loading..." : "Load My Tasks"}
                        </button>
                    </div>
                </section>

                {/* ALERT */}
                {message.text && (
                    <div className={`mb-6 rounded-xl border p-4 text-sm ${
                        message.type === "error"
                            ? "bg-red-50 border-red-200 text-red-700"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700"
                    }`}>
                        {message.text}
                    </div>
                )}

                {employee && (
                    <>
                        {/* EMPLOYEE CARD */}
                        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl">
                                    {getInitials(employee.full_name)}
                                </div>

                                <div>
                                    <h2 className="font-bold text-lg">
                                        {employee.full_name}
                                    </h2>
                                    <p className="text-sm text-slate-500">
                                        {employee.email}
                                    </p>
                                    {employee.employee_code && (
                                        <p className="text-xs text-slate-400 mt-1">
                                            {employee.employee_code}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* TABS */}
                        <div className="flex gap-2 mb-6 border-b border-slate-200">
                            <button
                                onClick={() => setActiveTab("today")}
                                className={`px-5 py-3 text-sm font-semibold border-b-2 ${
                                    activeTab === "today"
                                        ? "border-blue-600 text-blue-600"
                                        : "border-transparent text-slate-500"
                                }`}
                            >
                                Today's Update
                            </button>

                            <button
                                onClick={() => setActiveTab("history")}
                                className={`px-5 py-3 text-sm font-semibold border-b-2 ${
                                    activeTab === "history"
                                        ? "border-blue-600 text-blue-600"
                                        : "border-transparent text-slate-500"
                                }`}
                            >
                                Report History
                            </button>
                        </div>

                        {/* ================================== */}
                        {/* TODAY TAB */}
                        {/* ================================== */}
                        {activeTab === "today" && (
                            <>
                                {/* TASK SUMMARY */}
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                                    <div className="bg-white rounded-2xl border border-slate-200 p-5">
                                        <p className="text-sm text-slate-500">
                                            Total Tasks
                                        </p>
                                        <p className="text-3xl font-bold mt-2">
                                            {tasks.length}
                                        </p>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5">
                                        <p className="text-sm text-slate-500">
                                            In Progress
                                        </p>
                                        <p className="text-3xl font-bold text-blue-600 mt-2">
                                            {tasks.filter(task =>
                                                task.assignment_status === "IN_PROGRESS"
                                            ).length}
                                        </p>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5">
                                        <p className="text-sm text-slate-500">
                                            Waiting Acceptance
                                        </p>
                                        <p className="text-3xl font-bold text-amber-600 mt-2">
                                            {tasks.filter(task =>
                                                task.assignment_status === "WAITING_TO_ACCEPT"
                                            ).length}
                                        </p>
                                    </div>
                                </div>

                                {/* TASK LIST */}
                                <section className="mb-7">
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-xl font-bold">
                                            Assigned Tasks
                                        </h2>
                                        <span className="text-sm text-slate-500">
                                            {tasks.length} tasks
                                        </span>
                                    </div>

                                    {tasks.length === 0 ? (
                                        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                                            <p className="font-semibold text-slate-600">
                                                No active tasks assigned.
                                            </p>
                                            <p className="text-sm text-slate-400 mt-1">
                                                You can still submit additional work below.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {tasks.map((task, index) => {
                                                const disabled =
                                                    task.can_update_progress === false ||
                                                    task.assignment_status === "WAITING_TO_ACCEPT";

                                                return (
                                                    <article
                                                        key={task.task_assignee_id || task.task_id || index}
                                                        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"
                                                    >
                                                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                                                            <div>
                                                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                                                    <span className="text-xs font-bold text-slate-400">
                                                                        TASK {index + 1}
                                                                    </span>

                                                                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${getStatusColor(task.assignment_status)}`}>
                                                                        {(task.assignment_status || "ASSIGNED").replaceAll("_", " ")}
                                                                    </span>

                                                                    {task.priority && (
                                                                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
                                                                            {task.priority}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <h3 className="text-lg font-bold">
                                                                    {task.title}
                                                                </h3>

                                                                <p className="text-sm text-slate-500 mt-2 whitespace-pre-wrap">
                                                                    {task.description || "No description provided."}
                                                                </p>
                                                            </div>

                                                            <div className="text-sm text-slate-500 shrink-0">
                                                                <p>
                                                                    Deadline
                                                                </p>
                                                                <p className="font-semibold text-slate-800 mt-1">
                                                                    {formatDate(task.deadline_at)}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-6 pt-5 border-t border-slate-100">
                                                            <div className="flex justify-between items-center mb-3">
                                                                <label className="font-semibold text-sm">
                                                                    Completion Progress
                                                                </label>

                                                                <span className="text-lg font-bold text-blue-600">
                                                                    {task.completion_percentage}%
                                                                </span>
                                                            </div>

                                                            <input
                                                                type="range"
                                                                min="0"
                                                                max="100"
                                                                step="5"
                                                                value={task.completion_percentage}
                                                                disabled={disabled}
                                                                onChange={e =>
                                                                    updateTask(
                                                                        task.task_assignee_id,
                                                                        "completion_percentage",
                                                                        Number(e.target.value)
                                                                    )
                                                                }
                                                                className="w-full accent-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
                                                            />

                                                            <div className="flex justify-between text-xs text-slate-400 mt-1">
                                                                <span>0%</span>
                                                                <span>25%</span>
                                                                <span>50%</span>
                                                                <span>75%</span>
                                                                <span>100%</span>
                                                            </div>

                                                            {disabled && (
                                                                <p className="text-xs text-amber-600 mt-3">
                                                                    Accept this task before updating its progress.
                                                                </p>
                                                            )}

                                                            <div className="mt-5">
                                                                <label className="block text-sm font-semibold mb-2">
                                                                    Work completed today
                                                                </label>

                                                                <textarea
                                                                    rows="3"
                                                                    disabled={disabled}
                                                                    value={task.work_description}
                                                                    onChange={e =>
                                                                        updateTask(
                                                                            task.task_assignee_id,
                                                                            "work_description",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    placeholder="Describe what you worked on today..."
                                                                    className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                                                                />
                                                            </div>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>

                                {/* ADDITIONAL WORK */}
                                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-5">
                                    <h2 className="text-lg font-bold">
                                        Additional Work
                                    </h2>

                                    <p className="text-sm text-slate-500 mt-1 mb-4">
                                        Mention any work performed outside your assigned tasks.
                                    </p>

                                    <textarea
                                        rows="4"
                                        value={otherWork}
                                        onChange={e => setOtherWork(e.target.value)}
                                        placeholder="Describe additional work, meetings, support, research, etc."
                                        className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </section>

                                {/* REMARKS */}
                                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
                                    <h2 className="text-lg font-bold">
                                        Remarks / Issues
                                    </h2>

                                    <p className="text-sm text-slate-500 mt-1 mb-4">
                                        Mention blockers, delays, or assistance needed.
                                    </p>

                                    <textarea
                                        rows="3"
                                        value={remarks}
                                        onChange={e => setRemarks(e.target.value)}
                                        placeholder="Any issues or remarks..."
                                        className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </section>

                                {/* SUBMIT */}
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <p className="text-xs text-slate-400">
                                        Your report can be submitted again to update today's entry.
                                    </p>

                                    <button
                                        onClick={submitReport}
                                        disabled={submitting}
                                        className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-8 py-4 shadow-sm"
                                    >
                                        {submitting
                                            ? "Submitting..."
                                            : "Submit Daily Update"}
                                    </button>
                                </div>
                            </>
                        )}

                        {/* ================================== */}
                        {/* HISTORY TAB */}
                        {/* ================================== */}
                        {activeTab === "history" && (
                            <section>
                                <div className="flex items-center justify-between mb-5">
                                    <h2 className="text-xl font-bold">
                                        Previous Reports
                                    </h2>

                                    <button
                                        onClick={() => fetchHistory()}
                                        className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                                    >
                                        Refresh History
                                    </button>
                                </div>

                                {history.length === 0 ? (
                                    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                                        No previous reports found.
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {history.map((report, index) => (
                                            <article
                                                key={report.id || index}
                                                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"
                                            >
                                                <div className="flex items-center justify-between gap-3 mb-4">
                                                    <div>
                                                        <h3 className="font-bold">
                                                            Daily Report
                                                        </h3>
                                                        <p className="text-sm text-slate-500 mt-1">
                                                            {formatDate(report.report_date)}
                                                        </p>
                                                    </div>

                                                    <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full">
                                                        Submitted
                                                    </span>
                                                </div>

                                                {report.task_updates?.length > 0 && (
                                                    <div className="space-y-3 mb-4">
                                                        {report.task_updates.map((update, i) => (
                                                            <div
                                                                key={update.id || update.task_assignee_id || i}
                                                                className="bg-slate-50 rounded-xl p-4"
                                                            >
                                                                <div className="flex justify-between gap-3">
                                                                    <p className="font-semibold text-sm">
                                                                        {update.task_title || update.title || "Task"}
                                                                    </p>

                                                                    <span className="text-sm font-bold text-blue-600">
                                                                        {update.completion_percentage}%
                                                                    </span>
                                                                </div>

                                                                <p className="text-sm text-slate-500 mt-2 whitespace-pre-wrap">
                                                                    {update.work_description || "No description provided."}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {report.other_work && (
                                                    <div className="mb-3">
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                                                            Additional Work
                                                        </p>
                                                        <p className="text-sm mt-1 whitespace-pre-wrap">
                                                            {report.other_work}
                                                        </p>
                                                    </div>
                                                )}

                                                {report.remarks && (
                                                    <div>
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                                                            Remarks
                                                        </p>
                                                        <p className="text-sm mt-1 whitespace-pre-wrap">
                                                            {report.remarks}
                                                        </p>
                                                    </div>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>
                        )}
                    </>
                )}
            </main>

            {/* FOOTER */}
            <footer className="border-t border-slate-200 bg-white mt-12">
                <div className="max-w-6xl mx-auto px-5 py-5 text-center text-xs text-slate-400">
                    Powered by Stackenzo | Employee Daily Reporting
                </div>
            </footer>
        </div>
    );
}