import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getEmployees, createEmployee, deleteEmployee } from "../api/employees";
import type { Employee, EmployeeCreate, Role } from "../types";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EmployeeCreate>({ name: "", email: "", password: "", role: "employee" });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setEmployees(await getEmployees());
    } catch {
      setError("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await createEmployee(form);
      setShowForm(false);
      setForm({ name: "", email: "", password: "", role: "employee" });
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error && "response" in err
        ? (err as any).response?.data?.detail ?? "Failed to create employee"
        : "Failed to create employee";
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await deleteEmployee(id);
      await load();
    } catch {
      setError("Failed to delete employee");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Admin Dashboard</h1>
          <p style={styles.sub}>Welcome, {user?.name}</p>
        </div>
        <button style={styles.addBtn} onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ Add Employee"}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>New Employee</h3>
          {formError && <div style={styles.alertErr}>{formError}</div>}
          <form style={styles.form} onSubmit={handleCreate}>
            <div style={styles.row}>
              <div style={styles.field}>
                <label style={styles.label}>Name</label>
                <input style={styles.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Email</label>
                <input style={styles.input} type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
              </div>
            </div>
            <div style={styles.row}>
              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <input style={styles.input} type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Role</label>
                <select style={styles.input} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button style={styles.submitBtn} type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create Employee"}
            </button>
          </form>
        </div>
      )}

      {/* Stats */}
      <div style={styles.stats}>
        {[
          { label: "Total Employees", value: employees.length },
          { label: "Face Registered", value: employees.filter((e) => e.face_registered).length },
          { label: "Admins", value: employees.filter((e) => e.role === "admin").length },
        ].map((s) => (
          <div key={s.label} style={styles.stat}>
            <div style={styles.statVal}>{s.value}</div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Employee table */}
      {loading ? (
        <div style={styles.loading}>Loading…</div>
      ) : error ? (
        <div style={styles.alertErr}>{error}</div>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                {["Name", "Email", "Role", "Face Registered", "Created", "Actions"].map((h) => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} style={styles.tr}>
                  <td style={styles.td}>{emp.name}</td>
                  <td style={styles.td}>{emp.email}</td>
                  <td style={styles.td}>
                    <span style={{ ...styles.badge, ...(emp.role === "admin" ? styles.badgeAdmin : styles.badgeEmp) }}>
                      {emp.role}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={{ ...styles.badge, ...(emp.face_registered ? styles.badgeOk : styles.badgeWarn) }}>
                      {emp.face_registered ? "✓ Yes" : "✗ No"}
                    </span>
                  </td>
                  <td style={styles.td}>{new Date(emp.created_at).toLocaleDateString()}</td>
                  <td style={styles.td}>
                    <button
                      style={styles.delBtn}
                      onClick={() => handleDelete(emp.id, emp.name)}
                      disabled={emp.id === user?.sub}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto", padding: "32px 20px" },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 },
  title: { fontSize: 26, fontWeight: 700, color: "#f1f5f9" },
  sub: { fontSize: 14, color: "#64748b", marginTop: 4 },
  addBtn: { padding: "10px 20px", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  formCard: { background: "rgba(30,41,59,0.8)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: 24, marginBottom: 24 },
  formTitle: { fontSize: 16, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 },
  form: { display: "flex", flexDirection: "column", gap: 14 },
  row: { display: "flex", gap: 14, flexWrap: "wrap" },
  field: { flex: 1, minWidth: 180, display: "flex", flexDirection: "column", gap: 5 },
  label: { fontSize: 12, color: "#94a3b8", fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.5 },
  input: { padding: "9px 12px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#e2e8f0", fontSize: 14, outline: "none" },
  submitBtn: { padding: "11px 0", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  alertErr: { padding: "10px 14px", borderRadius: 8, fontSize: 13, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5", marginBottom: 12 },
  stats: { display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" },
  stat: { flex: 1, minWidth: 140, background: "rgba(30,41,59,0.7)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "16px 20px" },
  statVal: { fontSize: 28, fontWeight: 700, color: "#7dd3fc" },
  statLabel: { fontSize: 12, color: "#64748b", marginTop: 4 },
  loading: { color: "#64748b", textAlign: "center", padding: 32 },
  tableWrap: { overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255,255,255,0.07)" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { padding: "12px 16px", textAlign: "left", fontSize: 12, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, background: "rgba(15,23,42,0.6)", borderBottom: "1px solid rgba(255,255,255,0.07)" },
  tr: { borderBottom: "1px solid rgba(255,255,255,0.04)" },
  td: { padding: "12px 16px", fontSize: 14, color: "#cbd5e1" },
  badge: { padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600 },
  badgeAdmin: { background: "rgba(99,102,241,0.2)", color: "#a5b4fc" },
  badgeEmp: { background: "rgba(100,116,139,0.2)", color: "#94a3b8" },
  badgeOk: { background: "rgba(34,197,94,0.15)", color: "#86efac" },
  badgeWarn: { background: "rgba(251,191,36,0.15)", color: "#fcd34d" },
  delBtn: { padding: "4px 10px", borderRadius: 5, border: "1px solid rgba(239,68,68,0.35)", background: "transparent", color: "#fca5a5", cursor: "pointer", fontSize: 12 },
};
