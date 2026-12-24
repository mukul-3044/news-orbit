export default function ArticleLoading() {
  return (
    <main
      className="article-page"
      aria-busy="true"
      aria-label="Loading article"
    >
      <style>{`
        @keyframes nbSkeletonPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
        .nb-loading-block {
          background: #e5e7eb;
          border-radius: 6px;
          animation: nbSkeletonPulse 1.3s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .nb-loading-block { animation: none; }
        }
      `}</style>

      <div style={{ padding: "20px 0" }}>
        <strong style={{ color: "#176044" }}>
          NEWSBLOOM BD
        </strong>
      </div>

      <div role="status" style={{ color: "#176044", marginBottom: 20 }}>
        সংবাদ লোড হচ্ছে · Loading article...
      </div>

      <div className="nb-loading-block"
        style={{ width: "20%", height: 22, marginBottom: 20 }} />

      {[95, 80, 55].map((width, index) => (
        <div key={index} className="nb-loading-block"
          style={{ width: `${width}%`, height: 30, marginBottom: 12 }} />
      ))}

      <div className="nb-loading-block"
        style={{ width: "45%", height: 16, margin: "24px 0" }} />

      <div className="nb-loading-block"
        style={{ width: "100%", aspectRatio: "16 / 9", marginBottom: 24 }} />

      {[100, 96, 90, 100, 75, 95, 85].map((width, index) => (
        <div key={index} className="nb-loading-block"
          style={{ width: `${width}%`, height: 15, marginBottom: 14 }} />
      ))}
    </main>
  );
}
