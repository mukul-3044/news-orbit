 "use client";
import { FormEvent, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Story = {id:string; title_bn:string; category:string; status:string; created_at:string; slug:string};
type Profile = {full_name:string; role:"admin"|"editor"|"journalist"};

const cats = [
 ["জাতীয়","national"],["আন্তর্জাতিক","world"],["কৃষি","agriculture"],
 ["মৎস্য","fisheries"],["প্রাণিসম্পদ","livestock"],["ব্যবসা-বাণিজ্য","business"],
 ["খেলাধুলা","sports"],["বিনোদন","entertainment"],["আবহাওয়া","weather"],["বিজ্ঞান ও প্রযুক্তি","technology"]
];

export default function AdminPage(){
 const supabase = getSupabase();
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [user,setUser]=useState<any>(null);
 const [profile,setProfile]=useState<Profile|null>(null);
 const [stories,setStories]=useState<Story[]>([]);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [title,setTitle]=useState("");
 const [titleEn,setTitleEn]=useState("");
 const [excerpt,setExcerpt]=useState("");
 const [body,setBody]=useState("");
 const [category,setCategory]=useState("national");
 const [breaking,setBreaking]=useState(false);

 async function load(){
   if(!supabase || !user) return;
   const {data:p}=await supabase.from("profiles").select("full_name,role").eq("id",user.id).single();
   if(p) setProfile(p as Profile);
   const {data,error}=await supabase.from("stories").select("id,title_bn,category,status,created_at,slug").order("created_at",{ascending:false}).limit(100);
   if(error) setMessage(error.message); else setStories((data||[]) as Story[]);
 }
 useEffect(()=>{ if(!supabase) return; supabase.auth.getSession().then(({data})=>setUser(data.session?.user||null)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,session)=>setUser(session?.user||null)); return ()=>subscription.unsubscribe();},[]);
 useEffect(()=>{load();},[user]);
 async function login(e:FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);setMessage("");const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);setMessage(error?error.message:"লগইন সফল।");}
 async function createStory(e:FormEvent){
  e.preventDefault();if(!supabase||!user)return;
  setBusy(true);setMessage("");
  const slug=title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString().slice(-5);
  const status=profile?.role==="admin"||profile?.role==="editor"?"published":"pending";
  const {error}=await supabase.from("stories").insert({slug,title_bn:title,title_en:titleEn,excerpt_bn:excerpt,body_bn:body,category,status,is_breaking:breaking,author_id:user.id,published_at:status==="published"?new Date().toISOString():null});
  setBusy(false);
  if(error){setMessage("সংবাদ জমা হয়নি: "+error.message);return;}
  setTitle("");setTitleEn("");setExcerpt("");setBody("");setBreaking(false);
  setMessage(status==="published"?"সংবাদ প্রকাশিত হয়েছে।":"সংবাদ সম্পাদকের অনুমোদনের জন্য জমা হয়েছে।");load();
 }
 async function changeStatus(id:string,status:"published"|"rejected"){
  if(!supabase)return;setBusy(true);
  const {error}=await supabase.from("stories").update({status,published_at:status==="published"?new Date().toISOString():null}).eq("id",id);
  setBusy(false);setMessage(error?error.message:"স্ট্যাটাস আপডেট হয়েছে।");load();
 }
 async function logout(){await supabase?.auth.signOut();setProfile(null);setStories([]);}
 if(!supabase) return <main className="wrap section adminPage"><div className="eyebrow">NEWS ORBIT CMS</div><h1>Supabase সংযোগ প্রয়োজন</h1><p>Vercel Project Settings → Environment Variables-এ NEXT_PUBLIC_SUPABASE_URL এবং NEXT_PUBLIC_SUPABASE_ANON_KEY যোগ করে Redeploy করুন।</p></main>;
 if(!user) return <main className="wrap section adminPage"><div className="eyebrow">NEWS ORBIT CMS</div><h1>অ্যাডমিন / সাংবাদিক লগইন</h1><p>অনুমোদিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন। নতুন ব্যবহারকারীর অ্যাকাউন্ট Supabase Authentication থেকে তৈরি করতে হবে।</p><form className="cmsForm" onSubmit={login}><label>ইমেইল<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label><label>পাসওয়ার্ড<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy}>{busy?"অপেক্ষা করুন...":"লগইন"}</button></form>{message&&<p className="cmsMessage">{message}</p>}</main>;
 return <main className="wrap section adminPage"><div className="cmsTop"><div><div className="eyebrow">NEWS ORBIT CONTENT MANAGEMENT</div><h1>নিউজরুম ড্যাশবোর্ড</h1><p>{user.email} · ভূমিকা: <b>{profile?.role||"লোড হচ্ছে"}</b></p></div><button className="secondaryBtn" onClick={logout}>লগআউট</button></div>
 {message&&<p className="cmsMessage">{message}</p>}
 <section className="cmsPanel"><h2>নতুন সংবাদ তৈরি করুন</h2><form className="cmsForm" onSubmit={createStory}>
 <label>বাংলা শিরোনাম<input required value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label>English headline<input value={titleEn} onChange={e=>setTitleEn(e.target.value)}/></label>
 <label>বিভাগ<select value={category} onChange={e=>setCategory(e.target.value)}>{cats.map(c=><option value={c[1]} key={c[1]}>{c[0]}</option>)}</select></label>
 <label>সংক্ষিপ্ত বিবরণ<textarea required rows={3} value={excerpt} onChange={e=>setExcerpt(e.target.value)}/></label>
 <label>বিস্তারিত সংবাদ<textarea required rows={8} value={body} onChange={e=>setBody(e.target.value)}/></label>
 <label className="checkLabel"><input type="checkbox" checked={breaking} onChange={e=>setBreaking(e.target.checked)}/> Breaking News হিসেবে চিহ্নিত করুন</label>
 <button disabled={busy}>{busy?"সংরক্ষণ হচ্ছে...":profile?.role==="admin"||profile?.role==="editor"?"সংবাদ প্রকাশ করুন":"সম্পাদকের কাছে জমা দিন"}</button>
 </form></section>
 <section className="cmsPanel"><h2>সংবাদ ব্যবস্থাপনা</h2>{stories.length===0?<p>এখনো কোনো সংবাদ পাওয়া যায়নি।</p>:<div className="cmsStories">{stories.map(s=><div className="cmsStory" key={s.id}><div><b>{s.title_bn}</b><small>{s.category} · {s.status} · {new Date(s.created_at).toLocaleDateString("bn-BD")}</small></div>{(profile?.role==="admin"||profile?.role==="editor")&&s.status!=="published"&&<button onClick={()=>changeStatus(s.id,"published")}>Publish</button>}</div>)}</div>}</section>
 </main>;
}
