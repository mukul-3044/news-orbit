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

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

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

  // Image states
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

  // Preview cleanup
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Select image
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

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  // Remove selected image
  function removeImage() {
    setImageFile(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Upload image to Supabase Storage
  async function uploadImage(): Promise<string | null> {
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

    return publicData.publicUrl;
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

  // Create news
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

    let imageUrl: string | null = null;
    let uploadedPath: string | null = null;

    try {
      // Upload image first
      if (imageFile) {
        imageUrl = await uploadImage();

        if (!imageUrl) {
          throw new Error("ছবির URL পাওয়া যায়নি।");
        }

        const url = new URL(imageUrl);
        uploadedPath = decodeURIComponent(
          url.pathname.split("/news-images/")[1] || ""
        );
      }

      // Save news and image URL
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
          image_url: imageUrl,
          author_id: user.id,
          published_at:
            status === "published"
              ? new Date().toISOString()
              : null,
        });

      if (error) {
        // Remove uploaded image if news save fails
        if (uploadedPath) {
          await supabase.storage
            .from("news-images")
            .remove([uploadedPath]);
        }

        throw new Error("সংবাদ জমা হয়নি: " + error.message);
      }

      // Reset form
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
    }

    setBusy(false);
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

  // Supabase connection check
  if (!supabase) {
    return (
      <main className="wrap section adminPage">
        <div className="eyebrow">NEWS ORBIT CMS</div>
        <h1>Supabase সংযোগ প্রয়োজন</h1>
        <p>
          Vercel Project Settings → Environment Variables-এ
          NEXT_PUBLIC_SUPABASE_URL এবং
          NEXT_PUBLIC_SUPABASE_ANON_KEY যোগ করে Redeploy করুন।
        </p>
      </main>
    );
  }

  // Login page
  if (!user) {
    return (
      <main className="wrap section adminPage">
        <div className="eyebrow">NEWS ORBIT CMS</div>

        <h1>অ্যাডমিন / সাংবাদিক লগইন</h1>

        <p>
          অনুমোদিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন।
          নতুন ব্যবহারকারীর অ্যাকাউন্ট Supabase Authentication
          থেকে তৈরি করতে হবে।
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

  // Admin dashboard
  return (
    <main className="wrap section adminPage">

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

        <button
          className="secondaryBtn"
          onClick={logout}
        >
          লগআউট
        </button>
      </div>

      {message && (
        <p className="cmsMessage">{message}</p>
      )}

      {/* Create News Form */}

      <section className="cmsPanel">
        <h2>নতুন সংবাদ তৈরি করুন</h2>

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
            />
          </label>

          <label>
            English headline

            <input
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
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
            />
          </label>

          <label>
            বিস্তারিত সংবাদ

            <textarea
              required
              rows={8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>

          {/* Image Upload Section */}

          <div className="cmsImageUpload">
            <h3>সংবাদের ছবি (Featured Image)</h3>

            <p>
              সংবাদটির জন্য একটি প্রধান ছবি নির্বাচন করুন।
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
                  JPG, PNG অথবা WEBP · সর্বোচ্চ 10 MB
                </small>

                {imagePreview && (
                  <div className="cmsImagePreview">
                    <img
                      src={imagePreview}
                      alt="News image preview"
                    />

                    <div>
                      <b>{imageFile?.name}</b>

                      <small>
                        {imageFile
                          ? (imageFile.size / (1024 * 1024)).toFixed(2) + " MB"
                          : ""}
                      </small>

                      <button
                        type="button"
                        className="secondaryBtn"
                        onClick={removeImage}
                        disabled={busy}
                      >
                        ছবি পরিবর্তন / বাদ দিন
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

      {/* News Management */}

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
                    {s.category} · {s.status} ·{" "}
                    {new Date(s.created_at).toLocaleDateString("bn-BD")}
                  </small>
                </div>

                {(profile?.role === "admin" ||
                  profile?.role === "editor") &&
                  s.status !== "published" && (
                    <button
                      disabled={busy}
                      onClick={() => changeStatus(s.id, "published")}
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
