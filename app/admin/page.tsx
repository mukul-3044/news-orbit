"use client";

import {
  FormEvent,
  ChangeEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { getSupabase } from "@/lib/supabase-browser";
import EditorialAuditLog from "./EditorialAuditLog";
import AdvertisementManagement from "./AdvertisementManagement";
import { SponsoredBadge, SponsorDisclosure } from "../SponsoredContent";
import { safeHttpsUrl } from "@/lib/ad-types";
import UserRoleManagement from "./UserRoleManagement";
import { translateToEnglish } from "@/lib/free-translate";

type Story = {
  author_id: string | null;
  id: string;
  title_bn: string;
  title_en: string;
  excerpt_bn: string | null;
  excerpt_en: string | null;
  body_bn: string | null;
  body_en: string | null;
  category: string;
  image_url: string | null;
  status: string;
  slug: string;
  is_breaking: boolean;
  is_sponsored: boolean;
  sponsor_name: string | null;
  sponsor_url: string | null;
  published_at: string | null;
  created_at: string;
  byline_author_id: string | null;
};

type Author = {
  id: string;
  display_name: string;
  slug: string;
  author_type: "reporter" | "contributor" | "desk";
  bio: string | null;
  avatar_url: string | null;
  is_active: boolean;
};

type Profile = {
  full_name: string;
  role: "admin" | "editor" | "journalist";
};

type Analytics = {
  total_views: number;
  today_views: number;
  week_views: number;
  month_views: number;
  top_articles: {
    slug: string;
    title_bn: string;
    title_en: string | null;
    views: number;
  }[];
};

type TrendingArticle = {
  slug: string;
  title_bn: string;
  title_en: string | null;
  recent_views: number;
  previous_views: number;
  growth_pct: number | null;
};

type CategoryPerformance = {
  category: string;
  total_views: number;
  article_count: number;
  share_pct: number | null;
};

type TrafficDay = {
  date: string;
  views: number;
};

type AuthorPerformance = {
  author_id: string;
  display_name: string;
  author_type: string;
  article_count: number;
  total_views: number;
  avg_views: number;
};

type ReferralSourceStat = {
  source: string;
  views: number;
  share_pct: number | null;
};

type ReferralDailyStat = {
  date: string;
  views: number;
};

type ReferralAnalytics = {
  total_views: number;
  sources: ReferralSourceStat[];
  daily: ReferralDailyStat[];
};

const referralSourceLabels: Record<string, string> = {
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  google: "Google",
  direct: "Direct",
  other: "Other",
};

const cats = [
  ["জাতীয়", "national"],
  ["রাজনীতি", "politics"],
  ["আন্তর্জাতিক", "international"],
  ["কৃষি", "agriculture"],
  ["মৎস্য", "fisheries"],
  ["প্রাণিসম্পদ", "livestock"],
  ["ব্যবসা-বাণিজ্য", "business"],
  ["খেলাধুলা", "sports"],
  ["বিনোদন", "entertainment"],
  ["আবহাওয়া", "weather"],
  ["বিজ্ঞান ও প্রযুক্তি", "science"],
  ["সম্পাদকীয়", "editorial"],
  ["চাকরি ও ক্যারিয়ার", "jobs"],
  ["শিক্ষা", "education"],
];

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  politics: "রাজনীতি",
  world: "আন্তর্জাতিক", // পুরোনো সংবাদগুলোর compatibility
  international: "আন্তর্জাতিক",
  agriculture: "কৃষি",
  fisheries: "মৎস্য",
  livestock: "প্রাণিসম্পদ",
  business: "ব্যবসা-বাণিজ্য",
  sports: "খেলাধুলা",
  entertainment: "বিনোদন",
  weather: "আবহাওয়া",
  technology: "বিজ্ঞান ও প্রযুক্তি", // পুরোনো সংবাদগুলোর compatibility
  science: "বিজ্ঞান ও প্রযুক্তি",
  editorial: "সম্পাদকীয়",
  jobs: "চাকরি ও ক্যারিয়ার",
  education: "শিক্ষা",
};

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const SELECT_FIELDS =
  "id,title_bn,title_en,excerpt_bn,excerpt_en,body_bn,body_en,category,image_url,status,slug,is_breaking,is_sponsored,sponsor_name,sponsor_url,published_at,created_at,byline_author_id,author_id";

const AUTHOR_TYPES = [
  ["reporter", "প্রতিবেদক"],
  ["contributor", "বিশেষ প্রতিবেদক / সংবাদদাতা"],
  ["desk", "ডেস্ক"],
] as const;

function categoryLabel(category: string) {
  return categoryNames[category?.toLowerCase()] || category || "অন্যান্য";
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

  const [journalistPermission, setJournalistPermission] = useState<{
    user_id: string;
    author_id: string;
    can_publish: boolean;
  } | null>(null);

  const [stories, setStories] = useState<Story[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [trendingArticles, setTrendingArticles] = useState<TrendingArticle[]>([]);
  const [categoryPerformance, setCategoryPerformance] =
    useState<CategoryPerformance[]>([]);
  const [authorPerformance, setAuthorPerformance] =
    useState<AuthorPerformance[]>([]);
  const [trafficDays, setTrafficDays] = useState<TrafficDay[]>([]);
  const [referralAnalytics, setReferralAnalytics] =
    useState<ReferralAnalytics | null>(null);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Author / byline fields
  const [bylineAuthorId, setBylineAuthorId] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorType, setAuthorType] = useState<Author["author_type"]>("reporter");
  const [authorBio, setAuthorBio] = useState("");
  const [editingAuthorId, setEditingAuthorId] = useState<string | null>(null);

  // News editor fields
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [excerptEn, setExcerptEn] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("national");
  const [breaking, setBreaking] = useState(false);
  const [sponsored, setSponsored] = useState(false);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorUrl, setSponsorUrl] = useState("");
  const [newsFilter, setNewsFilter] = useState<"all" | "editorial" | "sponsored">("all");

  // Image fields
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);

  const canManage =
    profile?.role === "admin" || profile?.role === "editor";

  const editingStory = stories.find(story => story.id === editingId);
  const isAdmin = profile?.role === "admin";
  const isJournalist = profile?.role === "journalist";

  const journalistApproved = Boolean(
    isJournalist &&
    journalistPermission?.user_id === user?.id &&
    journalistPermission?.can_publish &&
    authors.some(a =>
      a.id === journalistPermission?.author_id && a.is_active
    )
  );

  const canPublish = canManage || journalistApproved;
  const canUploadImage = isAdmin || journalistApproved;

  function canEditStory(story: Story) {
    return canManage || Boolean(
      journalistApproved &&
      story.author_id === user?.id &&
      story.status === "published" &&
      !story.is_sponsored &&
      story.byline_author_id === journalistPermission?.author_id
    );
  }

  useEffect(() => {
    let cancelled = false;
    setJournalistPermission(null);

    async function loadPermission() {
      if (!supabase || !user?.id || !isJournalist) return;

      const { data, error } = await supabase
        .from("journalist_permissions")
        .select("user_id,author_id,can_publish")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!cancelled && !error) {
        setJournalistPermission(data);
      }
    }

    void loadPermission();

    return () => { cancelled = true; };
  }, [supabase, user?.id, isJournalist]);

  useEffect(() => {
    if (journalistApproved && journalistPermission) {
      setBylineAuthorId(journalistPermission.author_id);
    }
  }, [journalistApproved, journalistPermission, editingId, bylineAuthorId]);
  const filteredStories = stories.filter(story =>
    newsFilter === "all" || (newsFilter === "sponsored" ? story.is_sponsored : !story.is_sponsored)
  );

  // Load profile and news
  async function load() {
    if (!supabase || !user) return;

    const { data: p, error: profileError } = await supabase
      .from("profiles")
      .select("full_name,role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      setMessage("Profile load error: " + profileError.message);
      setProfile(null);
      return;
    }

    const loadedProfile = p as Profile;
    setProfile(loadedProfile);

    if (
      loadedProfile.role === "admin" ||
      loadedProfile.role === "editor"
    ) {
      const { data: analyticsData, error: analyticsError } =
        await supabase.rpc("get_admin_article_view_stats");

      if (analyticsError) {
        console.error("Analytics load failed:", analyticsError.message);
        setAnalytics(null);
      } else {
        setAnalytics(analyticsData as Analytics);
        const { data: trendingData, error: trendingError } =
          await supabase.rpc("get_admin_trending_news");

        if (trendingError) {
          console.error("Trending news load failed:", trendingError.message);
          setTrendingArticles([]);
        } else {
          setTrendingArticles(
            (trendingData || []) as TrendingArticle[]
          );
        }

        const { data: categoryData, error: categoryError } =
          await supabase.rpc("get_admin_category_performance");

        if (categoryError) {
          console.error(
            "Category analytics load failed:",
            categoryError.message
          );
          setCategoryPerformance([]);
        } else {
          setCategoryPerformance(
            (categoryData || []) as CategoryPerformance[]
          );
        }

        const { data: authorData, error: authorPerformanceError } =
          await supabase.rpc("get_admin_author_performance");

        if (authorPerformanceError) {
          console.error(
            "Author analytics load failed:",
            authorPerformanceError.message
          );
          setAuthorPerformance([]);
        } else {
          setAuthorPerformance(
            (authorData || []) as AuthorPerformance[]
          );
        }

        const { data: trafficData, error: trafficError } =
          await supabase.rpc("get_admin_traffic_growth");

        if (trafficError) {
          console.error("Traffic analytics failed:", trafficError.message);
          setTrafficDays([]);
        } else {
          setTrafficDays((trafficData || []) as TrafficDay[]);
        }

        // Referral analytics
        const { data: referralData, error: referralError } =
          await supabase.rpc("get_admin_referral_analytics");

        if (referralError) {
          console.error(
            "Referral analytics load failed:",
            referralError.message
          );
          setReferralAnalytics(null);
        } else {
          setReferralAnalytics(
            referralData as ReferralAnalytics
          );
        }
      }
    } else {
      setAnalytics(null);
      setTrendingArticles([]);
      setCategoryPerformance([]);
      setTrafficDays([]);
      setAuthorPerformance([]);
      setReferralAnalytics(null);
    }

    const { data: authorData, error: authorError } = await supabase
      .from("authors")
      .select("id,display_name,slug,author_type,bio,avatar_url,is_active")
      .order("display_name", { ascending: true });

    if (authorError) {
      setMessage("Author load error: " + authorError.message);
      setAuthors([]);
    } else {
      const activeAuthors = (authorData || []) as Author[];
      setAuthors(activeAuthors);

    }

    let storyQuery = supabase
      .from("stories")
      .select(SELECT_FIELDS);

    if (loadedProfile.role === "journalist") {
      storyQuery = storyQuery.eq("author_id", user.id);
    }

    const { data, error } = await storyQuery
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setMessage("News load error: " + error.message);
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
      setStories([]);
      setAuthors([]);
    }
  }, [user]);

  // Clean up temporary image previews
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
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
    setExistingImageUrl(null);
  }

  // Remove selected or existing image
  function removeImage() {
    setImageFile(null);
    setImagePreview("");
    setExistingImageUrl(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Reset editor
  function resetEditor() {
    setTitle("");
    setTitleEn("");
    setExcerptEn("");
    setBodyEn("");
    setExcerpt("");
    setBody("");
    setCategory("national");
    setBreaking(false);
    setSponsored(false);
    setSponsorName("");
    setSponsorUrl("");
    // Do not silently select the Desk. Require an explicit byline choice.
    setBylineAuthorId("");
    setImageFile(null);
    setImagePreview("");
    setExistingImageUrl(null);
    setEditingId(null);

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

  // Create or update a publication byline (separate from login profiles)
  async function saveAuthor(e: FormEvent) {
    e.preventDefault();

    if (!supabase || !canManage) return;

    const cleanName = authorName.trim();
    if (!cleanName) {
      setMessage("প্রতিবেদক / Author-এর নাম লিখুন।");
      return;
    }

    setBusy(true);
    setMessage("");

    const slug = editingAuthorId
      ? authors.find((author) => author.id === editingAuthorId)?.slug ||
        `author-${Date.now()}`
      : `author-${Date.now()}`;

    const payload = {
      display_name: cleanName,
      slug,
      author_type: authorType,
      bio: authorBio.trim() || null,
      is_active: true,
    };

    const query = editingAuthorId
      ? supabase.from("authors").update(payload).eq("id", editingAuthorId)
      : supabase.from("authors").insert({
          ...payload,
          created_by: user.id,
        });

    const { error } = await query;

    setBusy(false);

    if (error) {
      setMessage("Author সংরক্ষণ হয়নি: " + error.message);
      return;
    }

    setAuthorName("");
    setAuthorBio("");
    setAuthorType("reporter");
    setEditingAuthorId(null);
    setMessage(
      editingAuthorId
        ? "Author-এর তথ্য Update হয়েছে।"
        : "নতুন Author যুক্ত হয়েছে।"
    );
    await load();
  }

  function editAuthor(author: Author) {
    if (!canManage) return;
    setEditingAuthorId(author.id);
    setAuthorName(author.display_name);
    setAuthorType(author.author_type);
    setAuthorBio(author.bio || "");
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  async function toggleAuthorActive(author: Author) {
    if (!supabase || !canManage) return;

    setBusy(true);
    setMessage("");

    const { error } = await supabase
      .from("authors")
      .update({ is_active: !author.is_active })
      .eq("id", author.id);

    setBusy(false);

    if (error) {
      setMessage("Author status পরিবর্তন হয়নি: " + error.message);
      return;
    }

    setMessage(
      author.is_active
        ? "Author-কে নিষ্ক্রিয় করা হয়েছে।"
        : "Author আবার সক্রিয় করা হয়েছে।"
    );
    await load();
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
    setMessage(error ? error.message : "লগইন সফল।");
  }

  async function autoTranslateNews() {
    if (busy || !user) return;

    if (!title.trim()) {
      setMessage("প্রথমে বাংলা শিরোনাম লিখুন।");
      return;
    }

    if (!window.confirm(
      "শুধু প্রকাশযোগ্য ও অসংবেদনশীল তথ্য অনুবাদ করুন। বাংলা লেখা MyMemory translation service-এ পাঠানো হবে। Continue?"
    )) return;

    setBusy(true);
    setMessage("English translation চলছে...");

    try {
      if (!titleEn.trim()) {
        const translatedTitle =
          await translateToEnglish(title);

        setTitleEn(translatedTitle);
      }

      if (excerpt.trim() && !excerptEn.trim()) {
        const translatedExcerpt =
          await translateToEnglish(excerpt);

        setExcerptEn(translatedExcerpt);
      }

      if (body.trim() && !bodyEn.trim()) {
        setMessage("Full article translation: 0%");

        const translatedBody =
          await translateToEnglish(
            body,
            (percent) => {
              setMessage(
                `Full article translation: ${percent}%`
              );
            }
          );

        setBodyEn(translatedBody);
      }

      setMessage(
        "Headline, Excerpt এবং Article Translation সম্পন্ন। প্রকাশের আগে যাচাই করুন।"
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Translation failed."
      );
    } finally {
      setBusy(false);
    }
  }

  // Create or update news
  async function createStory(e: FormEvent) {
    e.preventDefault();

    if (!supabase || !user || busy) return;

    if (editingId && (!editingStory || !canEditStory(editingStory))) {
      setMessage("সংবাদ Edit করার অনুমতি নেই।");
      return;
    }

    if (imageFile && !canUploadImage) {
      setMessage("ছবি Upload করার অনুমতি নেই।");
      return;
    }

    if (!title.trim() || !body.trim()) {
      setMessage("বাংলা শিরোনাম ও বিস্তারিত সংবাদ পূরণ করুন।");
      return;
    }

    const normalizedSponsorUrl = sponsorUrl.trim() ? safeHttpsUrl(sponsorUrl) : null;
    if (isAdmin && sponsored && (!sponsorName.trim() || sponsorName.trim().length > 120 ||
      (sponsorUrl.trim() && !normalizedSponsorUrl))) {
      setMessage("স্পনসরের নাম ও সঠিক HTTPS URL (যদি দেওয়া হয়) প্রয়োজন।");
      return;
    }
    if (isAdmin && editingStory?.is_sponsored && editingStory.status === "published" && !sponsored) {
      setMessage("প্রকাশিত sponsored article-এর label পরিবর্তনের আগে Unpublish করুন।");
      return;
    }
    if (isAdmin && editingStory?.status === "published" && !editingStory.is_sponsored && sponsored &&
      !window.confirm("এটি কি সত্যিই অর্থপ্রদত্ত কনটেন্ট? প্রকাশিত সংবাদের sponsorship label পরিবর্তন হবে।")) return;
    if (isAdmin && editingStory?.is_sponsored && !sponsored &&
      !window.confirm("শুধু ভুল করে দেওয়া sponsorship label সরান। প্রকৃত sponsored content স্বাধীন সংবাদ হিসেবে প্রকাশ করবেন না।")) return;
    const sponsorFields = isAdmin ? {
      is_sponsored: sponsored,
      sponsor_name: sponsored ? sponsorName.trim() : null,
      sponsor_url: sponsored ? normalizedSponsorUrl : null,
    } : {};

    // Validate the selected publication author before either INSERT or UPDATE.
    const selectedAuthor = authors.find(
      (author) => author.id === bylineAuthorId && author.is_active &&
      (!journalistApproved || author.id === journalistPermission?.author_id)
    );

    if (!selectedAuthor) {
      setMessage("অনুগ্রহ করে একজন সক্রিয় Author নির্বাচন করুন।");
      return;
    }

    setBusy(true);
    setMessage("");

    let uploaded: { url: string; path: string } | null = null;

    try {
      if (imageFile) {
        uploaded = await uploadImage();

        if (!uploaded) {
          throw new Error("ছবির URL পাওয়া যায়নি।");
        }
      }

      if (editingId) {
        // Update existing news
        const { error } = await supabase
          .from("stories")
          .update({
            title_bn: title.trim(),
            // These database columns are NOT NULL, so send empty strings
            // when the optional fields are left blank.
            title_en: titleEn.trim() || "",
            excerpt_en: excerptEn.trim() || "",
            body_en: bodyEn.trim() || "",
            excerpt_bn: excerpt.trim() || "",
            body_bn: body.trim(),
            category,
            is_breaking: isJournalist ? (editingStory?.is_breaking ?? false) : sponsored ? false : breaking,
            ...sponsorFields,
            image_url: uploaded?.url || existingImageUrl,
            byline_author_id: selectedAuthor.id,
          })
          .eq("id", editingId);

        if (error) {
          if (uploaded) {
            await supabase.storage
              .from("news-images")
              .remove([uploaded.path]);
          }

          throw new Error("সংবাদ Update হয়নি: " + error.message);
        }

        setMessage("সংবাদ সফলভাবে Update হয়েছে।");
        resetEditor();
        await load();
      } else {
        // Create new news
        const slug = "news-" + Date.now().toString();

        const status = isAdmin && sponsored ? "draft" :
          canPublish ? "published" : "pending";

        const { error } = await supabase
          .from("stories")
          .insert({
            slug,
            title_bn: title.trim(),
            // Optional fields use empty strings instead of NULL.
            title_en: titleEn.trim() || "",
            excerpt_en: excerptEn.trim() || "",
            body_en: bodyEn.trim() || "",
            excerpt_bn: excerpt.trim() || "",
            body_bn: body.trim(),
            category,
            status,
            is_breaking: isJournalist ? (editingStory?.is_breaking ?? false) : sponsored ? false : breaking,
            ...sponsorFields,
            image_url: uploaded?.url || null,
            author_id: user.id,
            byline_author_id: selectedAuthor.id,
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

        resetEditor();

        setMessage(
          status === "published"
            ? "সংবাদ ও ছবি সফলভাবে প্রকাশিত হয়েছে।"
            : status === "draft"
            ? "Sponsored Content draft হিসেবে সংরক্ষিত হয়েছে। যাচাই করে পরে Publish করুন।"
            : "সংবাদ সম্পাদকের অনুমোদনের জন্য জমা হয়েছে।"
        );

        await load();
      }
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

  // Load news into editor
  function editStory(story: Story) {
    if (!canEditStory(story)) {
      setMessage("সংবাদ Edit করার অনুমতি নেই।");
      return;
    }

    setEditingId(story.id);
    setTitle(story.title_bn);
    setTitleEn(story.title_en || "");
    setExcerptEn(story.excerpt_en || "");
    setBodyEn(story.body_en || "");
    setExcerpt(story.excerpt_bn || "");
    setBody(story.body_bn || "");
    setCategory(story.category);
    setBreaking(story.is_breaking && !story.is_sponsored);
    setSponsored(story.is_sponsored);
    setSponsorName(story.sponsor_name || "");
    setSponsorUrl(story.sponsor_url || "");
    setBylineAuthorId(story.byline_author_id || "");
    setImageFile(null);
    setExistingImageUrl(story.image_url);
    setImagePreview(story.image_url || "");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setMessage("সংবাদ Edit করার জন্য লোড হয়েছে।");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Toggle breaking news
  async function toggleBreaking(story: Story) {
    if (!supabase || !canManage) return;

    if (story.is_sponsored) {
      setMessage("Sponsored Content Breaking News হিসেবে ব্যবহার করা যাবে না।");
      return;
    }
    const nextValue = !story.is_breaking;

    setBusy(true);
    setMessage("");

    const { error } = await supabase
      .from("stories")
      .update({ is_breaking: nextValue })
      .eq("id", story.id);

    setBusy(false);

    if (error) {
      setMessage("Breaking Status Update হয়নি: " + error.message);
      return;
    }

    setMessage(
      nextValue
        ? "সংবাদটি Breaking News হিসেবে যুক্ত হয়েছে।"
        : "সংবাদটি Breaking News থেকে সরানো হয়েছে।"
    );

    await load();
  }

  // Delete news
  async function deleteStory(story: Story) {
    if (!supabase || !canManage) return;

    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে "${story.title_bn}" সংবাদটি Delete করতে চান? এই কাজটি ফিরিয়ে নেওয়া যাবে না।`
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    const { error } = await supabase
      .from("stories")
      .delete()
      .eq("id", story.id);

    setBusy(false);

    if (error) {
      setMessage("সংবাদ Delete হয়নি: " + error.message);
      return;
    }

    if (editingId === story.id) {
      resetEditor();
    }

    setMessage("সংবাদ সফলভাবে Delete হয়েছে।");
    await load();
  }

  // Change publication status
  async function changeStatus(
    id: string,
    status: "published" | "rejected" | "draft"
  ) {
    if (!supabase || !canManage || !user) return;

    const target = stories.find(story => story.id === id);
    if (target?.is_sponsored && status === "published" && !isAdmin) {
      setMessage("Sponsored Content প্রকাশের জন্য Admin অনুমতি প্রয়োজন।");
      return;
    }
    const action = status === "published" ? "Publish" : status === "draft" ? "Unpublish" : "Reject";

    if (!window.confirm(`Are you sure you want to ${action} this article?`)) {
      return;
    }

    setBusy(true);
    setMessage("");

    const { error } = await supabase
      .from("stories")
      .update({
        status,
        editor_id: user.id,
        published_at:
          status === "published"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", id);

    setBusy(false);

    if (error) {
      setMessage("Status update failed: " + error.message);
      return;
    }

    setMessage(
      status === "published"
        ? "Article published successfully."
        : status === "draft" ? "Article unpublished successfully." : "Article rejected successfully."
    );

    await load();
  }

  // Logout
  async function logout() {
    await supabase?.auth.signOut();

    resetEditor();
    setProfile(null);
    setStories([]);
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
        <div className="eyebrow">NEWSBLOOM BD CMS</div>
        <h1>অ্যাডমিন / সাংবাদিক লগইন</h1>
        <p>অনুমোদিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন।</p>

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

        <p style={{ marginTop: "16px" }}>
          <a
            href="/auth/forgot-password"
            style={{ textDecoration: "underline" }}
          >
            পাসওয়ার্ড ভুলে গেছেন?
          </a>
        </p>

        {message && <p className="cmsMessage">{message}</p>}
      </main>
    );
  }

  // Live preview
  const previewTitle = title || "আপনার সংবাদের শিরোনাম এখানে";
  const previewExcerpt =
    excerpt || "সংবাদের সংক্ষিপ্ত বিবরণ এখানে দেখা যাবে।";
  const previewBody =
    body || "আপনার বিস্তারিত সংবাদ এখানে দেখা যাবে।";

  const trafficTotal = trafficDays.reduce(
    (sum, day) => sum + (Number(day.views) || 0),
    0
  );

  const averageTraffic = trafficDays.length
    ? trafficTotal / trafficDays.length
    : 0;

  const peakTrafficDay = trafficDays.reduce<TrafficDay | null>(
    (best, day) =>
      !best || Number(day.views) > Number(best.views)
        ? day
        : best,
    null
  );

  const trafficMax = Math.max(
    1,
    ...trafficDays.map(day => Number(day.views) || 0)
  );

  const trafficChartPoints = trafficDays.map((day, index) => {
    const x = trafficDays.length <= 1
      ? 24
      : 24 + (index / (trafficDays.length - 1)) * 852;

    const y = 220 - (
      (Number(day.views) || 0) / trafficMax
    ) * 190;

    return `${x},${y}`;
  }).join(" ");



  return (
    <main className="wrap section adminPage">

      {/* DASHBOARD HEADER */}

      <div className="cmsTop">
        <div>
          <div className="eyebrow">
            NEWSBLOOM BD CONTENT MANAGEMENT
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
        <p className="cmsMessage" role="status">
          {message}
        </p>
      )}

      {isJournalist && (
        <p className="cmsMessage" role="status">
          {journalistApproved
            ? "Direct Publishing সক্রিয় — আপনি নিজের সংবাদ প্রকাশ ও সম্পাদনা করতে পারবেন।"
            : "Direct Publishing সক্রিয় নয় — Admin-এর অনুমোদন প্রয়োজন।"}
        </p>
      )}

      {/* TWO COLUMN EDITOR */}

      <div className="cmsEditorLayout">

        {/* LEFT: EDITOR */}

        <section className="cmsPanel cmsEditorColumn">

          <div className="cmsEditorHeading">
            <div>
              <h2>
                {editingId ? "সংবাদ Edit করুন" : "নতুন সংবাদ তৈরি করুন"}
              </h2>

              <small>
                {editingId
                  ? "পুরোনো সংবাদের তথ্য পরিবর্তন করুন"
                  : "সংবাদ লিখুন ও প্রয়োজনীয় তথ্য যুক্ত করুন"}
              </small>
            </div>

            <span className="cmsLiveBadge">
              {editingId ? "EDIT MODE" : "EDITOR"}
            </span>
          </div>

          <form className="cmsForm" onSubmit={createStory}>

            <label>
              বাংলা শিরোনাম
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="সংবাদের বাংলা শিরোনাম লিখুন"
              />
            </label>

            <button
              type="button"
              className="nb-auto-translate"
              disabled={busy}
              onClick={autoTranslateNews}
            >
              Auto Translate to English (Free)
            </button>

            <label>
              English headline (ঐচ্ছিক)
              <input
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Enter English headline"
              />
            </label>

            <label>
              English excerpt (Optional)
              <textarea
                value={excerptEn}
                onChange={(e) => setExcerptEn(e.target.value)}
                placeholder="Enter English news summary"
                rows={3}
              />
            </label>

            <label>
              English article (Optional)
              <textarea
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                placeholder="Enter full English article"
                rows={10}
              />
            </label>

            <label>
              বিভাগ
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {cats
                  .filter(
                    (c) =>
                      !["agriculture", "fisheries", "livestock"].includes(c[1])
                  )
                  .map((c) => (
                    <option value={c[1]} key={c[1]}>
                      {c[0]}
                    </option>
                  ))}

                <optgroup label="কৃষি ও গ্রামীণ অর্থনীতি">
                  {cats
                    .filter((c) =>
                      ["agriculture", "fisheries", "livestock"].includes(c[1])
                    )
                    .map((c) => (
                      <option value={c[1]} key={c[1]}>
                        {c[0]}
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>

            <label>
              প্রতিবেদক / Byline
              <select
                value={bylineAuthorId}
                disabled={journalistApproved}
                onChange={(e) => setBylineAuthorId(e.target.value)}
                required
              >
                <option value="">Author নির্বাচন করুন</option>
                {authors
                  .filter((author) => author.is_active)
                  .map((author) => (
                    <option value={author.id} key={author.id}>
                      {author.display_name}
                    </option>
                  ))}
              </select>
              {canManage && (
                <small>
                  নতুন Reporter বা Desk যুক্ত করতে নিচের Author Management
                  অংশ ব্যবহার করুন।
                </small>
              )}
            </label>

            <label>
              সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)
              <textarea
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
              <p>সংবাদের প্রধান ছবি নির্বাচন করুন।</p>

              {canUploadImage ? (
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

                  <small>JPG, PNG, WEBP · সর্বোচ্চ 10 MB</small>

                  {imagePreview && (
                    <div className="cmsImagePreview">
                      <img
                        src={imagePreview}
                        alt="News preview"
                      />

                      <div>
                        <b>
                          {imageFile?.name ||
                            (existingImageUrl ? "বর্তমান ছবি" : "")}
                        </b>

                        {imageFile && (
                          <small>
                            {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
                          </small>
                        )}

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

            {isAdmin ? (
              <div className="nb-sponsor-editor">
                <h3>Sponsored Content</h3>
                <label className="checkLabel">
                  <input type="checkbox" checked={sponsored}
                    disabled={busy || !!(editingStory?.is_sponsored && editingStory.status === "published")}
                    onChange={e => { setSponsored(e.target.checked); if (e.target.checked) setBreaking(false); }} />
                  অর্থপ্রদত্ত Sponsored Content হিসেবে চিহ্নিত করুন
                </label>
                {sponsored && <>
                  <label>স্পনসরের নাম<input required maxLength={120} value={sponsorName}
                    onChange={e => setSponsorName(e.target.value)} /></label>
                  <label>স্পনসরের Website (ঐচ্ছিক)<input type="url" maxLength={2048}
                    placeholder="https://..." value={sponsorUrl} onChange={e => setSponsorUrl(e.target.value)} /></label>
                  <small>স্পনসরের পরিচয় পাঠকদের দেখানো হবে। নতুন Sponsored Content প্রথমে Draft হিসেবে সংরক্ষণ হবে; শুধু Admin প্রকাশ করতে পারবেন।</small>
                </>}
              </div>
            ) : sponsored && <SponsorDisclosure sponsored sponsorName={sponsorName} language="bn" />}

            <label className="checkLabel">
              <input
                type="checkbox"
                checked={breaking && !sponsored}
                disabled={sponsored || !canManage}
                onChange={(e) => setBreaking(e.target.checked)}
              />
              Breaking News হিসেবে চিহ্নিত করুন
            </label>

            <div className="cmsEditorActions">
              <button disabled={busy}>
                {busy
                  ? "সংরক্ষণ হচ্ছে..."
                  : editingId
                  ? "পরিবর্তন Save করুন"
                  : sponsored && isAdmin
                  ? "Sponsored Draft সংরক্ষণ করুন"
                  : canPublish
                  ? "সংবাদ প্রকাশ করুন"
                  : "সম্পাদকের কাছে জমা দিন"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="secondaryBtn"
                  disabled={busy}
                  onClick={resetEditor}
                >
                  Edit বাতিল করুন
                </button>
              )}
            </div>

          </form>
        </section>

        {/* RIGHT: LIVE PREVIEW */}

        <aside className="cmsLivePreview">

          <div className="cmsPreviewHeader">
            <div>
              <span>LIVE PREVIEW</span>
              <h2>সংবাদের প্রিভিউ</h2>
            </div>

            <span className="cmsLiveDot">● LIVE</span>
          </div>

          <div className="cmsPreviewPage">

            <div className="cmsPreviewBrand">
              <b>NEWSBLOOM BD</b>
              <small>SEE BEYOND THE HEADLINES</small>
            </div>

            <div className="cmsPreviewCategory">
              {categoryLabel(category)}
            </div>

            <SponsorDisclosure sponsored={sponsored} sponsorName={sponsorName} language="bn" />

            {breaking && !sponsored && (
              <div className="cmsPreviewBreaking">
                BREAKING NEWS
              </div>
            )}

            <h1>{previewTitle}</h1>

            {titleEn && (
              <p className="cmsPreviewEnglish">{titleEn}</p>
            )}

            <div className="cmsPreviewMeta">
              প্রকাশিত: {formatDate(null)} · প্রতিবেদক:{" "}
              {authors.find((author) => author.id === bylineAuthorId)?.display_name ||
                "নির্বাচিত নয়"}
            </div>

            {imagePreview ? (
              <img
                className="cmsPreviewImage"
                src={imagePreview}
                alt={previewTitle}
              />
            ) : (
              <div className="cmsPreviewImagePlaceholder">
                <span>NEWSBLOOM BD</span>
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
              NEWSBLOOM BD · SEE BEYOND THE HEADLINES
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

        <div className="cmsManagementHeader">
          <div>
            <h2>সংবাদ ব্যবস্থাপনা</h2>
            <p>
              সর্বশেষ {stories.length} টি সংবাদ · Sponsored {stories.filter(story => story.is_sponsored).length} টি
            </p>
          </div>
          <select aria-label="সংবাদের ধরন" value={newsFilter}
            onChange={e => setNewsFilter(e.target.value as typeof newsFilter)}>
            <option value="all">সব কনটেন্ট</option>
            <option value="editorial">Editorial News</option>
            <option value="sponsored">Sponsored Content</option>
          </select>
        </div>

        {filteredStories.length === 0 ? (
          <p>এখনো কোনো সংবাদ পাওয়া যায়নি।</p>
        ) : (
          <div className="cmsStories">

            {filteredStories.map((story) => (
              <div className="cmsStory" key={story.id}>

                <div className="cmsStoryInfo">
                  <b>{story.title_bn}</b>

                  <small>
                    {categoryLabel(story.category)} ·{" "}
                    {authors.find((author) => author.id === story.byline_author_id)?.display_name ||
                      "Author নির্ধারিত নয়"} ·{" "}
                    {story.status} ·{" "}
                    {formatDate(story.created_at)}
                  </small>

                  <div className="cmsStoryBadges">
                    <SponsoredBadge sponsored={story.is_sponsored} language="bn" />
                    {story.is_sponsored && <small>স্পনসর: {story.sponsor_name}</small>}
                    {story.status === "draft" && <span className="cmsStatusPending">Draft</span>}
                    {story.status === "published" && (
                      <span className="cmsStatusPublished">
                        Published
                      </span>
                    )}

                    {story.status === "pending" && (
                      <span className="cmsStatusPending">
                        Pending
                      </span>
                    )}

                    {story.status === "rejected" && (
                      <span className="cmsStatusRejected">
                        Rejected
                      </span>
                    )}

                    {story.is_breaking && (
                      <span className="cmsStatusBreaking">
                        BREAKING
                      </span>
                    )}
                  </div>
                </div>

                {!canManage && canEditStory(story) && (
                  <div className="cmsStoryActions">
                    <button
                      type="button"
                      className="cmsEditBtn"
                      disabled={busy}
                      onClick={() => editStory(story)}
                    >
                      Edit
                    </button>
                  </div>
                )}

                {canManage && (
                  <div className="cmsStoryActions">

                    <button
                      type="button"
                      className="cmsEditBtn"
                      disabled={busy}
                      onClick={() => editStory(story)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className={
                        story.is_breaking
                          ? "cmsBreakingOnBtn"
                          : "cmsBreakingOffBtn"
                      }
                      disabled={busy || story.status !== "published" || story.is_sponsored}
                      onClick={() => toggleBreaking(story)}
                      title={
                        story.status !== "published"
                          ? "প্রকাশিত সংবাদে এই অপশন ব্যবহার করা যাবে"
                          : ""
                      }
                    >
                      {story.is_breaking
                        ? "Breaking OFF"
                        : "Breaking ON"}
                    </button>

                    <button
                      type="button"
                      className="cmsDeleteBtn"
                      disabled={busy}
                      onClick={() => deleteStory(story)}
                    >
                      Delete
                    </button>

                    {story.is_sponsored && story.status === "published" && isAdmin && (
                      <button type="button" className="secondaryBtn" disabled={busy}
                        onClick={() => changeStatus(story.id, "draft")}>Unpublish</button>
                    )}

                    {(story.status === "pending" || story.status === "draft") && (
                      <>
                        <button
                          type="button"
                          disabled={busy || (story.is_sponsored && !isAdmin)}
                          onClick={() =>
                            changeStatus(story.id, "published")
                          }
                        >
                          Publish
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          className="cmsDeleteBtn"
                          onClick={() =>
                            changeStatus(story.id, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                )}

              </div>
            ))}

          </div>
        )}
      </section>




      {/* EDITORIAL AUDIT LOG */}
      {profile?.role === "admin" && <UserRoleManagement />}
      {profile?.role === "admin" && <EditorialAuditLog />}
      {profile?.role === "admin" && <AdvertisementManagement key={user.id} />}

      {/* ADMIN ANALYTICS */}

      {canManage && analytics && (
        <section className="cmsPanel cmsAnalytics">
          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · PERFORMANCE</span>
              <h2>Article Analytics</h2>
              <small>সংবাদ পাঠকসংখ্যার পরিসংখ্যান</small>
            </div>
            <span className="cmsLiveBadge">LIVE DATA</span>
          </div>

          <div className="cmsAnalyticsGrid">
            {[
              ["Total Views", analytics.total_views],
              ["Today", analytics.today_views],
              ["Last 7 Days", analytics.week_views],
              ["Last 30 Days", analytics.month_views],
            ].map(([label, value]) => (
              <div className="cmsAnalyticsCard" key={String(label)}>
                <span>{label}</span>
                <strong>
                  {Number(value).toLocaleString("en-US")}
                </strong>
              </div>
            ))}
          </div>

          <div className="cmsAnalyticsRanking">
            <h3>Top 10 Most Read Articles</h3>

            {analytics.top_articles.length === 0 ? (
              <p>এখনো কোনো Article View পাওয়া যায়নি।</p>
            ) : (
              analytics.top_articles.map((article, index) => (
                <div className="cmsAnalyticsRow" key={article.slug}>
                  <span className="cmsAnalyticsRank">
                    {index + 1}
                  </span>
                  <div className="cmsAnalyticsArticle">
                    <strong>{article.title_bn}</strong>
                    {article.title_en && (
                      <small>{article.title_en}</small>
                    )}
                  </div>
                  <strong className="cmsAnalyticsViews">
                    {Number(article.views).toLocaleString("en-US")} views
                  </strong>
                </div>
              ))
            )}
          </div>

          <small className="cmsAnalyticsNote">
            Views are calculated from stored daily article records.
            Time periods use UTC dates.
          </small>
        </section>
      )}


      {/* TRENDING NEWS INTELLIGENCE */}

      {canManage && analytics && (
        <section className="cmsPanel cmsAnalytics cmsTrending">
          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · NEWSROOM INTELLIGENCE</span>
              <h2>Trending News</h2>
              <small>গত ৭ দিন বনাম তার আগের ৭ দিনের তুলনা</small>
            </div>
            <span className="cmsLiveBadge">TRENDING</span>
          </div>

          {trendingArticles.length === 0 ? (
            <p>এখনো Trending News নির্ধারণের মতো পর্যাপ্ত View নেই।</p>
          ) : (
            trendingArticles.map((article, index) => (
              <div className="cmsAnalyticsRow" key={article.slug}>
                <span className="cmsAnalyticsRank">
                  {index + 1}
                </span>

                <div className="cmsAnalyticsArticle">
                  <strong>{article.title_bn}</strong>
                  <small>
                    Last 7 days: {Number(article.recent_views).toLocaleString("en-US")}
                    {" · "}
                    Previous 7 days: {Number(article.previous_views).toLocaleString("en-US")}
                  </small>
                </div>

                <strong className="cmsAnalyticsViews">
                  {article.growth_pct === null
                    ? "NEW"
                    : `${article.growth_pct > 0 ? "+" : ""}${Number(article.growth_pct).toFixed(1)}%`}
                </strong>
              </div>
            ))
          )}

          <small className="cmsAnalyticsNote">
            Ranking is based on recent views. Growth compares consecutive
            seven-day periods. Zero previous views are marked NEW.
          </small>
        </section>
      )}


      {/* CATEGORY PERFORMANCE ANALYTICS */}

      {canManage && (
        <section className="cmsPanel cmsAnalytics cmsCategoryAnalytics">
          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · CONTENT PERFORMANCE</span>
              <h2>Category-wise Performance</h2>
              <small>গত ৩০ দিনের বিভাগভিত্তিক পাঠকসংখ্যা</small>
            </div>
            <span className="cmsLiveBadge">TOP CATEGORIES</span>
          </div>

          {categoryPerformance.length === 0 ? (
            <p>এখনো কোনো বিভাগের View Data পাওয়া যায়নি।</p>
          ) : (
            categoryPerformance.map((item, index) => {
              const views = Number(item.total_views) || 0;
              const articles = Number(item.article_count) || 0;
              const share = Math.min(
                100,
                Math.max(0, Number(item.share_pct) || 0)
              );

              const categoryName =
                categoryNames[item.category?.toLowerCase()] ||
                item.category;

              return (
                <div className="cmsCategoryRow" key={item.category}>
                  <span className="cmsAnalyticsRank">
                    {index + 1}
                  </span>

                  <div className="cmsCategoryInfo">
                    <div className="cmsCategoryTitle">
                      <strong>{categoryName}</strong>
                      <small>
                        {articles.toLocaleString("en-US")} articles
                        {" · "}
                        {views.toLocaleString("en-US")} views
                      </small>
                    </div>

                    <div
                      className="cmsCategoryBar"
                      role="progressbar"
                      aria-valuenow={share}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${categoryName} traffic share`}
                    >
                      <span style={{ width: `${share}%` }} />
                    </div>
                  </div>

                  <strong className="cmsCategoryPercentage">
                    {share.toFixed(1)}%
                  </strong>
                </div>
              );
            })
          )}

          <small className="cmsAnalyticsNote">
            Traffic share is calculated from recorded article views
            during the last 30 calendar days.
          </small>
        </section>
      )}


      {/* TRAFFIC GROWTH ANALYTICS */}

      {canManage && (
        <section className="cmsPanel cmsAnalytics cmsTrafficPanel">
          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · TRAFFIC INTELLIGENCE</span>
              <h2>Traffic Growth Analytics</h2>
              <small>গত ৩০ দিনের দৈনিক Article Views</small>
            </div>
            <span className="cmsLiveBadge">LAST 30 DAYS</span>
          </div>

          <div className="cmsAnalyticsGrid">
            <div className="cmsAnalyticsCard">
              <span>Total Views</span>
              <strong>
                {trafficTotal.toLocaleString("en-US")}
              </strong>
            </div>

            <div className="cmsAnalyticsCard">
              <span>Average Daily Views</span>
              <strong>
                {averageTraffic.toFixed(1)}
              </strong>
            </div>

            <div className="cmsAnalyticsCard">
              <span>Peak Daily Views</span>
              <strong>
                {Math.max(
                  0,
                  ...trafficDays.map(day => Number(day.views) || 0)
                ).toLocaleString("en-US")}
              </strong>
            </div>

            <div className="cmsAnalyticsCard">
              <span>Days Recorded</span>
              <strong>{trafficDays.length}</strong>
            </div>
          </div>

          <div className="cmsTrafficChart">
            <h3>Daily Traffic Trend</h3>

            {trafficDays.length === 0 ? (
              <p>Traffic data এখনো পাওয়া যায়নি।</p>
            ) : (
              <>
                <div className="cmsTrafficSvgWrap">
                  <svg
                    viewBox="0 0 900 250"
                    role="img"
                    aria-label="Daily article views over the last 30 days"
                    preserveAspectRatio="none"
                  >
                    {[30, 90, 150, 220].map(y => (
                      <line
                        key={y}
                        x1="24"
                        y1={y}
                        x2="876"
                        y2={y}
                        stroke="#e6ece8"
                        strokeWidth="1"
                      />
                    ))}

                    <polyline
                      points={trafficChartPoints}
                      fill="none"
                      stroke="#176044"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div className="cmsTrafficLabels">
                  {trafficDays
                    .filter((_, index) =>
                      index === 0 ||
                      index === 7 ||
                      index === 14 ||
                      index === 21 ||
                      index === trafficDays.length - 1
                    )
                    .map(day => (
                      <span key={day.date}>
                        {new Date(
                          day.date + "T00:00:00Z"
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          timeZone: "UTC"
                        })}
                      </span>
                    ))}
                </div>
              </>
            )}
          </div>

          <div className="cmsTrafficPeak">
            <strong>Peak Traffic Day:</strong>{" "}
            {peakTrafficDay && Number(peakTrafficDay.views) > 0
              ? `${peakTrafficDay.date} · ${Number(peakTrafficDay.views).toLocaleString("en-US")} views`
              : "No recorded views yet"}
          </div>

          <small className="cmsAnalyticsNote">
            Source: Supabase daily article view records.
            Zero-view dates are included. All dates use UTC.
          </small>
        </section>
      )}


      {/* AUTHOR PERFORMANCE ANALYTICS */}

      {canManage && (
        <section className="cmsPanel cmsAnalytics cmsAuthorAnalytics">
          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · NEWSROOM PERFORMANCE</span>
              <h2>Author Performance Analytics</h2>
              <small>গত ৩০ দিনের প্রতিবেদকভিত্তিক পারফরম্যান্স</small>
            </div>
            <span className="cmsLiveBadge">TOP 10 AUTHORS</span>
          </div>

          {authorPerformance.length === 0 ? (
            <p>
              এখনো Author Performance Data পাওয়া যায়নি।
              Published Article-এ Byline Author যুক্ত আছে কি না পরীক্ষা করুন।
            </p>
          ) : (
            <div className="cmsAuthorTableWrap">
              <table className="cmsAuthorTable">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Author</th>
                    <th>Articles</th>
                    <th>Total Views</th>
                    <th>Average Views</th>
                  </tr>
                </thead>

                <tbody>
                  {authorPerformance.map((author, index) => (
                    <tr key={author.author_id}>
                      <td>
                        <span className="cmsAnalyticsRank">
                          {index + 1}
                        </span>
                      </td>

                      <td>
                        <strong>{author.display_name}</strong>
                        <small className="cmsAuthorType">
                          {author.author_type}
                        </small>
                      </td>

                      <td>
                        {Number(author.article_count).toLocaleString("en-US")}
                      </td>

                      <td className="cmsAuthorTotalViews">
                        {Number(author.total_views).toLocaleString("en-US")}
                      </td>

                      <td>
                        {Number(author.avg_views).toLocaleString("en-US", {
                          maximumFractionDigits: 1
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <small className="cmsAnalyticsNote">
            Ranking is based on total article views during the last
            30 calendar days. Only published articles with assigned
            byline authors are included.
          </small>
        </section>
      )}


      {/* REFERRAL ANALYTICS DASHBOARD */}

      {canManage && (
        <section className="cmsPanel cmsAnalytics cmsReferralPanel">

          <div className="cmsAnalyticsHeading">
            <div>
              <span>NEWSBLOOM BD · AUDIENCE INTELLIGENCE</span>
              <h2>Referral Analytics Dashboard</h2>
              <small>
                গত ৩০ দিনের Traffic Source Analysis
              </small>
            </div>

            <span className="cmsLiveBadge">
              LAST 30 DAYS
            </span>
          </div>

          {referralAnalytics === null ? (
            <p role="status">
              Referral analytics data unavailable.
              Please refresh the dashboard.
            </p>
          ) : (
            <>
              <div className="cmsReferralCards">

                <div className="cmsReferralCard cmsReferralTotal">
                  <span>Total Referral Views</span>
                  <strong>
                    {Number(referralAnalytics.total_views || 0)
                      .toLocaleString("en-US")}
                  </strong>
                  <small>Last 30 days</small>
                </div>

                {referralAnalytics.sources.map(item => (
                  <div
                    className="cmsReferralCard"
                    key={item.source}
                  >
                    <span>
                      {referralSourceLabels[item.source] || item.source}
                    </span>

                    <strong>
                      {Number(item.views || 0)
                        .toLocaleString("en-US")}
                    </strong>

                    <small>
                      {Number(item.share_pct || 0).toFixed(1)}%
                      {" of total traffic"}
                    </small>
                  </div>
                ))}

              </div>

              <div className="cmsReferralBreakdown">
                <h3>Traffic Source Distribution</h3>

                {referralAnalytics.sources.map(item => {
                  const share = Math.min(
                    100,
                    Math.max(0, Number(item.share_pct) || 0)
                  );

                  return (
                    <div
                      className="cmsReferralSource"
                      key={item.source}
                    >
                      <div className="cmsReferralSourceHeader">
                        <strong>
                          {referralSourceLabels[item.source] || item.source}
                        </strong>

                        <span>
                          {Number(item.views || 0)
                            .toLocaleString("en-US")}
                          {" · "}
                          {share.toFixed(1)}%
                        </span>
                      </div>

                      <div
                        className="cmsReferralBar"
                        role="progressbar"
                        aria-valuenow={share}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${item.source} traffic share`}
                      >
                        <span style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="cmsReferralChart">
                <h3>Daily Referral Traffic</h3>

                {referralAnalytics.daily.length === 0 ? (
                  <p>No referral traffic records available.</p>
                ) : (
                  <>
                    <div className="cmsReferralSvgWrap">
                      <svg
                        viewBox="0 0 900 250"
                        role="img"
                        aria-label="Daily referral traffic over 30 days"
                        preserveAspectRatio="none"
                      >
                        {[30, 90, 150, 220].map(y => (
                          <line
                            key={y}
                            x1="24"
                            y1={y}
                            x2="876"
                            y2={y}
                            stroke="#e6ece8"
                            strokeWidth="1"
                          />
                        ))}

                        <polyline
                          points={(() => {
                            const days = referralAnalytics.daily;
                            const max = Math.max(
                              1,
                              ...days.map(d => Number(d.views) || 0)
                            );

                            return days.map((day, index) => {
                              const x = days.length <= 1
                                ? 24
                                : 24 + (index / (days.length - 1)) * 852;

                              const y = 220 -
                                ((Number(day.views) || 0) / max) * 190;

                              return `${x},${y}`;
                            }).join(" ");
                          })()}
                          fill="none"
                          stroke="#176044"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {referralAnalytics.daily.map((day, index) => {
                          const days = referralAnalytics.daily;
                          const max = Math.max(
                            1,
                            ...days.map(d => Number(d.views) || 0)
                          );

                          const x = days.length <= 1
                            ? 24
                            : 24 + (index / (days.length - 1)) * 852;

                          const y = 220 -
                            ((Number(day.views) || 0) / max) * 190;

                          return (
                            <circle
                              key={day.date}
                              cx={x}
                              cy={y}
                              r="3"
                              fill="#176044"
                            />
                          );
                        })}
                      </svg>
                    </div>

                    <div className="cmsReferralDateLabels">
                      {referralAnalytics.daily
                        .filter((_, index, days) =>
                          index === 0 ||
                          index === 7 ||
                          index === 14 ||
                          index === 21 ||
                          index === days.length - 1
                        )
                        .map(day => (
                          <span key={day.date}>
                            {new Date(
                              day.date + "T00:00:00Z"
                            ).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              timeZone: "UTC"
                            })}
                          </span>
                        ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          <small className="cmsAnalyticsNote">
            Source: Supabase story_referral_daily_views.
            Reporting period: last 30 calendar days (UTC).
            Sources are classified using UTM parameters
            and browser referrer information.
          </small>

        </section>
      )}

      {/* AUTHOR MANAGEMENT */}

      {canManage && (
        <section className="cmsPanel" style={{ marginTop: 28 }}>
          <div className="cmsManagementHeader">
            <div>
              <h2>Author Management</h2>
              <p>সংবাদে প্রদর্শিত প্রতিবেদক, সংবাদদাতা ও ডেস্কের নাম পরিচালনা করুন।</p>
            </div>
          </div>

          <form className="cmsForm" onSubmit={saveAuthor}>
            <label>
              Author / প্রতিবেদকের নাম
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="যেমন: মোঃ রহিম / NEWSBLOOM BD ডেস্ক"
              />
            </label>

            <label>
              Author Type
              <select
                value={authorType}
                onChange={(e) =>
                  setAuthorType(e.target.value as Author["author_type"])
                }
              >
                {AUTHOR_TYPES.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)
              <textarea
                rows={2}
                value={authorBio}
                onChange={(e) => setAuthorBio(e.target.value)}
                placeholder="প্রতিবেদকের সংক্ষিপ্ত পরিচিতি"
              />
            </label>

            <div className="cmsEditorActions">
              <button disabled={busy}>
                {busy
                  ? "সংরক্ষণ হচ্ছে..."
                  : editingAuthorId
                  ? "Author Update করুন"
                  : "নতুন Author যুক্ত করুন"}
              </button>

              {editingAuthorId && (
                <button
                  type="button"
                  className="secondaryBtn"
                  disabled={busy}
                  onClick={() => {
                    setEditingAuthorId(null);
                    setAuthorName("");
                    setAuthorBio("");
                    setAuthorType("reporter");
                  }}
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>

          <div className="cmsStories" style={{ marginTop: 20 }}>
            {authors.map((author) => (
              <div className="cmsStory" key={author.id}>
                <div className="cmsStoryInfo">
                  <b>{author.display_name}</b>
                  <small>
                    {AUTHOR_TYPES.find(([value]) => value === author.author_type)?.[1] ||
                      author.author_type}
                    {" · "}
                    {author.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </small>
                  {author.bio && <small>{author.bio}</small>}
                </div>

                <div className="cmsStoryActions">
                  <button
                    type="button"
                    className="cmsEditBtn"
                    disabled={busy}
                    onClick={() => editAuthor(author)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={
                      author.is_active
                        ? "cmsBreakingOffBtn"
                        : "cmsBreakingOnBtn"
                    }
                    disabled={busy}
                    onClick={() => toggleAuthorActive(author)}
                  >
                    {author.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TRANSLATION MANAGEMENT */}

      {canManage && (
        <section className="cmsPanel nb-translation-manager">

          <h2>News Translation Manager</h2>

          <p>
            বাংলা সংবাদ ইংরেজিতে অনুবাদ ও যাচাই করুন।
          </p>

          <div className="nb-translation-stats">

            <div>
              <strong>
                {stories.filter(s => s.status === "published").length}
              </strong>
              <span>Published News</span>
            </div>

            <div>
              <strong>
                {stories.filter(s =>
                  s.status === "published" &&
                  s.title_en?.trim() &&
                  (!s.excerpt_bn?.trim() || s.excerpt_en?.trim()) &&
                  (!s.body_bn?.trim() || s.body_en?.trim())
                ).length}
              </strong>
              <span>Translated</span>
            </div>

            <div>
              <strong>
                {stories.filter(s =>
                  s.status === "published" &&
                  (!s.title_en?.trim() ||
                  (s.excerpt_bn?.trim() && !s.excerpt_en?.trim()) ||
                  (s.body_bn?.trim() && !s.body_en?.trim()))
                ).length}
              </strong>
              <span>Translation Pending</span>
            </div>

          </div>

          <div className="cmsStories">

            {stories.filter(s =>
              s.status === "published" &&
              (!s.title_en?.trim() ||
              (s.excerpt_bn?.trim() && !s.excerpt_en?.trim()) ||
              (s.body_bn?.trim() && !s.body_en?.trim()))
            ).map(story => (

              <div className="cmsStory" key={story.id}>

                <div className="cmsStoryInfo">
                  <b>{story.title_bn}</b>

                  <small>
                    Title: {story.title_en?.trim() ? "Ready" : "Pending"}
                    {" | "}
                    Excerpt: {!story.excerpt_bn?.trim() || story.excerpt_en?.trim() ? "Ready" : "Pending"}
                    {" | "}
                    Body: {!story.body_bn?.trim() || story.body_en?.trim() ? "Ready" : "Pending"}
                  </small>
                </div>

                <button
                  type="button"
                  className="nb-translate-story"
                  disabled={busy}
                  onClick={() => editStory(story)}
                >
                  Translate
                </button>

              </div>

            ))}

          </div>

        </section>
      )}



    </main>
  );
}
