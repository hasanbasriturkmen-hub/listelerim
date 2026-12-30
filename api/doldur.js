// Keyfim'in "yenile" tuşu için aracı: tarayıcı api.anthropic.com'u doğrudan çağıramaz.
// Anahtar istekle gelir, burada saklanmaz ve yazılmaz.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const a = req.headers.authorization || "";
  if (!/^Bearer sk-ant-oat01-[\w-]{10,300}$/.test(a)) return res.status(401).end();
  try {
    const r = await fetch("https://api.anthropic.com/v1/claude_code/routines/trig_01BjUqrPrq6fY8dkpXZCYFJd/fire", {
      method: "POST",
      headers: { Authorization: a, "anthropic-version": "2023-06-01", "anthropic-beta": "experimental-cc-routine-2026-04-01" },
    });
    res.status(r.status).end();
  } catch {
    res.status(502).end();
  }
};
