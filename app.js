const S = window.SITE, $ = id => document.getElementById(id);
const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const fmt = (d,o) => d.toLocaleDateString("en-GB",o);
let notes = [];
try { notes = JSON.parse(localStorage.getItem("notes")) || []; } catch {}
const save = () => { try { localStorage.setItem("notes", JSON.stringify(notes)); } catch {} };

document.title = `${S.name} | Calendar`;
$("name").textContent = S.name;
$("role").textContent = S.title;
$("bio").textContent = S.bio;
$("place").textContent = S.location;
[...S.links, {label: S.email, url: "mailto:" + S.email}].forEach(l => {
  const a = document.createElement("a");
  a.href = l.url; a.textContent = l.label;
  $("links").append(a);
});

let selected = new Date(), view = new Date(selected.getFullYear(), selected.getMonth(), 1);
const eventsOn = k => [...S.events, ...notes].filter(e => e.date === k).sort((a,b) => (a.time||"").localeCompare(b.time||""));

function render() {
  $("month").textContent = fmt(view, {month:"long", year:"numeric"});
  $("days").replaceChildren();
  const offset = (view.getDay() + 6) % 7;
  for (let i = 0; i < 42; i++) {
    const d = new Date(view.getFullYear(), view.getMonth(), 1 - offset + i), k = key(d);
    const b = document.createElement("button");
    b.textContent = d.getDate();
    b.className = [d.getMonth() !== view.getMonth() && "out", k === key(new Date()) && "now", eventsOn(k).length && "has"].filter(Boolean).join(" ");
    b.setAttribute("aria-pressed", k === key(selected));
    b.setAttribute("aria-label", fmt(d, {dateStyle:"full"}));
    b.onclick = () => { selected = d; view = new Date(d.getFullYear(), d.getMonth(), 1); render(); };
    $("days").append(b);
  }
  $("picked").textContent = fmt(selected, {weekday:"long", day:"numeric", month:"long"});
  $("list").replaceChildren();
  const items = eventsOn(key(selected));
  if (!items.length) $("list").innerHTML = "<li>Nothing planned on this day.</li>";
  items.forEach(e => {
    const li = document.createElement("li"), t = document.createElement("b"), s = document.createElement("span");
    t.textContent = e.time || "All day"; s.textContent = e.title;
    li.append(t, s);
    if (notes.includes(e)) {
      const x = document.createElement("button");
      x.textContent = "Remove";
      x.onclick = () => { notes = notes.filter(n => n !== e); save(); render(); };
      li.append(x);
    }
    $("list").append(li);
  });
}
const move = n => { view = new Date(view.getFullYear(), view.getMonth() + n, 1); render(); };
$("prev").onclick = () => move(-1);
$("next").onclick = () => move(1);
$("today").onclick = () => { selected = new Date(); view = new Date(selected.getFullYear(), selected.getMonth(), 1); render(); };
$("add").onsubmit = e => {
  e.preventDefault();
  notes.push({date: key(selected), time: $("time").value, title: $("what").value.trim()});
  save(); e.target.reset(); render();
};
render();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
let prompter;
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
$("install").hidden = !!standalone;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompter = e; });
addEventListener("appinstalled", () => { $("install").hidden = true; $("help").hidden = true; });
$("install").onclick = async () => {
  if (prompter) { prompter.prompt(); await prompter.userChoice; prompter = null; return; }
  $("help").hidden = false;
  $("help").textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
    ? "On iPhone or iPad: tap Share, then Add to Home Screen."
    : "Open your browser menu and choose Install app or Add to Home screen.";
};
