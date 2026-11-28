"use client";

import {
  FormEvent,
  ChangeEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { getSupabase } from "@/lib/supabase-browser";

type Story = {
  id: string;
  title_bn: string;
  category: string;
  status: string;
  created_at: string;
  slug: string;
};

type Profile = {
  full_name: string;
  role: "admin" | "editor" | "journalist";
};

const cats = [
  ["জাতীয়", "national"],
  ["আন্তর্জাতিক", "world"],
  ["কৃষি", "agriculture"],
  ["মৎস্য", "fisheries"],
  ["প্রাণিসম্পদ", "livestock"],
  ["ব্যবসা-বাণিজ্য", "business"],
  ["খেলাধুলা", "sports"],
  ["বিনোদন", "entertainment"],
  ["আবহাওয়া", "weather"],
  ["বিজ্ঞান ও প্রযুক্তি", "technology"],
];

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  world: "আন্তর্জাতিক",
  international: "আন্তর্জাতিক",
  agriculture: "কৃষি",
  fisheries: "মৎস্য",
  livestock: "প্রাণিসম্পদ",
  business: "ব্যবসা-বাণিজ্য",
  sports: "খেলাধুলা",
  entertainment: "বিনোদন",
  weather: "আবহাওয়া",
  technology: "বিজ্ঞান ও প্রযুক্তি",
};

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function categoryLabel(category: string) {
  return categoryNames[category] || "অন্যান্য";
}

function formatDate(date: string | null) {
  if (!date) return "প্রকাশের অপেক্ষায়";

  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export default function AdminPage() {
  const supabase = getSupabase();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [stories, setStories] = useState<Story[]>([]);

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");

  const [category, setCategory] = useState("national");
  const [breaking, setBreaking] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  // Load profile and stories
  async function load() {
    if (!supabase || !user) return;

    const { data: p, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      setMessage("Profile load error: " + profileError.message);
    } else {
      setProfile(p as Profile);
    }

    const { data, error } = await supabase
      .from("stories")
      .select(
        "id,title_bn,category,status,created_at,slug"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setMessage(error.message);
    } else {
      setStories((data || []) as Story[]);
    }
  }

  // Authentication
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      load();
    } else {
      setProfile(null);
    }
  }, [user]);

  // Image preview cleanup
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Image selection
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    setMessage("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setMessage("শুধু JPG, PNG এবং WEBP ছবি Upload করা যাবে।");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setMessage("ছবির সর্বোচ্চ সাইজ 10 MB হতে পারবে।");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  // Remove image
  function removeImage() {
    setImageFile(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Upload image
  async function uploadImage(): Promise<{
    url: string;
    path: string;
  } | null> {
    if (!supabase || !user || !imageFile) return null;

    const extension =
      imageFile.type === "image/png"
        ? "png"
        : imageFile.type === "image/webp"
        ? "webp"
        : "jpg";

    const filePath =
      `${user.id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${extension}`;

    const { data, error } = await supabase.storage
      .from("news-images")
      .upload(filePath, imageFile, {
        contentType: imageFile.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      throw new Error("ছবি Upload ব্যর্থ: " + error.message);
    }

    const { data: publicData } = supabase.storage
      .from("news-images")
      .getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      path: data.path,
    };
  }

  // Login
  async function login(e: FormEvent) {
    e.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setBusy(false);

    setMessage(
      error ? error.message : "লগইন সফল।"
    );
  }

  // Publish news
  async function createStory(e: FormEvent) {
    e.preventDefault();

    if (!supabase || !user) return;

    if (imageFile && profile?.role !== "admin") {
      setMessage("শুধু Admin সংবাদে ছবি Upload করতে পারবেন।");
      return;
    }

    setBusy(true);
    setMessage("");

    const slug = "news-" + Date.now().toString();

    const status =
      profile?.role === "admin" ||
      profile?.role === "editor"
        ? "published"
        : "pending";

    let uploaded: { url: string; path: string } | null = null;

    try {
      if (imageFile) {
        uploaded = await uploadImage();

        if (!uploaded) {
          throw new Error("ছবির URL পাওয়া যায়নি।");
        }
      }

      const { error } = await supabase
        .from("stories")
        .insert({
          slug,
          title_bn: title,
          title_en: titleEn,
          excerpt_bn: excerpt,
          body_bn: body,
          category,
          status,
          is_breaking: breaking,
          image_url: uploaded?.url || null,
          author_id: user.id,
          published_at:
            status === "published"
              ? new Date().toISOString()
              : null,
        });

      if (error) {
        if (uploaded) {
          await supabase.storage
            .from("news-images")
            .remove([uploaded.path]);
        }

        throw new Error("সংবাদ জমা হয়নি: " + error.message);
      }

      setTitle("");
      setTitleEn("");
      setExcerpt("");
      setBody("");
      setCategory("national");
      setBreaking(false);
      removeImage();

      setMessage(
        status === "published"
          ? "সংবাদ ও ছবি সফলভাবে প্রকাশিত হয়েছে।"
          : "সংবাদ সম্পাদকের অনুমোদনের জন্য জমা হয়েছে।"
      );

      await load();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "একটি সমস্যা হয়েছে।"
      );
    } finally {
      setBusy(false);
    }
  }

  // Change news status
  async function changeStatus(
    id: string,
    status: "published" | "rejected"
  ) {
    if (!supabase) return;

    setBusy(true);

    const { error } = await supabase
      .from("stories")
      .update({
        status,
        published_at:
          status === "published"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", id);

    setBusy(false);

    setMessage(
      error ? error.message : "স্ট্যাটাস আপডেট হয়েছে।"
    );

    await load();
  }

  // Logout
  async function logout() {
    await supabase?.auth.signOut();

    setProfile(null);
    setStories([]);
    removeImage();
  }

  // Supabase check
  if (!supabase) {
    return (
      <main className="wrap section adminPage">
        <h1>Supabase সংযোগ প্রয়োজন</h1>
        <p>
          Vercel Environment Variables পরীক্ষা করে Redeploy করুন।
        </p>
      </main>
    );
  }

  // Login screen
  if (!user) {
    return (
      <main className="wrap section adminPage">
        <div className="eyebrow">NEWS ORBIT CMS</div>

        <h1>অ্যাডমিন / সাংবাদিক লগইন</h1>

        <p>
          অনুমোদিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন।
        </p>

        <form className="cmsForm" onSubmit={login}>
          <label>
            ইমেইল
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            পাসওয়ার্ড
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button disabled={busy}>
            {busy ? "অপেক্ষা করুন..." : "লগইন"}
          </button>
        </form>

        {message && <p className="cmsMessage">{message}</p>}
      </main>
    );
  }

  // Live preview content
  const previewTitle = title || "আপনার সংবাদের শিরোনাম এখানে";
  const previewExcerpt =
    excerpt || "সংবাদের সংক্ষিপ্ত বিবরণ এখানে দেখা যাবে।";
  const previewBody =
    body || "আপনার বিস্তারিত সংবাদ এখানে দেখা যাবে।";

  return (
    <main className="wrap section adminPage">

      {/* Dashboard Header */}
      <div className="cmsTop">
        <div>
          <div className="eyebrow">
            NEWS ORBIT CONTENT MANAGEMENT
          </div>

          <h1>নিউজরুম ড্যাশবোর্ড</h1>

          <p>
            {user.email} · ভূমিকা:{" "}
            <b>{profile?.role || "লোড হচ্ছে"}</b>
          </p>
        </div>

        <button className="secondaryBtn" onClick={logout}>
          লগআউট
        </button>
      </div>

      {message && (
        <p className="cmsMessage">{message}</p>
      )}

      {/* TWO COLUMN EDITOR */}
      <div className="cmsEditorLayout">

        {/* LEFT: NEWS EDITOR */}
        <section className="cmsPanel cmsEditorColumn">

          <div className="cmsEditorHeading">
            <div>
              <h2>নতুন সংবাদ তৈরি করুন</h2>
              <small>সংবাদ লিখুন ও প্রয়োজনীয় তথ্য যুক্ত করুন</small>
            </div>

            <span className="cmsLiveBadge">
              EDITOR
            </span>
          </div>

          <form
            className="cmsForm"
            onSubmit={createStory}
          >

            <label>
              বাংলা শিরোনাম

              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="সংবাদের বাংলা শিরোনাম লিখুন"
              />
            </label>

            <label>
              English headline

              <input
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Enter English headline"
              />
            </label>

            <label>
              বিভাগ

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {cats.map((c) => (
                  <option value={c[1]} key={c[1]}>
                    {c[0]}
                  </option>
                ))}
              </select>
            </label>

            <label>
              সংক্ষিপ্ত বিবরণ

              <textarea
                required
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="সংবাদের সংক্ষিপ্ত বিবরণ লিখুন..."
              />
            </label>

            <label>
              বিস্তারিত সংবাদ

              <textarea
                required
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="সম্পূর্ণ সংবাদ এখানে লিখুন..."
              />
            </label>

            {/* IMAGE UPLOAD */}
            <div className="cmsImageUpload">
              <h3>Featured Image</h3>

              <p>
                সংবাদের প্রধান ছবি নির্বাচন করুন।
              </p>

              {profile?.role === "admin" ? (
                <>
                  <label>
                    ছবি নির্বাচন করুন

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                    />
                  </label>

                  <small>
                    JPG, PNG, WEBP · সর্বোচ্চ 10 MB
                  </small>

                  {imagePreview && (
                    <div className="cmsImagePreview">
                      <img
                        src={imagePreview}
                        alt="News preview"
                      />

                      <div>
                        <b>{imageFile?.name}</b>

                        <small>
                          {imageFile
                            ? (
                                imageFile.size /
                                (1024 * 1024)
                              ).toFixed(2) + " MB"
                            : ""}
                        </small>

                        <button
                          type="button"
                          className="secondaryBtn"
                          onClick={removeImage}
                          disabled={busy}
                        >
                          ছবি বাদ দিন
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p>
                  ছবি Upload করার জন্য Admin অনুমতি প্রয়োজন।
                </p>
              )}
            </div>

            <label className="checkLabel">
              <input
                type="checkbox"
                checked={breaking}
                onChange={(e) => setBreaking(e.target.checked)}
              />

              Breaking News হিসেবে চিহ্নিত করুন
            </label>

            <button disabled={busy}>
              {busy
                ? "সংরক্ষণ হচ্ছে..."
                : profile?.role === "admin" ||
                  profile?.role === "editor"
                ? "সংবাদ প্রকাশ করুন"
                : "সম্পাদকের কাছে জমা দিন"}
            </button>

          </form>
        </section>

        {/* RIGHT: LIVE PREVIEW */}
        <aside className="cmsLivePreview">

          <div className="cmsPreviewHeader">
            <div>
              <span>LIVE PREVIEW</span>
              <h2>সংবাদের প্রিভিউ</h2>
            </div>

            <span className="cmsLiveDot">
              ● LIVE
            </span>
          </div>

          <div className="cmsPreviewPage">

            <div className="cmsPreviewBrand">
              <b>NEWS ORBIT</b>
              <small>SEE BEYOND THE HEADLINES.</small>
            </div>

            <div className="cmsPreviewCategory">
              {categoryLabel(category)}
            </div>

            {breaking && (
              <div className="cmsPreviewBreaking">
                BREAKING NEWS
              </div>
            )}

            <h1>
              {previewTitle}
            </h1>

            {titleEn && (
              <p className="cmsPreviewEnglish">
                {titleEn}
              </p>
            )}

            <div className="cmsPreviewMeta">
              প্রকাশিত: {formatDate(null)}
            </div>

            {imagePreview ? (
              <img
                className="cmsPreviewImage"
                src={imagePreview}
                alt={previewTitle}
              />
            ) : (
              <div className="cmsPreviewImagePlaceholder">
                <span>NEWS ORBIT</span>
                <small>Featured Image Preview</small>
              </div>
            )}

            <div className="cmsPreviewExcerpt">
              {previewExcerpt}
            </div>

            <div className="cmsPreviewBody">
              {previewBody}
            </div>

            <div className="cmsPreviewFooter">
              NEWS ORBIT · SEE BEYOND THE HEADLINES.
            </div>

          </div>

          <p className="cmsPreviewNote">
            এটি প্রকাশের আগের Live Preview। আপনার লেখা ও ছবি
            পরিবর্তনের সঙ্গে সঙ্গে এখানে আপডেট হবে।
          </p>

        </aside>
      </div>

      {/* NEWS MANAGEMENT */}
      <section className="cmsPanel">
        <h2>সংবাদ ব্যবস্থাপনা</h2>

        {stories.length === 0 ? (
          <p>এখনো কোনো সংবাদ পাওয়া যায়নি।</p>
        ) : (
          <div className="cmsStories">
            {stories.map((s) => (
              <div className="cmsStory" key={s.id}>
                <div>
                  <b>{s.title_bn}</b>

                  <small>
                    {categoryLabel(s.category)} · {s.status} ·{" "}
                    {new Date(s.created_at).toLocaleDateString("bn-BD")}
                  </small>
                </div>

                {(profile?.role === "admin" ||
                  profile?.role === "editor") &&
                  s.status !== "published" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        changeStatus(s.id, "published")
                      }
                    >
                      Publish
                    </button>
                  )}
              </div>
            ))}
          </div>
        )}
      </section>

    </main>
  );
}
