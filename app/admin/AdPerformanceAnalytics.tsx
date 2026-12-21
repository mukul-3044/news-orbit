"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";
import styles from "./advertisement-management.module.css";

type CampaignMetrics = {
  id: string;
  name: string;
  advertiser_name: string;
  status: string;
  placement: string;
  impressions: number;
  clicks: number;
};

type Report = {
  campaign_count: number;
  impressions: number;
  clicks: number;
  campaigns: CampaignMetrics[];
};

const rangeOptions = [7, 30, 90] as const;
type Range = typeof rangeOptions[number];

const count = new Intl.NumberFormat("bn-BD");
const percent = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2, minimumFractionDigits: 1 });
function ctr(impressions: number, clicks: number) {
  return impressions > 0 ? percent.format(clicks / impressions * 100) + "%" : "—";
}

export default function AdPerformanceAnalytics() {
  const [days, setDays] = useState<Range>(30);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    async function load() {
      try {
        const supabase = getSupabase();
        if (!supabase) throw new Error("Supabase সংযোগ নেই।");
        const response = await supabase.rpc("nb_admin_ad_performance", { p_days: days });
        if (response.error) throw response.error;
        const report = response.data as Report | null;
        if (!report || !Array.isArray(report.campaigns)) throw new Error("Report unavailable");
        if (active) setData(report);
      } catch (e) {
        if (active) setError(e && typeof e === "object" && "message" in e ? String(e.message) : "Report unavailable");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [days, refresh]);

  return (
    <section className={styles.performance} aria-label="Advertisement performance">
      <div className={styles.listHeading}>
        <div>
          <h3>Advertisement Performance</h3>
          <p className={styles.note}>ক্যাম্পেইনভিত্তিক পরিমাপ · সর্বশেষ {count.format(days)} দিন</p>
        </div>
        <div className={styles.actions}>
          <select aria-label="Analytics date range" value={days} onChange={e => setDays(Number(e.target.value) as Range)}>
            {rangeOptions.map(n => <option key={n} value={n}>শেষ {count.format(n)} দিন</option>)}
          </select>
          <button type="button" className="secondaryBtn" onClick={() => setRefresh(n => n + 1)} disabled={loading}>Refresh</button>
        </div>
      </div>
      {loading && <p role="status">Analytics লোড হচ্ছে...</p>}
      {error && <p className={styles.error} role="alert">Analytics পাওয়া যায়নি: {error}। নতুন database migration যাচাই করুন।</p>}
      {data && !loading && <>
        <div className={styles.stats}>
          <div><span>Viewable impressions</span><strong>{count.format(data.impressions)}</strong></div>
          <div><span>Clicks</span><strong>{count.format(data.clicks)}</strong></div>
          <div><span>CTR</span><strong>{ctr(data.impressions, data.clicks)}</strong></div>
        </div>
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Campaign</th><th>Impressions</th><th>Clicks</th><th>CTR</th></tr></thead>
            <tbody>
              {data.campaigns.map(c => <tr key={c.id}>
                <td><strong>{c.name}</strong><small>{c.advertiser_name}</small></td>
                <td>{count.format(c.impressions)}</td>
                <td>{count.format(c.clicks)}</td>
                <td>{ctr(c.impressions, c.clicks)}</td>
              </tr>)}
              {data.campaigns.length === 0 && <tr><td colSpan={4}>কোনো campaign নেই।</td></tr>}
            </tbody>
          </table>
        </div>
        {data.campaign_count > data.campaigns.length && <p className={styles.note}>সর্বাধিক impressions অনুযায়ী প্রথম {count.format(data.campaigns.length)}টি campaign; মোট গণনায় সব campaign অন্তর্ভুক্ত।</p>}
      </>}
      <p className={styles.note}>
        ছবির অন্তত ৫০% একটানা ১ সেকেন্ড দৃশ্যমান হলে impression ধরা হয়। একবার পরিবেশিত ব্যানারের জন্য
        প্রতিটি event সর্বোচ্চ একবার গণনা হয়। দ্রুত click-এর আগে impression নাও হতে পারে, তাই CTR কখনো ১০০%-এর বেশি হতে পারে; শূন্য impression-এ CTR দেখানো হয় না।
        নতুন tracking চালুর আগের ডেটা অন্তর্ভুক্ত নয়। এটি আনুমানিক performance report, billing বা fraud-audited হিসাব নয়।
      </p>
    </section>
  );
}
