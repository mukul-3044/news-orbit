"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase-browser";
import JournalistPermission from "./JournalistPermission";

type Role = "admin" | "editor" | "journalist";

type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  active: boolean;
};

const roles: Role[] = ["admin", "editor", "journalist"];

export default function UserRoleManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Role>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("journalist");
  const [inviting, setInviting] = useState(false);

  async function apiRequest(
    method: string,
    body?: Record<string, unknown>
  ) {
    const supabase = getSupabase();
    if (!supabase) throw new Error("Database unavailable.");

    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    const token = data.session?.access_token;
    if (!token) throw new Error("Please login again.");

    const response = await fetch("/api/admin/users", {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Request failed.");
    }

    return result;
  }

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Database unavailable.");

      const { data: auth } = await supabase.auth.getUser();
      setCurrentUserId(auth.user?.id || null);

      const result = await apiRequest("GET");
      const rows = result.users as UserProfile[];

      setUsers(rows);

      const next: Record<string, Role> = {};
      rows.forEach(user => {
        next[user.id] = user.role;
      });
      setDrafts(next);

    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function updateRole(user: UserProfile) {
    const nextRole = drafts[user.id];

    if (!nextRole || nextRole === user.role) return;

    if (user.id === currentUserId) {
      setError("You cannot change your own role.");
      return;
    }

    const supabase = getSupabase();
    if (!supabase) return;

    setSavingId(user.id);
    setError("");
    setMessage("");

    try {
      const { error } = await supabase.rpc("admin_change_user_role", {
        p_user_id: user.id,
        p_role: nextRole
      });

      if (error) throw error;

      setUsers(previous =>
        previous.map(item =>
          item.id === user.id ? { ...item, role: nextRole } : item
        )
      );

      setMessage("Role updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role update failed.");
      setDrafts(previous => ({ ...previous, [user.id]: user.role }));
    } finally {
      setSavingId("");
    }
  }

  async function inviteUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviting(true);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest("POST", {
        email,
        full_name: name,
        role: newRole
      });

      setMessage(result.message || "Invitation sent.");
      setName("");
      setEmail("");
      setNewRole("journalist");
      await loadUsers();

    } catch (err) {
      setError(err instanceof Error ? err.message : "Invitation failed.");
    } finally {
      setInviting(false);
    }
  }

  async function toggleAccount(user: UserProfile) {
    if (user.id === currentUserId) {
      setError("You cannot deactivate your own account.");
      return;
    }

    const action = user.active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${user.email}?`)) {
      return;
    }

    setSavingId(user.id);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest("PATCH", {
        user_id: user.id,
        active: !user.active
      });

      setUsers(previous =>
        previous.map(item =>
          item.id === user.id
            ? { ...item, active: !user.active }
            : item
        )
      );

      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account update failed.");
    } finally {
      setSavingId("");
    }
  }

  const filtered = users.filter(user =>
    `${user.full_name} ${user.email} ${user.id} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="cmsPanel" style={{ marginBottom: 24 }}>
      <div className="cmsAnalyticsHeading">
        <div>
          <span>NEWSBLOOM BD · ADMIN SECURITY</span>
          <h2>User & Role Management</h2>
          <small>ব্যবহারকারী ও অ্যাকাউন্ট পরিচালনা</small>
        </div>
        <span className="cmsLiveBadge">ADMIN ONLY</span>
      </div>

      <form onSubmit={inviteUser} style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
        gap: 12,
        margin: "20px 0",
        padding: 16,
        border: "1px solid #dce5df",
        borderRadius: 10
      }}>
        <h3 style={{ gridColumn: "1 / -1", margin: 0 }}>
          Invite New User
        </h3>

        <input
          required
          maxLength={120}
          placeholder="Full name"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        <input
          required
          type="email"
          placeholder="Email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <select
          value={newRole}
          onChange={e => setNewRole(e.target.value as Role)}
        >
          {roles.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>

        <button
          type="submit"
          className="secondaryBtn"
          disabled={inviting}
        >
          {inviting ? "Sending..." : "Send Invitation"}
        </button>
      </form>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        margin: "16px 0"
      }}>
        <input
          type="search"
          placeholder="Search name, email or role..."
          aria-label="Search users"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: "1 1 240px", minWidth: 0, padding: 12 }}
        />

        <button
          type="button"
          className="secondaryBtn"
          onClick={loadUsers}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Users"}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : filtered.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 13
          }}>
            <thead>
              <tr>
                {["User", "Email", "Role", "Publishing Permission", "Change Role", "Account", "Action"].map(label => (
                  <th key={label} style={{
                    padding: 10,
                    textAlign: "left",
                    borderBottom: "2px solid #dce5df"
                  }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(user => {
                const isSelf = user.id === currentUserId;
                const changed = drafts[user.id] !== user.role;

                return (
                  <tr key={user.id}>
                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      {user.full_name || "Unnamed User"}
                      {isSelf && <small> (You)</small>}
                    </td>

                    <td style={{
                      padding: 10,
                      borderBottom: "1px solid #eee",
                      overflowWrap: "anywhere"
                    }}>
                      {user.email}
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      {user.role}
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      {user.role === "journalist" ? (
                        <JournalistPermission
                          userId={user.id}
                          active={user.active}
                        />
                      ) : "—"}
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      <select
                        value={drafts[user.id] || user.role}
                        disabled={isSelf || savingId === user.id}
                        onChange={e => setDrafts(previous => ({
                          ...previous,
                          [user.id]: e.target.value as Role
                        }))}
                      >
                        {roles.map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    </td>

                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      {user.active ? "Active" : "Deactivated"}
                    </td>

                    <td style={{
                      padding: 10,
                      borderBottom: "1px solid #eee",
                      whiteSpace: "nowrap"
                    }}>
                      <button
                        type="button"
                        className="secondaryBtn"
                        disabled={isSelf || !changed || savingId === user.id}
                        onClick={() => updateRole(user)}
                      >
                        Update
                      </button>

                      {" "}

                      <button
                        type="button"
                        className="secondaryBtn"
                        disabled={isSelf || savingId === user.id}
                        onClick={() => toggleAccount(user)}
                      >
                        {user.active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ fontSize: 12, marginTop: 12 }}>
        {filtered.length} users · Latest account data · Admin protected
      </p>
    </section>
  );
}
