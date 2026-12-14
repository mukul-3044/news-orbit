"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Role = "admin" | "editor" | "journalist";

type UserProfile = {
  id: string;
  full_name: string | null;
  role: Role;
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

  async function loadUsers() {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Database connection unavailable.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: auth } = await supabase.auth.getUser();
      setCurrentUserId(auth.user?.id ?? null);

      const { data, error } = await supabase
        .from("profiles")
        .select("id,full_name,role")
        .order("full_name", { ascending: true });

      if (error) throw error;

      const rows = (data || []) as UserProfile[];
      setUsers(rows);

      const nextDrafts: Record<string, Role> = {};
      rows.forEach(user => {
        nextDrafts[user.id] = user.role;
      });
      setDrafts(nextDrafts);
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
        p_role: nextRole,
      });

      if (error) throw error;

      setUsers(previous =>
        previous.map(item =>
          item.id === user.id ? { ...item, role: nextRole } : item
        )
      );

      setMessage(`Role updated successfully for ${user.full_name || user.id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role update failed.");
      setDrafts(previous => ({ ...previous, [user.id]: user.role }));
    } finally {
      setSavingId("");
    }
  }

  const filtered = users.filter(user =>
    `${user.full_name || ""} ${user.id} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="cmsPanel" style={{ marginBottom: 24 }}>
      <div className="cmsAnalyticsHeading">
        <div>
          <span>NEWSBLOOM BD · ADMIN SECURITY</span>
          <h2>User & Role Management</h2>
          <small>ব্যবহারকারী ও অ্যাকাউন্টের ভূমিকা পরিচালনা</small>
        </div>
        <span className="cmsLiveBadge">ADMIN ONLY</span>
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        margin: "16px 0"
      }}>
        <input
          type="search"
          placeholder="Search name, user ID or role..."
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
                {["User", "User ID", "Current Role", "Change Role", "Action"].map(label => (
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
                      maxWidth: 180,
                      overflowWrap: "anywhere"
                    }}>
                      {user.id}
                    </td>
                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      {user.role}
                    </td>
                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      <select
                        aria-label={`Change role for ${user.full_name || user.id}`}
                        value={drafts[user.id] || user.role}
                        disabled={isSelf || savingId === user.id}
                        onChange={e =>
                          setDrafts(previous => ({
                            ...previous,
                            [user.id]: e.target.value as Role
                          }))
                        }
                      >
                        {roles.map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: 10, borderBottom: "1px solid #eee" }}>
                      <button
                        type="button"
                        className="secondaryBtn"
                        disabled={isSelf || !changed || savingId === user.id}
                        onClick={() => updateRole(user)}
                      >
                        {savingId === user.id ? "Saving..." : "Update"}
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
        {filtered.length} users · Role changes require Admin authorization.
      </p>
    </section>
  );
}
