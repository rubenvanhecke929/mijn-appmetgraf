const kaarten = JSON.parse(localStorage.getItem("kaarten")) ?? [
  { label: "📚 Studeren (u)", waarde: 0, doel: 6, kleur: "#8b9cf9" },
  { label: "🍽️ Calorieën", waarde: 0, doel: 2200, kleur: "#f5ad66" },
  { label: "💪 Eiwitten (g)", waarde: 0, doel: 140, kleur: "#e88bd0" },
  { label: "😴 Slaap (u)", waarde: 0, doel: 8, kleur: "#b59cf9" }
];
const taken = JSON.parse(localStorage.getItem("taken")) ?? [
  { naam: "Creatine nemen", klaar: false },
  { naam: "3 uur studeren", klaar: false },
  { naam: "Gymtraining", klaar: false },
  { naam: "6 uur studeren", klaar: false }
];
const examens = JSON.parse(localStorage.getItem("examens")) ?? [];
const runs = JSON.parse(localStorage.getItem("runs")) ?? [];
const gym = JSON.parse(localStorage.getItem("gym")) ?? {};
const stappen = JSON.parse(localStorage.getItem("stappen")) ?? {};

function bewaar() {
  localStorage.setItem("examens", JSON.stringify(examens));
  localStorage.setItem("runs", JSON.stringify(runs));
  localStorage.setItem("gym", JSON.stringify(gym));
  localStorage.setItem("stappen", JSON.stringify(stappen));
  localStorage.setItem("kaarten", JSON.stringify(kaarten));
  localStorage.setItem("taken", JSON.stringify(taken));
}

function balk(procent, kleur) {
  const breedte = Math.max(0, Math.min(100, procent || 0));
  return `<div class="balk"><div style="width:${breedte}%; background:${kleur}"></div></div>`;
}

// "21:31" of "1:05:00" wordt seconden
function seconden(tijd) {
  return tijd.split(":").map(Number).reduce((som, deel) => som * 60 + deel, 0);
}

function snelheid(km, sec) {
  return `${(km / sec * 3600).toFixed(1)} km/u`;
}

function maakInvoer(ouder, tekst, object, sleutel, type) {
  const label = document.createElement("label");
  label.innerText = tekst;
  const input = document.createElement("input");
  input.setAttribute("type", type);
  input.setAttribute("step", "any");
  input.value = object[sleutel];
  input.addEventListener("input", () => {
    object[sleutel] = type === "number" ? Number(input.value) : input.value;
    bewaar();
  });
  label.appendChild(input);
  ouder.appendChild(label);
}

function maakKaart(titel) {
  const kaart = document.createElement("div");
  kaart.classList.add("kaart");
  const zonderEmoji = titel.replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, "");
  kaart.innerHTML = `<div class="label">${zonderEmoji}</div>`;
  return kaart;
}

function statusKleur(procent) {
  if (procent >= 100) return "#22c55e"; // groen: doel gehaald
  if (procent >= 70) return "#facc15";  // geel: bijna
  if (procent >= 40) return "#fb923c";  // oranje: halverwege
  return "#ef4444";                     // rood: te weinig
}

function toonKaarten() {
  const raster = document.getElementById("kaarten");
  raster.innerHTML = "";

  kaarten.forEach(k => {
    const procent = k.waarde / k.doel * 100 || 0;
    const kaart = maakKaart(k.label);

    const isCalorieen = k.label.includes("Calorieën");

    let kleur = statusKleur(procent);
    let breedte = Math.max(procent, 5);

    if (isCalorieen) {
      kleur = k.waarde <= k.doel ? "#22c55e"
        : k.waarde <= k.doel + 300 ? "#fb923c"
        : "#ef4444";

      // Balk blijft altijd volledig zichtbaar
      breedte = Math.max(5, Math.min(100, procent));
    }

    kaart.insertAdjacentHTML("beforeend",
      `<div class="waarde">${k.waarde} / ${k.doel}</div>` +
      balk(breedte, kleur)
    );

    raster.appendChild(kaart);
  });
}

function toonLaatsteLoop() {
  const vak = document.getElementById("laatsteLoop");
  vak.innerHTML = "";
  const run = runs.toSorted((a, b) => a.datum.localeCompare(b.datum)).at(-1);
  const kaart = maakKaart("🏃 Laatste loop");
  const tekst = run
    ? `${run.km} km in ${run.tijd}<div class="label">${run.datum}: ${tempo(run)} /km, ${snelheid(run.km, seconden(run.tijd))}</div>`
    : "Nog niet gelopen";
  kaart.insertAdjacentHTML("beforeend", `<div class="${run ? "waarde" : "leeg"}">${tekst}</div>`);
  vak.appendChild(kaart);
}

function toonFitnessVandaag() {
  const vak = document.getElementById("fitnessHome");
  vak.innerHTML = "";
  const vandaag = datumTekst(new Date());
  const gedaan = [...(gym[vandaag] ?? [])];
  if (runs.some(r => r.datum === vandaag)) gedaan.push("Lopen");
  const kaart = maakKaart("🏋️ Fitness vandaag");
  const tekst = gedaan.length ? gedaan.join(", ") : "Nog niets gedaan";
  kaart.insertAdjacentHTML("beforeend", `<div class="${gedaan.length ? "waarde" : "leeg"}">${tekst}</div>`);
  vak.appendChild(kaart);
}

function toonTaken() {
  const lijst = document.getElementById("taken");
  lijst.innerHTML = "";
  taken.forEach(taak => {
    const li = document.createElement("li");
    const knop = document.createElement("button");
    knop.classList.add("taak");
    knop.innerHTML = `<span class="bol">${taak.klaar ? "✓" : ""}</span><span></span>`;
    knop.querySelector("span:last-child").innerText = taak.naam;
    if (taak.klaar) knop.classList.add("klaar");
    knop.addEventListener("click", () => {
      taak.klaar = !taak.klaar;
      bewaar();
      toonTaken();
    });
    li.appendChild(knop);
    lijst.appendChild(li);
  });
}

// Lijst met een verwijderknop per item
function toonLijst(id, items, tekst) {
  const lijst = document.getElementById(id);
  lijst.innerHTML = "";
  items.forEach((item, index) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.innerText = tekst(item);
    const weg = document.createElement("button");
    weg.classList.add("actie");
    weg.innerText = "Verwijder";
    weg.addEventListener("click", () => {
      items.splice(index, 1);
      bewaar();
      toonAlles();
    });
    li.appendChild(span);
    li.appendChild(weg);
    lijst.appendChild(li);
  });
}

function toonInvoer() {
  const uren = document.getElementById("studieUren");
  uren.innerHTML = "";
  maakInvoer(uren, "Uren", kaarten[0], "waarde", "number");

  const waarden = document.getElementById("waarden");
  waarden.innerHTML = "";
  kaarten.forEach(k => {
    const kaart = maakKaart(k.label);
    maakInvoer(kaart, "Nu", k, "waarde", "number");
    maakInvoer(kaart, "Doel", k, "doel", "number");
    waarden.appendChild(kaart);
  });

}

function toonStats() {
  document.getElementById("grafieken").innerHTML = "";
  toonMaand();
  const vandaag = datumTekst(new Date());
  // waarde van een kaart (studie, calorieën, eiwitten, slaap) op een dag
  const kaartOp = i => datum => datum === vandaag ? kaarten[i].waarde : historiek[datum]?.waarden[i] ?? 0;

  toonWeek("😴 Slaap (u)", kaartOp(3), "#b59cf9");
  toonWeek("🏃 Lopen (km)", datum => runs.filter(r => r.datum === datum).reduce((som, r) => som + r.km, 0), "#6bc9a3");
  toonWeek("🏋️ Fitness", datum => (gym[datum] ?? []).length, "#f5ad66",
    datum => (gym[datum] ?? []).map(soort => soort === "Legs" ? "Lg" : soort === "Push" ? "Ps" : "Pl").join(" ") || "-");
  toonWeek("👣 Stappen", datum => stappen[datum] ?? 0, "#8b9cf9");
  toonWeek("📚 Studeren (u)", kaartOp(0), "#60a5fa");
  toonWeek("🍽️ Calorieën", kaartOp(1), "#fbbf24");
  toonWeek("💪 Eiwitten (g)", kaartOp(2), "#e88bd0");
  toonWeek("✅ Taken klaar", datum => datum === vandaag
    ? taken.filter(t => t.klaar).length : historiek[datum]?.klaar ?? 0, "#22c55e");
  toonLoopStats();
  toonStreak();
}

function toonLoopStats() {
  const km = runs.reduce((som, r) => som + r.km, 0);
  const sec = runs.reduce((som, r) => som + seconden(r.tijd), 0);
  const kaart = maakKaart("🏃 Lopen");
  if (runs.length === 0) {
    kaart.insertAdjacentHTML("beforeend", "<p>Nog geen runs ingevuld.</p>");
  } else {
    kaart.insertAdjacentHTML("beforeend",
      `<p>${runs.length} keer, ${km.toFixed(1)} km, ${Math.round(sec / 60)} minuten, gemiddeld ${snelheid(km, sec)}</p>`);
    const laatste = runs.toSorted((a, b) => a.datum.localeCompare(b.datum)).slice(-10);
    const verste = Math.max(...laatste.map(r => r.km));
    laatste.forEach(r => {
      kaart.insertAdjacentHTML("beforeend",
        `<label>${r.datum.slice(5)}: ${r.km} km, ${tempo(r)} /km</label>` + balk(r.km / verste * 100, "#6bc9a3"));
    });
  }
  document.getElementById("grafieken").appendChild(kaart);
}

function datumTekst(datum) {
  return datum.toLocaleDateString("sv-SE"); // jjjj-mm-dd
}

function toonWeek(titel, waardeVan, kleur, tekstVan) {
  const dagen = [6, 5, 4, 3, 2, 1, 0].map(terug => {
    const d = new Date();
    d.setDate(d.getDate() - terug);
    return d;
  });
  const schalen = {
  "😴 Slaap (u)": kaarten[3].doel,
  "🏃 Lopen (km)": 10,
  "🏋️ Fitness": 3,
  "👣 Stappen": 10000,
  "📚 Studeren (u)": kaarten[0].doel,
  "🍽️ Calorieën": kaarten[1].doel,
  "💪 Eiwitten (g)": kaarten[2].doel,
  "✅ Taken klaar": taken.length
};
const hoogste = Math.max(...dagen.map(d => waardeVan(datumTekst(d))), schalen[titel] || 1);

  const punten = dagen.map((d, i) => {
    const datum = datumTekst(d);
    const waarde = waardeVan(datum);
    return {
      x: 22 + i * 42.6,
      y: 115 - waarde / hoogste * 90,
      tekst: tekstVan ? tekstVan(datum) : Math.round(waarde * 10) / 10,
      dag: d.toLocaleDateString("nl-BE", { weekday: "short" })
    };
  });

  const lijn = punten.map(p => `${p.x},${p.y}`).join(" ");
  const details = punten.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="3.5" fill="${kleur}"/>
    <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10" fill="#f4f4f8">${p.tekst}</text>
    <text x="${p.x}" y="142" text-anchor="middle" font-size="10" fill="#9ca0b3">${p.dag}</text>
  `).join("");

  const kaart = maakKaart(titel);
  kaart.insertAdjacentHTML("beforeend", `
    <svg viewBox="0 0 300 150" style="display:block; width:100%; height:auto; margin-top:12px; stroke:none">
      <polyline points="${lijn}" fill="none" stroke="${kleur}" stroke-width="2.5"/>
      ${details}
    </svg>`);
  document.getElementById("grafieken").appendChild(kaart);
}

function tempo(run) {
  const perKm = Math.round(seconden(run.tijd) / run.km);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}

const dag = document.getElementById("dag");
const vinkjes = document.querySelectorAll(".keuze input");

function toonDag() {
  vinkjes.forEach(v => v.checked = (gym[dag.value] ?? []).includes(v.value));
}

const stapDag = document.getElementById("stapDag");

function toonStappen() {
  document.getElementById("stappen").value = stappen[stapDag.value] ?? "";
  document.getElementById("stapMelding").innerText = "";
  const vak = document.getElementById("stappenHome");
  vak.innerHTML = "";
  const kaart = maakKaart("👣 Stappen vandaag");
  kaart.insertAdjacentHTML("beforeend", `<div class="waarde">${stappen[datumTekst(new Date())] ?? 0}</div>`);
  vak.appendChild(kaart);
}

const historiek = JSON.parse(localStorage.getItem("historiek")) ?? {};

// Nieuwe dag? Bewaar de vorige dag en zet alles terug op 0
function controleerDag() {
  const vandaag = datumTekst(new Date());
  const vorige = localStorage.getItem("laatsteDag");
  if (vorige === vandaag) return;
  if (vorige) {
    historiek[vorige] = {
      waarden: kaarten.map(k => k.waarde),
      klaar: taken.filter(t => t.klaar).length
    };
    kaarten.forEach(k => k.waarde = 0);
    taken.forEach(t => t.klaar = false);
    dag.value = vandaag;
    stapDag.value = vandaag;
    localStorage.setItem("historiek", JSON.stringify(historiek));
    bewaar();
  }
  localStorage.setItem("laatsteDag", vandaag);
}

function toonAlles() {
  toonStappen();
  toonKaarten();
  toonLaatsteLoop();
  toonFitnessVandaag();
  toonTaken();
  toonInvoer();
  toonLijst("takenBewerk", taken, t => t.naam);
  toonLijst("examens", examens, e => `${e.vak}: ${e.datum}`);
  toonLijst("runs", runs, r => `${r.datum}: ${r.km} km in ${r.tijd} (${tempo(r)} /km, ${snelheid(r.km, seconden(r.tijd))})`);
  toonDag();
  toonStats();
}

function voegTaakToe() {
  const invoer = document.getElementById("nieuw");
  const naam = invoer.value.trim();
  if (!naam) return;
  taken.push({ naam, klaar: false });
  invoer.value = "";
  bewaar();
  toonAlles();
}

document.getElementById("voegToe").addEventListener("click", voegTaakToe);
document.getElementById("nieuw").addEventListener("keydown", event => {
  if (event.key === "Enter") voegTaakToe();
});
document.getElementById("examenToe").addEventListener("click", () => {
  const vak = document.getElementById("vak").value.trim();
  const datum = document.getElementById("datum").value;
  if (!vak || !datum) return;
  examens.push({ vak, datum });
  document.getElementById("vak").value = "";
  bewaar();
  toonAlles();
});

dag.value = datumTekst(new Date());
dag.addEventListener("change", toonDag);

vinkjes.forEach(v => v.addEventListener("click", () => {
  gym[dag.value] = [...vinkjes].filter(x => x.checked).map(x => x.value);
  bewaar();
}));

document.getElementById("loopToe").addEventListener("click", () => {
  const km = Number(document.getElementById("km").value);
  const tijd = document.getElementById("tijd").value.trim();
  if (km <= 0 || !/^(\d+:)?\d{1,2}:[0-5]\d$/.test(tijd)) return;
  runs.push({ datum: dag.value, km, tijd });
  document.getElementById("km").value = "";
  document.getElementById("tijd").value = "";
  bewaar();
  toonAlles();
});

stapDag.value = datumTekst(new Date());
stapDag.addEventListener("change", toonStappen);

document.getElementById("stappenToe").addEventListener("click", () => {
  const invoer = document.getElementById("stappen").value;
  if (invoer === "" || Number(invoer) < 0) return;
  stappen[stapDag.value] = Number(invoer);
  bewaar();
  toonStappen();
  document.getElementById("stapMelding").innerText = "Bewaard ✓";
});

const tabKnoppen = document.querySelectorAll("nav button");
function openTab(naam) {
  document.querySelectorAll("main").forEach(m => m.hidden = m.getAttribute("id") !== naam);
  tabKnoppen.forEach(k => {
    k.classList.remove("actief");
    if (k.getAttribute("data-tab") === naam) k.classList.add("actief");
  });
  toonAlles();
}
tabKnoppen.forEach(k => k.addEventListener("click", () => openTab(k.getAttribute("data-tab"))));

const uur = new Date().getHours();
let groet = "Goedenavond";
if (uur < 12) groet = "Goedemorgen";
else if (uur < 18) groet = "Goedemiddag";
document.getElementById("groet").innerText = `${groet} Ruben`;
controleerDag();
openTab("home");

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  controleerDag();
  toonAlles();
});

// Haal alle emoji's van de pagina, vinkjes blijven staan
const tekstWandelaar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (tekstWandelaar.nextNode()) {
  const stuk = tekstWandelaar.currentNode;
  stuk.nodeValue = stuk.nodeValue.replace(/\p{Extended_Pictographic}\uFE0F?[ \t]*/gu, "");
}

function toonMaand() {
  const nu = new Date();
  const jaar = nu.getFullYear();
  const maand = nu.getMonth();
  const aantalDagen = new Date(jaar, maand + 1, 0).getDate();
  const leeg = (new Date(jaar, maand, 1).getDay() + 6) % 7; // week start op maandag
  const vandaag = datumTekst(nu);

  let vakjes = ["ma", "di", "wo", "do", "vr", "za", "zo"]
    .map(d => `<span style="color:#9ca0b3">${d}</span>`).join("");
  vakjes += "<span></span>".repeat(leeg);

  for (let dagNr = 1; dagNr <= aantalDagen; dagNr++) {
    const datum = datumTekst(new Date(jaar, maand, dagNr));
    const waarden = datum === vandaag ? kaarten.map(k => k.waarde) : historiek[datum]?.waarden;
    const klaar = datum === vandaag ? taken.filter(t => t.klaar).length : historiek[datum]?.klaar;

    const gehaald = waarden
      && kaarten.every((k, i) => waarden[i] > k.doel * 0.7)
      && (taken.length === 0 || klaar > taken.length * 0.7);

    vakjes += `<div style="padding:6px 0; border-radius:10px; background:${gehaald ? "#14532d" : "#1a1a1a"}; ${datum === vandaag ? "outline:1px solid #8b9cf9" : ""}">
      ${dagNr}<div style="height:1.2em; color:#22c55e">${gehaald ? "✓" : ""}</div>
    </div>`;
  }

  const kaart = maakKaart(nu.toLocaleDateString("nl-BE", { month: "long", year: "numeric" }));
  kaart.insertAdjacentHTML("beforeend",
    `<div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:4px; margin-top:12px; text-align:center; font-size:0.8rem">${vakjes}</div>`);
  document.getElementById("grafieken").appendChild(kaart);
}

function dagGehaald(datum) {
  const vandaag = datum === datumTekst(new Date());
  const waarden = vandaag ? kaarten.map(k => k.waarde) : historiek[datum]?.waarden;
  const klaar = vandaag ? taken.filter(t => t.klaar).length : historiek[datum]?.klaar;
  return Boolean(waarden)
    && kaarten.every((k, i) => waarden[i] > k.doel * 0.7)
    && (taken.length === 0 || klaar > taken.length * 0.7);
}

function toonStreak() {
  const d = new Date();
  if (!dagGehaald(datumTekst(d))) d.setDate(d.getDate() - 1); // vandaag is nog bezig
  let huidig = 0;
  while (dagGehaald(datumTekst(d))) {
    huidig++;
    d.setDate(d.getDate() - 1);
  }

  let record = huidig, reeks = 0, vorige = "";
  [...Object.keys(historiek), datumTekst(new Date())].sort().filter(dagGehaald).forEach(datum => {
    const gisteren = new Date(`${datum}T12:00`);
    gisteren.setDate(gisteren.getDate() - 1);
    reeks = datumTekst(gisteren) === vorige ? reeks + 1 : 1;
    vorige = datum;
    record = Math.max(record, reeks);
  });

  const kaart = maakKaart("Streak");
  kaart.insertAdjacentHTML("beforeend",
    `<div class="waarde">${huidig} ${huidig === 1 ? "dag" : "dagen"}</div>`);
  document.getElementById("grafieken").appendChild(kaart);
}

