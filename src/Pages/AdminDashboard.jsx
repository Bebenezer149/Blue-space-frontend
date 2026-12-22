import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Download, ExternalLink, MessageSquareText, MousePointerClick, Send, Store as StoreIcon, Trophy } from "lucide-react";
import { API_URL } from "../config";

const money = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateTime = (value) => (value ? new Date(value).toLocaleString() : "—");

async function adminRequest(path, { method = "GET", body, token } = {}) {
  const headers = new Headers({ Accept: "application/json" });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) {
    throw new Error(result.message || "The request could not be completed.");
  }
  return result;
}

function MetricCard({ label, value, note }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </article>
  );
}

function SkeletonBlock({ className }) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-slate-200 ${className}`} />;
}

function AdminTableSkeleton({ columns, rows = 5 }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full text-left">
        <thead className="bg-slate-50">
          <tr>{Array.from({ length: columns }, (_, index) => (
            <th key={index} className="p-3"><SkeletonBlock className="h-3 w-20" /></th>
          ))}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>{Array.from({ length: columns }, (_, column) => (
              <td key={column} className="p-3">
                <SkeletonBlock className={`h-4 ${column === 0 ? "w-32" : "w-20"}`} />
                {column === 0 && <SkeletonBlock className="mt-2 h-3 w-24" />}
              </td>
            ))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminDashboardSkeleton({ tab }) {
  let content;

  if (tab === "Overview") {
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SkeletonBlock className="h-4 w-3/4" />
              <SkeletonBlock className="mt-3 h-7 w-1/2" />
              <SkeletonBlock className="mt-2 h-3 w-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SkeletonBlock className="h-5 w-1/2" />
              {Array.from({ length: 4 }, (_, row) => (
                <SkeletonBlock key={row} className="mt-4 h-4 w-full" />
              ))}
            </div>
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <SkeletonBlock className="m-5 h-5 w-1/3" />
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex justify-between gap-4 border-t border-slate-100 px-5 py-3">
              <SkeletonBlock className="h-4 w-2/3" />
              <SkeletonBlock className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  } else if (tab === "Reports") {
    content = (
      <div className="space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SkeletonBlock className="h-5 w-2/3" />
            <SkeletonBlock className="mt-3 h-4 w-1/2" />
            <SkeletonBlock className="mt-5 h-4 w-full" />
            <SkeletonBlock className="mt-2 h-4 w-4/5" />
          </div>
        ))}
      </div>
    );
  } else if (tab === "Admins") {
    content = (
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SkeletonBlock className="h-5 w-1/2" />
          <SkeletonBlock className="h-4 w-full" />
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonBlock key={index} className="h-10 w-full rounded-lg" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <SkeletonBlock className="h-5 w-2/3" />
              <SkeletonBlock className="mt-2 h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  } else {
    const columns = tab === "Users" ? 9 : tab === "Orders" ? 6 : tab === "Activity" ? 4 : 5;
    content = (
      <div className="space-y-3">
        {tab === "Transactions" && (
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-10 w-32 rounded-lg" />
          </div>
        )}
        <AdminTableSkeleton columns={columns} />
      </div>
    );
  }

  return (
    <div className="mb-4" role="status" aria-live="polite">
      <span className="sr-only">Loading {tab.toLowerCase()}…</span>
      {content}
    </div>
  );
}

function AdminDashboard() {
  const [token, setToken] = useState(() => sessionStorage.getItem("admin_token") || "");
  const [admin, setAdmin] = useState(null);
  const [loginChallenge, setLoginChallenge] = useState("");
  const [login, setLogin] = useState({ email: "", password: "", otp: "" });
  const [bootstrapAvailable, setBootstrapAvailable] = useState(false);
  const [bootstrapStatusError, setBootstrapStatusError] = useState("");
  const [bootstrapMode, setBootstrapMode] = useState(false);
  const [bootstrapChallenge, setBootstrapChallenge] = useState("");
  const [tab, setTab] = useState("Overview");
  const [period, setPeriod] = useState("30");
  const [transactionType, setTransactionType] = useState("payments");
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(1);
  const [suspendReasons, setSuspendReasons] = useState({});
  const [invite, setInvite] = useState({ email: "", phone: "", role: "SUPPORT", otp: "" });
  const [inviteChallenge, setInviteChallenge] = useState("");
  const [busy, setBusy] = useState(false);
  const [exportingUsers, setExportingUsers] = useState(false);
  const [smsPhones, setSmsPhones] = useState("");
  const [smsMessage, setSmsMessage] = useState(() => localStorage.getItem("admin_sms_template") || "");
  const [smsSending, setSmsSending] = useState(false);
  const [smsResult, setSmsResult] = useState(null);
  const [storeSearch, setStoreSearch] = useState("");

  const allowedTabs = useMemo(
    () => {
      if (admin?.role === "OWNER") return ["Overview", "Event Tracking", "Stores", "SMS Broadcast", "Users", "Reports", "Orders", "Transactions", "Admins", "Activity"];
      if (admin?.role === "ADMIN") return ["Overview", "Event Tracking", "Stores", "SMS Broadcast", "Users", "Reports", "Orders", "Transactions", "Activity"];
      if (admin?.role === "SUPPORT") return ["Overview", "Reports", "Orders", "Activity"];
      return ["Overview", "Activity"];
    },
    [admin],
  );

  const request = useCallback(
    (path, options = {}) => adminRequest(path, { ...options, token }),
    [token],
  );

  useEffect(() => {
    if (token) return undefined;

    let active = true;
    adminRequest("/admin/bootstrap/status")
      .then((result) => {
        if (active) {
          setBootstrapAvailable(Boolean(result.available));
          setBootstrapStatusError("");
          if (!result.available) setBootstrapMode(false);
        }
      })
      .catch((requestError) => {
        if (active) setBootstrapStatusError(requestError.message);
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    adminRequest("/admin/me", { token })
      .then((result) => {
        if (active) setAdmin(result.admin);
      })
      .catch(() => {
        sessionStorage.removeItem("admin_token");
        if (active) {
          setToken("");
          setAdmin(null);
          setError("Your administrator session could not be verified. Please sign in again.");
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token || !admin) return;
    let active = true;
    const load = async () => {
      if (tab === "SMS Broadcast") {
        request("/admin/messages").then((result) => { if (active) { setData(result); setSmsMessage(result.template || ""); } }).catch((requestError) => { if (active) setError(requestError.message); });
        return;
      }
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError("");
      try {
        let path = "/admin/overview";
        if (tab === "Overview") path += `?days=${period}`;
        if (tab === "Stores") path = `/admin/stores?days=${period}`;
        if (tab === "Event Tracking") path = `/admin/event-tracking?days=${period}`;
        if (tab === "Users") path = `/admin/users?search=${encodeURIComponent(search)}&page=${page}`;
        if (tab === "Reports") path = `/admin/reports?page=${page}`;
        if (tab === "Orders") path = `/admin/orders?search=${encodeURIComponent(search)}&page=${page}`;
        if (tab === "Transactions") path = `/admin/transactions?type=${transactionType}&page=${page}`;
        if (tab === "Admins") path = "/admin/admins";
        if (tab === "Activity") path = `/admin/activity?page=${page}`;
        const result = await request(path);
        if (active) setData(result);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [admin, page, period, reload, request, search, tab, token, transactionType]);

  async function sendSmsBroadcast(event) {
    event.preventDefault();
    if (smsSending) return;
    const phoneNumbers = smsPhones.split(/[\n,;]+/).map((phone) => phone.trim()).filter(Boolean);
    if (!phoneNumbers.length) {
      setError("Add at least one phone number.");
      return;
    }
    if (phoneNumbers.length > 500) {
      setError("A broadcast can include up to 500 phone numbers.");
      return;
    }
    setSmsSending(true);
    setError("");
    setSmsResult(null);
    try {
      const result = await request("/admin/sms/broadcast", {
        method: "POST",
        body: { phone_numbers: phoneNumbers, message: smsMessage.trim() },
      });
      setSmsResult(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSmsSending(false);
    }
  }

  async function submitLogin(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!loginChallenge) {
        const result = await adminRequest("/admin/login", {
          method: "POST",
          body: { email: login.email, password: login.password },
        });
        setLoginChallenge(result.challenge_id);
      } else {
        const result = await adminRequest("/admin/login/verify", {
          method: "POST",
          body: { challenge_id: loginChallenge, otp: login.otp },
        });
        sessionStorage.setItem("admin_token", result.token);
        setAdmin(result.admin);
        setToken(result.token);
        setLoginChallenge("");
        setLogin({ email: "", password: "", otp: "" });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitBootstrap(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!bootstrapChallenge) {
        const result = await adminRequest("/admin/bootstrap", {
          method: "POST",
          body: { email: login.email, password: login.password },
        });
        setBootstrapChallenge(result.challenge_id);
      } else {
        const result = await adminRequest("/admin/bootstrap/verify", {
          method: "POST",
          body: { challenge_id: bootstrapChallenge, otp: login.otp },
        });
        sessionStorage.setItem("admin_token", result.token);
        setAdmin(result.admin);
        setToken(result.token);
        setBootstrapAvailable(false);
        setBootstrapMode(false);
        setBootstrapChallenge("");
        setLogin({ email: "", password: "", otp: "" });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await request("/admin/logout", { method: "POST" });
    } catch {
      setError("Could not reach the server; this browser session was cleared.");
    }
    sessionStorage.removeItem("admin_token");
    setToken("");
    setAdmin(null);
    setData(null);
  }

  async function changeUser(user, suspended) {
    const reason = suspendReasons[user.id] || "";
    if (suspended && !reason.trim()) {
      setError("Enter a reason before suspending an account.");
      return;
    }
    try {
      await request(`/admin/users/${user.id}/suspension`, {
        method: "PATCH",
        body: { suspended, reason },
      });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function changeVerification(user, verified) {
    try {
      await request(`/admin/users/${user.id}/verification`, {
        method: "PATCH",
        body: { verified },
      });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function downloadUsers() {
    if (exportingUsers) return;
    setExportingUsers(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const response = await fetch(`${API_URL}/admin/users/export?${params.toString()}`, {
        headers: { Accept: "text/csv", Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        let result;
        try {
          result = await response.json();
        } catch {
          result = null;
        }
        throw new Error(result?.message || "The user sheet could not be downloaded.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const disposition = response.headers.get("content-disposition") || "";
      const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || "bluespace-users.csv";
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setExportingUsers(false);
    }
  }

  async function updateReport(report, status) {
    try {
      await request(`/admin/reports/${report.id}`, { method: "PATCH", body: { status } });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function startInvitation(event) {
    event.preventDefault();
    setError("");
    try {
      const result = await request("/admin/invitations", {
        method: "POST",
        body: { email: invite.email, phone: invite.phone, role: invite.role },
      });
      setInviteChallenge(result.challenge_id);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function verifyInvitation(event) {
    event.preventDefault();
    setError("");
    try {
      await request("/admin/invitations/verify", {
        method: "POST",
        body: { challenge_id: inviteChallenge, otp: invite.otp },
      });
      setInviteChallenge("");
      setInvite({ email: "", phone: "", role: "SUPPORT", otp: "" });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function toggleAdmin(adminAccount) {
    try {
      await request(`/admin/admins/${adminAccount.id}/status`, {
        method: "PATCH",
        body: { active: !adminAccount.is_active },
      });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function changeAdminRole(adminAccount, role) {
    try {
      await request(`/admin/admins/${adminAccount.id}/role`, { method: "PATCH", body: { role } });
      setReload((value) => value + 1);
    } catch (requestError) { setError(requestError.message); }
  }

  if (!admin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
        <form onSubmit={bootstrapMode ? submitBootstrap : submitLogin} className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Blue Space</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{bootstrapMode ? "First-time owner setup" : "Administrator sign in"}</h1>
          <p className="mt-2 text-sm text-slate-600">{bootstrapMode ? "Use the configured owner account. This setup can only be completed once." : "Your password and a one-time phone verification code are required."}</p>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {bootstrapStatusError && <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Could not check first-owner setup availability: {bootstrapStatusError}</p>}
          {bootstrapMode ? (
            <>
              {!bootstrapChallenge ? (
                <div className="mt-6 space-y-4">
                  <label className="block text-sm font-medium text-slate-700">
                    Owner account email
                    <input autoComplete="username" type="email" required value={login.email} onChange={(event) => setLogin({ ...login, email: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Owner account password
                    <input autoComplete="current-password" type="password" required value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
                  </label>
                </div>
              ) : (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-slate-700">
                    Six-digit code sent to the owner phone
                    <input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={login.otp} onChange={(event) => setLogin({ ...login, otp: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 tracking-[0.3em]" />
                  </label>
                  <button type="button" onClick={() => { setBootstrapChallenge(""); setLogin({ ...login, otp: "" }); setError(""); }} className="mt-2 text-sm font-medium text-blue-700 hover:underline">Start over to request a new code</button>
                </div>
              )}
              <button disabled={busy || !bootstrapAvailable} className="mt-6 w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
                {busy ? "Please wait…" : bootstrapChallenge ? "Verify and create owner account" : "Send verification code"}
              </button>
              <button type="button" onClick={() => { setBootstrapMode(false); setBootstrapChallenge(""); setLogin({ email: "", password: "", otp: "" }); setError(""); }} className="mt-3 w-full rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50">Back to sign in</button>
            </>
          ) : (
            <>
              {!loginChallenge ? (
                <div className="mt-6 space-y-4">
                  <label className="block text-sm font-medium text-slate-700">
                    Email
                    <input autoComplete="username" type="email" required value={login.email} onChange={(event) => setLogin({ ...login, email: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Password
                    <input autoComplete="current-password" type="password" required value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
                  </label>
                </div>
              ) : (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-slate-700">
                    Six-digit verification code
                    <input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={login.otp} onChange={(event) => setLogin({ ...login, otp: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 tracking-[0.3em]" />
                  </label>
                  <button type="button" onClick={() => { setLoginChallenge(""); setLogin({ ...login, otp: "" }); setError(""); }} className="mt-2 text-sm font-medium text-blue-700 hover:underline">Request a new code</button>
                </div>
              )}
              <button disabled={busy} className="mt-6 w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
                {busy ? "Please wait…" : loginChallenge ? "Verify and sign in" : "Continue"}
              </button>
              {bootstrapAvailable && (
                <button type="button" onClick={() => { setBootstrapMode(true); setLogin({ email: "", password: "", otp: "" }); setError(""); }} className="mt-3 w-full rounded-lg border border-blue-200 px-4 py-3 font-semibold text-blue-700 hover:bg-blue-50">First-time owner setup</button>
              )}
            </>
          )}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Blue Space</p>
            <h1 className="text-xl font-bold">Platform administration</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">{admin.user.first_name} · {admin.role}</span>
            <button onClick={signOut} className="rounded-lg border border-slate-300 px-3 py-2 font-medium hover:bg-slate-50">Sign out</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6" aria-label="Admin sections">
          {allowedTabs.map((name) => (
            <button key={name} onClick={() => { setTab(name); setData(null); setPage(1); setError(""); setLoading(false); setSmsResult(null); }} className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium ${tab === name ? "border-blue-700 text-blue-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
              {name}
            </button>
          ))}
        </nav>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{tab}</h2>
            <p className="mt-1 text-sm text-slate-500">Authorized platform operations and monitoring.</p>
          </div>
          {["Overview", "Stores", "Event Tracking"].includes(tab) && (
            <label className="text-sm font-medium text-slate-600">
              Period
              <select value={period} onChange={(event) => setPeriod(event.target.value)} className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </label>
          )}
          {["Users", "Orders"].includes(tab) && (
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <input aria-label={`Search ${tab.toLowerCase()}`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={`Search ${tab.toLowerCase()}…`} className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2" />
              {tab === "Users" && (
                <button
                  type="button"
                  onClick={downloadUsers}
                  disabled={exportingUsers}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download size={16} />
                  {exportingUsers ? "Preparing…" : "Download sheet"}
                </button>
              )}
            </div>
          )}
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading && <AdminDashboardSkeleton tab={tab} />}
        {!loading && tab === "Event Tracking" && data && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.events.map((item) => <article key={item.event} className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-sm font-medium capitalize text-slate-500">{item.event.replaceAll("_", " ")}</p><p className="mt-2 text-2xl font-bold">{item.count.toLocaleString()}</p><p className="mt-1 text-xs text-slate-400">Last {data.period_days} days</p></article>)}
          </div>
        )}

        {!loading && tab === "Overview" && data && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Unique platform visitors (all time)" value={data.visitors.all_time_unique.toLocaleString()} note={`${data.visitors.unique.toLocaleString()} visitors · ${data.visitors.events.toLocaleString()} page visits in selected period`} />
              <MetricCard label="Commission revenue (all time)" value={money(data.fees.all_time_commission_revenue)} note={`${money(data.fees.commission_revenue)} in selected period; includes accrued Payment on Delivery commissions`} />
              <MetricCard label="All-time orders" value={data.orders.all_time_total.toLocaleString()} note={`${data.orders.total} in period · ${data.orders.paid} MoMo paid · ${data.orders.cod_completed} Payment on Delivery completed`} />
              <MetricCard label="Platform accounts" value={data.accounts.total.toLocaleString()} note={`${data.accounts.sellers} sellers · ${data.accounts.buyers} buyers`} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">Commission breakdown</h3>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4"><dt>Online buyer fees collected</dt><dd className="font-semibold">{money(data.fees.online_buyer_fees_collected)}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Payment on Delivery commissions accrued</dt><dd className="font-semibold">{money(data.fees.payment_on_delivery_commissions_accrued)}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Payout fees collected</dt><dd className="font-semibold">{money(data.fees.payout_fees_collected)}</dd></div>
                  <div className="flex justify-between gap-4 border-t border-slate-100 pt-3"><dt>Debt payments received (not double-counted)</dt><dd className="font-semibold">{money(data.fees.cod_debt_payments_collected)}</dd></div>
                </dl>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">Daily unique visitors</h3>
                <div className="mt-4 max-h-52 space-y-2 overflow-auto">
                  {data.visitors.daily.length ? data.visitors.daily.map((day) => (
                    <div key={day.date} className="flex items-center gap-3 text-sm">
                      <span className="w-24 text-slate-500">{day.date}</span>
                      <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.min(100, day.visitors / Math.max(1, ...data.visitors.daily.map((item) => item.visitors)) * 100)}%` }} /></div>
                      <span className="w-10 text-right font-medium">{day.visitors}</span>
                    </div>
                  )) : <p className="text-sm text-slate-500">No storefront activity recorded for this period.</p>}
                </div>
              </article>
              <MetricCard label="Open support and abuse reports" value={data.reports.open.toLocaleString()} note={`${data.reports.in_review} in review · ${data.reports.resolved} resolved`} />
              <MetricCard label="Suspended accounts" value={data.accounts.suspended.toLocaleString()} note={`${data.accounts.verified_sellers} verified sellers`} />
            </div>
            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <h3 className="p-5 font-semibold">Recent admin activity</h3>
              <div className="divide-y divide-slate-100">
                {data.recent_activity.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm"><span><strong>{item.action.replaceAll("_", " ")}</strong> · {item.admin?.name || "System"}</span><time className="text-slate-500">{dateTime(item.created_at)}</time></div>)}
                {!data.recent_activity.length && <p className="px-5 pb-5 text-sm text-slate-500">No admin activity yet.</p>}
              </div>
            </article>
          </div>
        )}

        {!loading && tab === "SMS Broadcast" && (
          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <form onSubmit={sendSmsBroadcast} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><MessageSquareText size={21} /></span>
                <div><h3 className="text-lg font-semibold">Send an SMS broadcast</h3><p className="mt-1 text-sm text-slate-500">Send one message to a list of Ghanaian phone numbers.</p></div>
              </div>
              <label className="mt-6 block text-sm font-semibold text-slate-700">Phone numbers <span className="font-normal text-slate-400">({Math.min(500, smsPhones.split(/[\n,;]+/).map((phone) => phone.trim()).filter(Boolean).length)} / 500)</span>
                <textarea value={smsPhones} onChange={(event) => setSmsPhones(event.target.value)} rows={7} placeholder={"0241234567\n233501234567\nSeparate numbers with a new line or comma"} className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-sm outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100" />
                <span className="mt-1 block text-xs font-normal text-slate-500">Numbers may use 0XXXXXXXXX or 233XXXXXXXXX format. Duplicates are removed before sending.</span>
              </label>
              <label className="mt-5 block text-sm font-semibold text-slate-700">Message
                <textarea required maxLength={1000} value={smsMessage} onChange={(event) => setSmsMessage(event.target.value)} rows={5} placeholder="Write your message to recipients…" className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100" />
                <span className="mt-1 block text-right text-xs font-normal text-slate-400">{smsMessage.length} / 1000 characters</span>
              </label>
              <button type="button" onClick={async () => { try { await request("/admin/messages/template", { method: "PUT", body: { message: smsMessage } }); setError(""); } catch (requestError) { setError(requestError.message); } }} className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">Save message template</button>
              <button type="submit" disabled={smsSending || !smsPhones.trim() || !smsMessage.trim()} className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
                <Send size={16} />{smsSending ? "Sending broadcast…" : "Broadcast SMS"}
              </button>
            </form>
            <aside className="space-y-4">
              <article className="rounded-2xl bg-gradient-to-br from-blue-700 to-indigo-700 p-6 text-white shadow-sm">
                <p className="text-sm font-medium text-blue-100">Broadcast audience</p>
                <p className="mt-3 text-4xl font-bold tracking-tight">{smsPhones.split(/[\n,;]+/).map((phone) => phone.trim()).filter(Boolean).length}</p>
                <p className="mt-2 text-sm text-blue-100">numbers entered · up to 500 recipients per broadcast</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Delivery summary</h3>
                {smsResult ? <><dl className="mt-4 grid grid-cols-3 gap-3 text-center"><div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Recipients</dt><dd className="mt-1 text-xl font-bold">{smsResult.recipient_count}</dd></div><div className="rounded-xl bg-emerald-50 p-3"><dt className="text-xs text-emerald-700">Sent</dt><dd className="mt-1 text-xl font-bold text-emerald-800">{smsResult.sent_count}</dd></div><div className="rounded-xl bg-red-50 p-3"><dt className="text-xs text-red-700">Failed</dt><dd className="mt-1 text-xl font-bold text-red-800">{smsResult.failed_count}</dd></div></dl><div className="mt-4"><p className="text-xs font-semibold text-slate-600">Moolre response · HTTP {smsResult.provider_http_status ?? "unavailable"}</p><pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-slate-950 p-3 text-xs leading-5 text-emerald-100">{JSON.stringify(smsResult.provider_response, null, 2) || "No provider response body."}</pre></div></> : <p className="mt-2 text-sm leading-6 text-slate-500">After sending, the provider response totals will appear here.</p>}
              </article>
            </aside>
            <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold">Message history</h3>
              <div className="mt-3 divide-y divide-slate-100">{(data?.history || []).map((item) => <article key={item.id} className="py-3"><div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500"><span>{item.recipient_count} recipients · {item.sent_count} sent · {item.failed_count} failed</span><time>{dateTime(item.created_at)}</time></div><p className="mt-1 whitespace-pre-wrap text-sm">{item.message}</p></article>)}{!data?.history?.length && <p className="py-3 text-sm text-slate-500">No messages sent yet.</p>}</div>
            </section>
          </div>
        )}

        {!loading && tab === "Stores" && data && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Public store links" value={data.totals.stores.toLocaleString()} note="Stores with a public link" />
              <MetricCard label="Store link opens" value={data.totals.link_clicks.toLocaleString()} note={`Last ${data.period_days} days · tracked storefront visits`} />
              <MetricCard label="Completed sales" value={data.totals.sales_count.toLocaleString()} note={`Last ${data.period_days} days`} />
              <MetricCard label="Sales value" value={money(data.totals.sales_revenue)} note="Subtotal on completed paid orders" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="flex items-center gap-2"><Trophy size={19} className="text-amber-500" /><h3 className="text-lg font-semibold">Store sales leaderboard</h3></div><p className="mt-1 text-sm text-slate-500">Ranked by completed order count. Sales value breaks ties.</p></div><input value={storeSearch} onChange={(event) => setStoreSearch(event.target.value)} placeholder="Search stores" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm sm:w-60" /></div>
              <div className="mt-5 divide-y divide-slate-100">
                {data.stores.filter((store) => `${store.name} ${store.slug}`.toLowerCase().includes(storeSearch.toLowerCase())).slice(0, 10).map((store, index) => <div key={store.id} className="flex flex-wrap items-center gap-3 py-3.5"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-bold ${index === 0 ? "bg-amber-100 text-amber-800" : index === 1 ? "bg-slate-100 text-slate-700" : index === 2 ? "bg-orange-100 text-orange-800" : "bg-blue-50 text-blue-700"}`}>{index + 1}</span><div className="min-w-0 flex-1"><p className="truncate font-semibold">{store.name}</p><p className="truncate text-xs text-slate-500">/store/{store.slug} · {store.sales_count} sales · {store.link_clicks} link opens</p></div><div className="text-right"><p className="font-semibold">{money(store.sales_revenue)}</p><a href={store.store_url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-blue-700 hover:underline">Open store</a></div></div>)}
                {!data.stores.length && <p className="py-5 text-sm text-slate-500">No stores found.</p>}
              </div>
            </div>
            <div><div className="mb-3 flex items-end justify-between gap-3"><div><h3 className="text-lg font-semibold">Store links and previews</h3><p className="mt-1 text-sm text-slate-500">Browse public storefronts and open each store.</p></div><span className="text-sm text-slate-500">{data.stores.filter((store) => `${store.name} ${store.slug}`.toLowerCase().includes(storeSearch.toLowerCase())).length} stores</span></div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.stores.filter((store) => `${store.name} ${store.slug}`.toLowerCase().includes(storeSearch.toLowerCase())).map((store, index) => <article key={store.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <a href={store.store_url} target="_blank" rel="noopener noreferrer" className="relative block h-36 overflow-hidden bg-gradient-to-br from-blue-700 to-sky-500">
                    {(store.banner || store.profile_picture) ? <img src={store.banner || store.profile_picture} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="flex h-full items-center justify-center text-white/80"><StoreIcon size={36} /></span>}
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-700">#{index + 1} by sales</span>
                    {store.suspended && <span className="absolute right-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">Suspended</span>}
                  </a>
                  <div className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h4 className="truncate font-semibold">{store.name}</h4><p className="mt-0.5 truncate text-xs text-slate-500">/store/{store.slug}</p></div><a href={store.store_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${store.name}`} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"><ExternalLink size={17} /></a></div>
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center"><div><p className="text-sm font-bold">{money(store.sales_revenue)}</p><p className="text-[11px] text-slate-500">sales value</p></div><div><p className="text-sm font-bold">{store.sales_count}</p><p className="text-[11px] text-slate-500">sales</p></div><div><p className="inline-flex items-center gap-1 text-sm font-bold"><MousePointerClick size={13} />{store.link_clicks}</p><p className="text-[11px] text-slate-500">link opens</p></div></div>
                    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(store.store_url); } catch { window.prompt("Copy store link", store.store_url); } }} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"><Copy size={13} />Copy store link</button>
                  </div>
                </article>)}
              </div>
            </div>
          </div>
        )}

        {!loading && tab === "Users" && data && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Name</th><th className="p-3">Business name</th><th className="p-3">Email</th><th className="p-3">Phone</th><th className="p-3">Store</th><th className="p-3">Role / Status</th><th className="p-3">Orders</th><th className="p-3">Seller verification</th><th className="p-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((user) => <tr key={user.id}>
                  <td className="p-3 font-semibold">{user.first_name} {user.last_name}</td>
                  <td className="p-3">{user.business_name || "—"}</td>
                  <td className="p-3">{user.email || "—"}</td>
                  <td className="p-3">{user.phone_number || "—"}</td>
                  <td className="p-3">{user.role === "SELLER" && user.link ? <a href={`${window.location.origin}/store/${encodeURIComponent(user.link)}`} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-700 hover:underline">Open store</a> : "—"}</td>
                  <td className="p-3">{user.role}<p className={user.suspended_at ? "text-red-700" : "text-emerald-700"}>{user.suspended_at ? "Suspended" : "Active"}</p></td>
                  <td className="p-3">{user.orders_count}</td>
                  <td className="p-3">{user.role === "SELLER" ? (user.id_verified ? "Verified" : "Not verified") : "—"}</td>
                  <td className="min-w-52 space-y-2 p-3">
                    {["OWNER", "ADMIN"].includes(admin.role) && user.role === "SELLER" && <button onClick={() => changeVerification(user, !user.id_verified)} className="mr-2 rounded border border-slate-300 px-2 py-1 text-xs font-medium">{user.id_verified ? "Revoke verification" : "Mark verified"}</button>}
                    {["OWNER", "ADMIN"].includes(admin.role) && !user.admin_account && <><input aria-label={`Suspension reason for ${user.email}`} value={suspendReasons[user.id] || ""} onChange={(event) => setSuspendReasons({ ...suspendReasons, [user.id]: event.target.value })} placeholder="Reason if suspending" className="w-full rounded border border-slate-300 px-2 py-1 text-xs" /><button onClick={() => changeUser(user, !user.suspended_at)} className={`rounded px-2 py-1 text-xs font-semibold ${user.suspended_at ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{user.suspended_at ? "Reinstate" : "Suspend"}</button></>}
                  </td>
                </tr>)}
                {!data.data.length && <tr><td className="p-5 text-slate-500" colSpan="9">No accounts found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {!loading && tab === "Reports" && data && (
          <div className="space-y-3">
            {data.data.map((report) => <article key={report.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{report.reference} · {report.type} / {report.reason}</p><p className="mt-1 text-xs text-slate-500">{report.vendor?.business_name || "Unknown store"} · {report.vendor?.email || report.contact || "No contact"} · {dateTime(report.created_at)}</p></div><select aria-label={`Status for report ${report.reference}`} value={report.status} onChange={(event) => updateReport(report, event.target.value)} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"><option value="open">Open</option><option value="in_review">In review</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{report.message}</p>
            </article>)}
            {!data.data.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No reports found.</p>}
          </div>
        )}

        {!loading && tab === "Orders" && data && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Order</th><th className="p-3">Buyer</th><th className="p-3">Seller</th><th className="p-3">Amount</th><th className="p-3">Payment / Status</th><th className="p-3">Created</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((order) => <tr key={order.id}><td className="p-3">#{order.id}<p className="text-xs text-slate-500">{order.customer_name}</p></td><td className="p-3">{order.buyer?.email || order.phone_number}</td><td className="p-3">{order.vendor?.business_name || order.vendor?.email || "—"}</td><td className="p-3">{money(order.total_amount)}</td><td className="p-3">{order.payment_method}<p className="text-xs text-slate-500">{order.status}</p></td><td className="p-3">{dateTime(order.created_at)}</td></tr>)}
                {!data.data.length && <tr><td className="p-5 text-slate-500" colSpan="6">No orders found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {!loading && tab === "Transactions" && (
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-600">Transaction type{" "}
              <select value={transactionType} onChange={(event) => { setTransactionType(event.target.value); setPage(1); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="payments">Payments</option><option value="payouts">Payouts</option></select>
            </label>
            {data?.data?.length ? <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Reference</th><th className="p-3">Account</th><th className="p-3">Amount</th><th className="p-3">Details</th><th className="p-3">Status / Date</th></tr></thead><tbody className="divide-y divide-slate-100">{data.data.map((item) => <tr key={item.id}><td className="p-3">{item.reference || `#${item.id}`}</td><td className="p-3">{item.seller || "—"}<p className="text-xs text-slate-500">{item.email}</p></td><td className="p-3">{money(item.amount)}</td><td className="p-3">{transactionType === "payments" ? `${item.purpose} · ${item.method}` : `Fee ${money(item.service_fee)} · account ••••${item.account_suffix}`}</td><td className="p-3">{item.status}<p className="text-xs text-slate-500">{dateTime(item.created_at)}</p></td></tr>)}</tbody></table></div> : <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No transactions found.</p>}
          </div>
        )}

        {!loading && tab === "Admins" && data && (
          <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <form onSubmit={inviteChallenge ? verifyInvitation : startInvitation} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold">Onboard administrator</h3>
              <p className="mt-1 text-sm text-slate-500">The person must already have a Blue Space account and verify the phone number on that account.</p>
              {!inviteChallenge ? <div className="mt-4 space-y-3">
                <input required type="email" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} placeholder="Existing account email" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <input required value={invite.phone} onChange={(event) => setInvite({ ...invite, phone: event.target.value })} placeholder="Registered phone number" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <select value={invite.role} onChange={(event) => setInvite({ ...invite, role: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2"><option value="ADMIN">Administrator</option><option value="SUPPORT">Support</option><option value="ANALYST">Analyst</option></select>
                <button className="rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white">Send verification code</button>
              </div> : <div className="mt-4 space-y-3">
                <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={invite.otp} onChange={(event) => setInvite({ ...invite, otp: event.target.value })} placeholder="Six-digit code sent to new admin" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <button className="rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white">Verify and onboard</button>
                <button type="button" onClick={() => { setInviteChallenge(""); setInvite({ ...invite, otp: "" }); setError(""); }} className="block text-sm font-medium text-blue-700 hover:underline">Start onboarding again</button>
              </div>}
            </form>
            <div className="space-y-3">
              {data.data.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div><p className="font-semibold">{item.user.name} <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">{item.role}</span></p><p className="text-sm text-slate-500">{item.user.email} · {item.is_active ? "Active" : "Disabled"}</p></div>
                {item.role !== "OWNER" && <div className="flex items-center gap-2"><select aria-label={`Role for ${item.user.name}`} value={item.role} onChange={(event) => changeAdminRole(item, event.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm"><option value="ADMIN">Admin</option><option value="SUPPORT">Support</option><option value="ANALYST">Analyst</option></select><button onClick={() => toggleAdmin(item)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">{item.is_active ? "Disable" : "Enable"}</button></div>}
              </article>)}
            </div>
          </div>
        )}

        {!loading && tab === "Activity" && data && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Activity</th><th className="p-3">Administrator</th><th className="p-3">Subject</th><th className="p-3">Time</th></tr></thead><tbody className="divide-y divide-slate-100">{data.data.map((item) => <tr key={item.id}><td className="p-3 font-medium">{item.action.replaceAll("_", " ")}</td><td className="p-3">{item.admin?.name || "—"}<p className="text-xs text-slate-500">{item.admin?.role}</p></td><td className="p-3">{item.subject_type || "—"} {item.subject_id ? `#${item.subject_id}` : ""}</td><td className="p-3">{dateTime(item.created_at)}</td></tr>)}{!data.data.length && <tr><td className="p-5 text-slate-500" colSpan="4">No admin activity recorded.</td></tr>}</tbody></table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
