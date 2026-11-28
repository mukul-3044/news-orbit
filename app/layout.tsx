import "./style.css";

export const metadata = {
  title: "NEWSBLOOM BD | See Beyond the Headlines",
  description:
    "NEWSBLOOM BD — বাংলাদেশের জাতীয়, আন্তর্জাতিক, কৃষি, মৎস্য, প্রাণিসম্পদ ও বিশ্বের সর্বশেষ সংবাদ।",
  icons: {
  icon: "/newsbloom-bd-favicon.png",
  shortcut: "/newsbloom-bd-favicon.png",
  apple: "/newsbloom-bd-favicon.png",
},
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
