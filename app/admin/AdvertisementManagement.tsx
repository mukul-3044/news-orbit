"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase-browser";
import styles from "./advertisement-management.module.css";
import AdPerformanceAnalytics from "./AdPerformanceAnalytics";

const placements = {
  homepage_top: "হোমপেজ · শীর্ষ ব্যানার",
  homepage_feed: "হোমপেজ · সংবাদ তালিকার মাঝে",
  homepage_sidebar: "হোমপেজ · সাইডবার",
  article_top: "সংবাদ · শুরুর অংশ",
  article_inline: "সংবাদ · লেখার মাঝে",
  article_bottom: "সংবাদ · নিচের অংশ",
} as const;
const statuses = {
  draft: "খসড়া",
  active: "সক্রিয়",
  paused: "স্থগিত",
  archived: "আর্কাইভ",
} as const;
type Placement = keyof typeof placements;
type Status = keyof typeof statuses;
type Campaign = {
  id: string;
  name: string;
  advertiser_name: string;
  placement: Placement;
  status: Status;
  image_url: string | null;
  mobile_image_url: string | null;
  target_url: string | null;
  alt_text: string;
  starts_at: string | null;
  ends_at: string | null;
  priority: number;
  created_at: string;
  updated_at: string;
};
type CampaignForm = {
  name: string;
  advertiser_name: string;
  placement: Placement;
  status: Status;
  image_url: string;
  mobile_image_url: string;
  target_url: string;
  alt_text: string;
  starts_at: string;
  ends_at: string;
  priority: string;
};
const blank: CampaignForm = {
  name: "",
  advertiser_name: "",
  placement: "homepage_top",
  status: "draft",
  image_url: "",
  mobile_image_url: "",
  target_url: "",
  alt_text: "",
  starts_at: "",
  ends_at: "",
  priority: "0",
};
const fields =
  "id,name,advertiser_name,placement,status,image_url,mobile_image_url,target_url,alt_text,starts_at,ends_at,priority,created_at,updated_at";
const tz = "Asia/Dhaka";
const bannerBucket = "nb-ad-banners";
const maxBannerBytes = 2 * 1024 * 1024;
type Variant = "desktop" | "mobile";
type BannerPreview = { desktop: string; mobile: string; alt: string };
const sizes: Record<Placement, { desktop: string; mobile: string }> = {
  homepage_top: { desktop: "970 × 250 বা 728 × 90", mobile: "320 × 100" },
  homepage_feed: { desktop: "728 × 90", mobile: "300 × 250" },
  homepage_sidebar: { desktop: "300 × 250", mobile: "300 × 250" },
  article_top: { desktop: "728 × 90", mobile: "320 × 100" },
  article_inline: { desktop: "728 × 90", mobile: "300 × 250" },
  article_bottom: { desktop: "728 × 90", mobile: "300 × 250" },
};

async function validateImage(file: File) {
  const allowed: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  };
  const ext = allowed[file.type];
  if (!ext || file.size === 0 || file.size > maxBannerBytes) {
    throw new Error("শুধু JPG, PNG অথবা WebP, সর্বোচ্চ 2 MB।");
  }
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature =
    ext === "jpg" ? b[0] === 255 && b[1] === 216 && b[2] === 255 :
    ext === "png" ? [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => b[i] === value) :
    b.length >= 12 && String.fromCharCode(...Array.from(b.slice(0, 4))) === "RIFF" &&
      String.fromCharCode(...Array.from(b.slice(8, 12))) === "WEBP";
  if (!signature) throw new Error("ফাইলের প্রকৃত image format সঠিক নয়।");
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error("ছবিটি খোলা যাচ্ছে না। অন্য একটি ছবি ব্যবহার করুন।"); }
  try {
    if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width > 4096 || bitmap.height > 4096) {
      throw new Error("ছবির প্রতিটি dimension সর্বোচ্চ 4096 px হতে হবে।");
    }
    return { ext, width: bitmap.width, height: bitmap.height };
  } finally { bitmap.close(); }
}

function PreviewImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <p className={styles.error} role="status">ছবিটি লোড হয়নি; URL এবং ফাইল যাচাই করুন।</p> : (
    // An explicit admin preview; remote URLs are not fetched while typing.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.previewImage} src={src} alt={alt || "বিজ্ঞাপনের প্রিভিউ"}
      referrerPolicy="no-referrer" decoding="async" onError={() => setFailed(true)} />
  );
}

function errorText(error: unknown) {
  return error && typeof error === "object" && "message" in error
    ? String(error.message)
    : "অপারেশন সম্পন্ন করা যায়নি।";
}

function normalizeUrl(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || url.username || url.password || url.href.length > 2048) {
      throw new Error();
    }
    return url.href;
  } catch {
    throw new Error(label + " সঠিক HTTPS URL হতে হবে।");
  }
}

function toDhakaInput(value: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  return part("year") + "-" + part("month") + "-" + part("day") + "T" + part("hour") + ":" + part("minute");
}
function toIso(value: string) {
  if (!value) return null;
  const date = new Date(value + ":00+06:00");
  if (!Number.isFinite(date.getTime())) throw new Error("তারিখ ও সময় সঠিক নয়।");
  return date.toISOString();
}
function scheduleLabel(campaign: Campaign) {
  if (campaign.status !== "active") return statuses[campaign.status];
  const now = Date.now();
  if (campaign.ends_at && Date.parse(campaign.ends_at) <= now) return "মেয়াদ শেষ";
  if (campaign.starts_at && Date.parse(campaign.starts_at) > now) return "নির্ধারিত";
  return "প্রস্তুত";
}
function displayDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("bn-BD", {
        timeZone: tz, dateStyle: "medium", timeStyle: "short",
      }).format(new Date(value))
    : "নির্ধারিত নয়";
}

export default function AdvertisementManagement() {
  const [rows, setRows] = useState<Campaign[]>([]);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState<CampaignForm>({ ...blank });
  const [editId, setEditId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<Variant | null>(null);
  const [preview, setPreview] = useState<BannerPreview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase সংযোগ পাওয়া যায়নি।");
      const { data, count, error } = await supabase
        .from("ad_campaigns")
        .select(fields, { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw error;
      setRows((data || []) as Campaign[]);
      setTotal(count || 0);
    } catch (e) {
      setRows([]);
      setTotal(0);
      setLoadError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  function change<K extends keyof CampaignForm>(key: K, value: CampaignForm[K]) {
    setForm(previous => ({ ...previous, [key]: value }));
    if (key === "image_url" || key === "mobile_image_url" || key === "alt_text") {
      setPreview(null);
    }
  }
  function reset() {
    setForm({ ...blank });
    setPreview(null);
    setEditId(null);
    setActionError("");
  }
  function edit(c: Campaign) {
    setPreview(null);
    setEditId(c.id);
    setForm({
      name: c.name, advertiser_name: c.advertiser_name, placement: c.placement,
      status: c.status, image_url: c.image_url || "",
      mobile_image_url: c.mobile_image_url || "", target_url: c.target_url || "",
      alt_text: c.alt_text, starts_at: toDhakaInput(c.starts_at),
      ends_at: toDhakaInput(c.ends_at), priority: String(c.priority),
    });
    setActionError("");
    setNotice("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function uploadBanner(file: File, variant: Variant) {
    if (saving || loading || uploading || loadError) return;
    setUploading(variant);
    setActionError("");
    setNotice("");
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase সংযোগ পাওয়া যায়নি।");
      const { ext, width, height } = await validateImage(file);
      const path = "creatives/" + crypto.randomUUID() + "-" + variant + "." + ext;
      const { error } = await supabase.storage.from(bannerBucket).upload(path, file, {
        cacheControl: "31536000", upsert: false, contentType: file.type,
      });
      if (error) throw error;
      const { data } = supabase.storage.from(bannerBucket).getPublicUrl(path);
      const url = normalizeUrl(data.publicUrl, "Banner image");
      if (!url) throw new Error("Banner image URL পাওয়া যায়নি।");
      change(variant === "desktop" ? "image_url" : "mobile_image_url", url);
      setNotice((variant === "desktop" ? "Desktop" : "Mobile") +
        " banner আপলোড হয়েছে (" + width + " × " + height + " px)। Campaign সংরক্ষণ করুন।");
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setUploading(null);
    }
  }

  function showPreview() {
    setActionError("");
    setPreview(null);
    try {
      const desktop = normalizeUrl(form.image_url, "Desktop banner");
      const mobile = normalizeUrl(form.mobile_image_url, "Mobile banner");
      if (!desktop) throw new Error("Desktop banner upload করুন অথবা HTTPS URL দিন।");
      setPreview({ desktop, mobile: mobile || desktop, alt: form.alt_text.trim() });
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loading || uploading || loadError) return;
    setActionError("");
    setNotice("");
    setSaving(true);
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase সংযোগ পাওয়া যায়নি।");
      const name = form.name.trim();
      const advertiser = form.advertiser_name.trim();
      if (!name || !advertiser || name.length > 120 || advertiser.length > 120) throw new Error("Campaign এবং advertiser-এর নাম প্রয়োজন।");
      const imageUrl = normalizeUrl(form.image_url, "Banner image");
      const mobileImageUrl = normalizeUrl(form.mobile_image_url, "Mobile banner");
      const targetUrl = normalizeUrl(form.target_url, "Destination");
      const alt = form.alt_text.trim();
      if (form.status === "active" && (!imageUrl || !targetUrl || !alt)) {
        throw new Error("সক্রিয় করতে Banner URL, Destination URL এবং ছবির বিকল্প বর্ণনা প্রয়োজন।");
      }
      const start = toIso(form.starts_at);
      const end = toIso(form.ends_at);
      if (start && end && Date.parse(end) <= Date.parse(start)) throw new Error("শেষ সময় অবশ্যই শুরুর সময়ের পরে হতে হবে।");
      const priority = Number(form.priority);
      if (!form.priority.trim() || !Number.isInteger(priority) || priority < 0 || priority > 100) throw new Error("Priority ০–১০০ এর মধ্যে পূর্ণসংখ্যা হতে হবে।");

      const payload = {
        name, advertiser_name: advertiser, placement: form.placement, status: form.status,
        image_url: imageUrl, mobile_image_url: mobileImageUrl, target_url: targetUrl, alt_text: alt, starts_at: start, ends_at: end, priority,
      };
      const request = editId
        ? supabase.from("ad_campaigns").update(payload).eq("id", editId)
        : supabase.from("ad_campaigns").insert(payload);
      const { error } = await request.select("id").single();
      if (error) throw error;
      setNotice(editId ? "Campaign আপডেট হয়েছে।" : "নতুন Campaign তৈরি হয়েছে।");
      reset();
      await load();
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(c: Campaign, status: "paused" | "archived") {
    if (saving || loading || uploading || loadError) return;
    if (status === "archived" && !window.confirm("Campaign আর্কাইভ করতে চান? পরে Edit থেকে আবার চালু করা যাবে।")) return;
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase সংযোগ পাওয়া যায়নি।");
      const { error } = await supabase.from("ad_campaigns").update({ status }).eq("id", c.id).select("id").single();
      if (error) throw error;
      if (editId === c.id) reset();
      setNotice(status === "paused" ? "Campaign স্থগিত হয়েছে।" : "Campaign আর্কাইভ হয়েছে।");
      await load();
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const query = search.trim().toLocaleLowerCase();
  const visible = rows.filter(c =>
    (filter === "all" || c.status === filter) &&
    (!query || (c.name + " " + c.advertiser_name).toLocaleLowerCase().includes(query))
  );
  const disabled = saving || loading || !!uploading || !!loadError;

  return (
    <section className={"cmsPanel " + styles.panel} id="advertisements">
      <div className="cmsAnalyticsHeading">
        <div>
          <h2>Advertisement Management</h2>
          <small>বিজ্ঞাপন ক্যাম্পেইন, প্রকাশের স্থান ও সময়সূচি</small>
        </div>
        <span className="cmsLiveBadge">ADMIN ONLY</span>
      </div>
      <div className={styles.stats}>
        <div><span>মোট Campaign</span><strong>{loading ? "—" : total}</strong></div>
        <div><span>প্রস্তুত বা নির্ধারিত*</span><strong>{loading ? "—" : rows.filter(c => c.status === "active" && scheduleLabel(c) !== "মেয়াদ শেষ").length}</strong></div>
        <div><span>খসড়া / স্থগিত*</span><strong>{loading ? "—" : rows.filter(c => c.status === "draft" || c.status === "paused").length}</strong></div>
      </div>
      <p className={styles.note}>*সর্বশেষ সর্বোচ্চ ২০০টি Campaign-এর হিসাবে। Homepage ও Article placement-এর সক্রিয় ও সময়সূচির মধ্যে থাকা Campaign প্রকাশিত হয়। Inline ad শুধু দীর্ঘ সংবাদের উপযুক্ত paragraph break-এ প্রদর্শিত হয়।</p>
      {loadError && <p className={styles.error} role="alert">Campaign ডেটা লোড হয়নি: {loadError}। Supabase-এ Advertisement ও Banner migration চালানো হয়েছে কি না যাচাই করুন।</p>}
      {actionError && <p className={styles.error} role="alert">{actionError}</p>}
      {notice && <p className="cmsMessage" role="status">{notice}</p>}

      <AdPerformanceAnalytics />

      <form ref={formRef} className={"cmsForm " + styles.form} onSubmit={submit}>
        <h3>{editId ? "Campaign সম্পাদনা" : "নতুন Campaign"}</h3>
        <fieldset disabled={disabled} className={styles.fields}>
          <label>Campaign-এর নাম<input required maxLength={120} value={form.name} onChange={e => change("name", e.target.value)} /></label>
          <label>বিজ্ঞাপনদাতা<input required maxLength={120} value={form.advertiser_name} onChange={e => change("advertiser_name", e.target.value)} /></label>
          <label>Placement<select value={form.placement} onChange={e => change("placement", e.target.value as Placement)}>
            {Object.entries(placements).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          <label>অবস্থা<select value={form.status} onChange={e => change("status", e.target.value as Status)}>
            {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          <div className={styles.creative}>
            <h4>Desktop banner</h4>
            <p className={styles.note}>প্রস্তাবিত মাপ: {sizes[form.placement].desktop} px</p>
            <label>ছবি আপলোড (JPG / PNG / WebP)
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={e => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file) void uploadBanner(file, "desktop");
                }} />
            </label>
            <label>অথবা HTTPS image URL
              <input type="url" maxLength={2048} placeholder="https://..." value={form.image_url}
                onChange={e => change("image_url", e.target.value)} required={form.status === "active"} />
            </label>
          </div>
          <div className={styles.creative}>
            <h4>Mobile banner (ঐচ্ছিক)</h4>
            <p className={styles.note}>প্রস্তাবিত মাপ: {sizes[form.placement].mobile} px</p>
            <label>ছবি আপলোড (JPG / PNG / WebP)
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={e => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file) void uploadBanner(file, "mobile");
                }} />
            </label>
            <label>অথবা HTTPS image URL
              <input type="url" maxLength={2048} placeholder="https://..." value={form.mobile_image_url}
                onChange={e => change("mobile_image_url", e.target.value)} />
            </label>
          </div>
          <div className={styles.wide}>
            <p className={styles.note}>প্রতিটি ছবি সর্বোচ্চ 2 MB। Mobile banner না দিলে desktop banner ব্যবহৃত হবে। আপলোড করা ছবির public URL থাকে; গোপন ছবি আপলোড করবেন না।</p>
            {uploading && <p role="status">{uploading === "desktop" ? "Desktop" : "Mobile"} banner আপলোড হচ্ছে...</p>}
            <button type="button" className="secondaryBtn" onClick={showPreview} disabled={disabled}>Preview banner</button>
            {preview && <div className={styles.previews}>
              <div className={styles.previewDesktop}><h4>Desktop preview</h4><div className={styles.previewFrame}><span>বিজ্ঞাপন</span><PreviewImage key={preview.desktop} src={preview.desktop} alt={preview.alt} /></div></div>
              <div className={styles.previewMobile}><h4>Mobile preview</h4><div className={styles.previewFrame}><span>বিজ্ঞাপন</span><PreviewImage key={preview.mobile} src={preview.mobile} alt={preview.alt} /></div></div>
            </div>}
          </div>
          <label className={styles.wide}>Destination URL<input type="url" maxLength={2048} placeholder="https://..." value={form.target_url} onChange={e => change("target_url", e.target.value)} required={form.status === "active"} /></label>
          <label className={styles.wide}>ছবির বিকল্প বর্ণনা (Alt text)<input maxLength={160} value={form.alt_text} onChange={e => change("alt_text", e.target.value)} required={form.status === "active"} /></label>
          <label>শুরুর সময় (বাংলাদেশ)<input type="datetime-local" value={form.starts_at} onChange={e => change("starts_at", e.target.value)} /></label>
          <label>শেষ সময় (বাংলাদেশ)<input type="datetime-local" value={form.ends_at} onChange={e => change("ends_at", e.target.value)} /></label>
          <label>Priority (০–১০০)<input required min={0} max={100} step={1} type="number" value={form.priority} onChange={e => change("priority", e.target.value)} /></label>
        </fieldset>
        <p className={styles.note}>খালি শুরুর সময় মানে সঙ্গে সঙ্গে প্রস্তুত; খালি শেষ সময় মানে স্থায়ী মেয়াদ। বেশি Priority ভবিষ্যৎ প্রদর্শনে অগ্রাধিকার পাবে।</p>
        <div className={styles.actions}>
          <button type="submit" disabled={disabled}>{saving ? "সংরক্ষণ হচ্ছে..." : editId ? "পরিবর্তন সংরক্ষণ" : "Campaign তৈরি"}</button>
          {editId && <button className="secondaryBtn" type="button" onClick={reset} disabled={saving}>বাতিল</button>}
        </div>
      </form>

      <div className={styles.listHeading}>
        <h3>Campaign তালিকা</h3>
        <div className={styles.actions}>
          <input aria-label="Campaign খুঁজুন" placeholder="নাম বা বিজ্ঞাপনদাতা" value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label="Campaign অবস্থা" value={filter} onChange={e => setFilter(e.target.value as Status | "all")}>
            <option value="all">সব অবস্থা</option>
            {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <button type="button" className="secondaryBtn" onClick={load} disabled={loading || saving}>{loading ? "লোড হচ্ছে..." : "Refresh"}</button>
        </div>
      </div>

      {!loading && !loadError && visible.length === 0 && <p>কোনো Campaign পাওয়া যায়নি।</p>}
      {visible.length > 0 && (
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Campaign</th><th>Placement</th><th>অবস্থা</th><th>সময়সূচি</th><th>Priority</th><th>Actions</th></tr></thead>
            <tbody>{visible.map(c => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><small>{c.advertiser_name}</small><small>{c.image_url ? (c.mobile_image_url ? "Desktop + Mobile creative" : "Desktop creative") : "Creative যোগ করা হয়নি"}</small></td>
                <td>{placements[c.placement]}</td>
                <td><span className={styles.status} data-status={c.status}>{scheduleLabel(c)}</span></td>
                <td><small>শুরু: {displayDate(c.starts_at)}</small><small>শেষ: {displayDate(c.ends_at)}</small></td>
                <td>{c.priority}</td>
                <td><div className={styles.rowActions}>
                  <button type="button" className="secondaryBtn" disabled={disabled} onClick={() => edit(c)}>Edit</button>
                  {c.status === "active" && <button type="button" className="secondaryBtn" disabled={disabled} onClick={() => updateStatus(c, "paused")}>Pause</button>}
                  {c.status !== "archived" && <button type="button" className="secondaryBtn" disabled={disabled} onClick={() => updateStatus(c, "archived")}>Archive</button>}
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {total > rows.length && <p className={styles.note}>মোট {total} Campaign-এর সর্বশেষ {rows.length}টি দেখানো হচ্ছে।</p>}
    </section>
  );
}
