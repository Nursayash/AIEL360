// Google Apps Script сілтемесін осы жерге қойыңыз (НҰСҚАУЛЫҚ.md қараңыз).
const SHEETS_URL = "https://script.google.com/macros/s/AKfycbwNfhW1Ifx1BE8j2tDyO-0bn7WmWgdJ91uE14Fd-qBmBQRUZpwG6KbqiLbqipkQNF2gqQ/exec";

const WHATSAPP_NUMBER = "77003810992";
const $ = (id) => document.getElementById(id);

/* Модульдер: шеңбердегі доғаны басқанда немесе сілтемемен келгенде ашылады */
document.querySelectorAll('a[href^="#modul-"]').forEach((a) =>
  a.addEventListener("click", () => { $(a.getAttribute("href").slice(1)).open = true; })
);
const target = location.hash && $(location.hash.slice(1));
if (target && target.tagName === "DETAILS") {
  target.open = true;
  target.scrollIntoView();
}

/* Телефондағы жабысқақ батырма: бас экран батырмасы, форма не төменгі бөлік көрінсе, жасырынады */
if ("IntersectionObserver" in window) {
  const seen = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    $("sticky").classList.toggle("on", seen.size === 0);
  });
  document.querySelectorAll(".hero .btn, #tirkelu, footer").forEach((el) => observer.observe(el));
}

/* Қазақстан нөмірі +7XXXXXXXXXX пішініне келеді; шетел нөмірі + белгісімен жазылады */
function normalizePhone(raw) {
  const text = raw.trim();
  if (/[^\d\s()+.-]/.test(text)) return null;
  let d = text.replace(/\D/g, "");
  if (text.startsWith("+") && !d.startsWith("7")) return /^[1-9]\d{9,14}$/.test(d) ? "+" + d : null;
  if (d.length === 10) d = "7" + d;
  if (d.length === 11 && d[0] === "8") d = "7" + d.slice(1);
  return /^7\d{10}$/.test(d) ? "+" + d : null;
}

function setError(id, message) {
  $(id + "-err").textContent = message;
  if (message) $(id).setAttribute("aria-invalid", "true");
  else $(id).removeAttribute("aria-invalid");
}

function showFail(message, data) {
  $("fail-text").textContent = message;
  const lines = ["AIEL 360 курсына тіркелгім келеді.", "Аты-жөнім: " + data.name, "Телефон: " + data.phone];
  if (data.city) lines.push("Қала: " + data.city);
  $("fail-link").href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  $("fail").hidden = false;
}

const form = $("form");
["name", "phone", "consent"].forEach((id) => $(id).addEventListener("input", () => setError(id, "")));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  if (button.disabled) return;
  $("fail").hidden = true;

  const data = {
    name: $("name").value.trim().replace(/\s+/g, " "),
    phone: normalizePhone($("phone").value),
    city: $("city").value.trim(),
    website: $("website").value,
  };
  setError("name", data.name.length < 2 ? "Аты-жөніңізді жазыңыз" : "");
  setError("phone", data.phone ? "" : "Нөмірді толық жазыңыз, мысалы +7 700 000 00 00");
  setError("consent", $("consent").checked ? "" : "Тіркелу үшін келісім белгісін қойыңыз");
  const invalid = form.querySelector("[aria-invalid=true]");
  if (invalid) {
    invalid.focus();
    return;
  }

  if (!SHEETS_URL) {
    showFail("Онлайн тіркелу әзірге қосылмаған. WhatsApp арқылы тіркеліңіз, деректеріңіз хабарламаға жазылып тұрады.", data);
    return;
  }

  button.disabled = true;
  button.textContent = "Жіберіліп жатыр…";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    // text/plain: Apps Script CORS preflight сұрауына жауап бермейді
    const response = await fetch(SHEETS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    const result = await response.json();
    if (result.ok !== true) throw new Error(result.error || "server");
    form.hidden = true;
    $("done").hidden = false;
    $("done").focus();
  } catch (error) {
    console.error(error);
    showFail("Өтінім жіберілмеді. Интернетті тексеріп, қайта басыңыз немесе WhatsApp арқылы тіркеліңіз.", data);
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    button.textContent = "Тіркелу";
  }
});
