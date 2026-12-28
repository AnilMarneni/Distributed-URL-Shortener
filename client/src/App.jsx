import { useEffect, useState } from "react";

export default function App() {
  const [url, setUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [statsCode, setStatsCode] = useState("");
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    fetch("/api/health").then((r) => r.json())
      .then((d) => setDemo(d.mode === "demo-in-memory")).catch(() => {});
  }, []);

  async function shorten(e) {
    e.preventDefault();
    setError(""); setResult(null);
    const res = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, alias: alias || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || `Request failed (${res.status})`);
    setResult(data); setStatsCode(data.code);
  }

  async function loadStats(e) {
    e.preventDefault();
    setStatsError(""); setStats(null);
    const res = await fetch(`/api/stats/${encodeURIComponent(statsCode.trim())}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setStatsError(data.error || `Request failed (${res.status})`);
    setStats(data);
  }

  return (
    <main className="wrap">
      <h1>Shortlink</h1>
      <p className="sub">Paste a long URL, get a short one. MERN stack: MongoDB, Express, React, Node.</p>
      {demo && <p className="demo">Demo mode: no database configured yet, links live in server memory and reset on restart. Set MONGODB_URI for persistent storage.</p>}

      <form onSubmit={shorten} className="card">
        <label>Long URL
          <input type="url" required placeholder="https://example.com/some/very/long/path"
            value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <label>Custom alias <span className="opt">(optional, 3–32 chars)</span>
          <input placeholder="my-link" value={alias} onChange={(e) => setAlias(e.target.value)} />
        </label>
        <button type="submit">Shorten</button>
        {error && <p className="err">{error}</p>}
        {result && (
          <p className="ok">Short URL:{" "}
            <a href={result.shortUrl} target="_blank" rel="noreferrer">{result.shortUrl}</a>{" "}
            <button type="button" className="ghost"
              onClick={() => navigator.clipboard.writeText(result.shortUrl)}>Copy</button>
          </p>
        )}
      </form>

      <form onSubmit={loadStats} className="card">
        <h2>Link stats</h2>
        <label>Short code
          <input placeholder="e.g. my-link" value={statsCode} onChange={(e) => setStatsCode(e.target.value)} />
        </label>
        <button type="submit">Check stats</button>
        {statsError && <p className="err">{statsError}</p>}
        {stats && (
          <ul className="stats">
            <li><b>Code:</b> {stats.code}</li>
            <li><b>Destination:</b> <a href={stats.longUrl}>{stats.longUrl}</a></li>
            <li><b>Clicks:</b> {stats.clicks}</li>
            <li><b>Created:</b> {new Date(stats.createdAt).toLocaleString()}</li>
          </ul>
        )}
      </form>
    </main>
  );
}
