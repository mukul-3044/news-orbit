"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type AuditLog = {
  id: number;
  actor_id: string | null;
  actor_role: string | null;
  story_slug: string | null;
  action: string;
  old_status: string | null;
  new_status: string | null;
  created_at: string;
};

const actionLabels: Record<string, string> = {
  created: "Created",
  updated: "Updated",
  published: "Published",
  rejected: "Rejected",
  submitted: "Submitted",
  deleted: "Deleted",
  status_changed: "Status Changed",
};

export default function EditorialAuditLog() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  async function loadLogs() {
    const supabase = getSupabase();

    if (!supabase) {
      setError("Database connection unavailable.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let query = supabase
        .from("editorial_audit_logs")
        .select("id,actor_id,actor_role,story_slug,action,old_status,new_status,created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(100);

      if (filter !== "all") {
        query = query.eq("action", filter);
      }

      const { data, error } = await query;

      if (error) throw error;

      setLogs((data || []) as AuditLog[]);
    } catch (err) {
      setLogs([]);
      setError(err instanceof Error ? err.message : "Unable to load audit logs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLogs();
  }, [filter]);

  return (
    <section className="cmsPanel" style={{ marginBottom: 24 }}>
      <div className="cmsAnalyticsHeading">
        <div>
          <span>NEWSBLOOM BD · SECURITY</span>
          <h2>Editorial Activity Log</h2>
          <small>সংবাদ সম্পাদনা ও প্রকাশনার কার্যক্রম</small>
        </div>
        <span className="cmsLiveBadge">ADMIN ONLY</span>
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        margin: "16px 0"
      }}>
        <select
          aria-label="Filter editorial activity"
          value={filter}
          disabled={loading}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="all">All Activities</option>
          {Object.entries(actionLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <button
          type="button"
          className="secondaryBtn"
          onClick={loadLogs}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {!loading && !error && logs.length === 0 && (
        <p>এখনো কোনো Editorial Activity পাওয়া যায়নি।</p>
      )}

      {logs.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 13
          }}>
            <thead>
              <tr>
                {["Date & Time", "Activity", "Article",
                  "Role", "User ID", "Status Change"].map(label => (
                  <th key={label} style={{
                    textAlign: "left",
                    padding: 10,
                    borderBottom: "2px solid #dce5df"
                  }}>{label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  {[
                    new Date(log.created_at).toLocaleString("en-GB", {
                      timeZone: "Asia/Dhaka"
                    }),
                    actionLabels[log.action] || log.action,
                    log.story_slug || "-",
                    log.actor_role || "System",
                    log.actor_id || "System",
                    `${log.old_status || "-"} → ${log.new_status || "-"}`
                  ].map((value, index) => (
                    <td key={index} style={{
                      padding: 10,
                      borderBottom: "1px solid #e5e7eb"
                    }}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ fontSize: 12, marginTop: 12 }}>
        Latest 100 records · Bangladesh Time
      </p>
    </section>
  );
}
