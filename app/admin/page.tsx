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
  title_en: string | null;
  excerpt_bn: string | null;
  body_bn: string | null;
  category: string;
  image_url: string | null;
  status: string;
  slug: string;
  is_breaking: boolean;
  published_at: string | null;
  created_at: string;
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

const SELECT_FIELDS =
  "id,title_bn,title_en,excerpt_bn,body_bn,category,image_url,status,slug,is_breaking,published_at,created_at";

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

  const [stories, setStories] = useState<Story[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
