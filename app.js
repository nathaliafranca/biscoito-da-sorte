// Biscoito da sorte: uma sorte por dia, guardada só no aparelho de cada pessoa.
const $ = s => document.querySelector(s);
const biscoito = $("#biscoito"), papel = $("#papel");

// ---------- mensagens (uma por linha em mensagens.txt: fácil de editar) ----------
const RESERVA = ["A porta que você procura já está entreaberta.", "O futuro mandou lembranças.", "O que é seu tem o costume de encontrar o caminho de volta."];
async function carregarMensagens() {
  try {
    const txt = await (await fetch("mensagens.txt", { cache: "no-cache" })).text();
    const linhas = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    return linhas.length ? linhas : RESERVA;
  } catch { return RESERVA; }
}

// ---------- data e o ano do zodíaco chinês ----------
// início de cada ano lunar (Ano Novo Chinês)
const ANOS = [["2024-02-10", "Dragão", "龙"], ["2025-01-29", "Serpente", "蛇"], ["2026-02-17", "Cavalo", "马"], ["2027-02-06", "Cabra", "羊"],
  ["2028-01-26", "Macaco", "猴"], ["2029-02-13", "Galo", "鸡"], ["2030-02-03", "Cão", "狗"], ["2031-01-23", "Porco", "猪"]];
function zodiaco(d) {
  const iso = hojeISO(d);
  let atual = null;
  for (const a of ANOS) if (iso >= a[0]) atual = a;
  return iso < "2032-02-11" ? atual : null;
}
const hojeISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function linhaData(d = new Date()) {
  const txt = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const z = zodiaco(d);
  return { txt, z };
}

// ---------- números da sorte: sem o 4 (soa como "morte" em chinês) e sempre com um 8 (o número da prosperidade) ----------
function numerosDaSorte() {
  const sem4 = Array.from({ length: 60 }, (_, i) => i + 1).filter(n => !String(n).includes("4"));
  const com8 = sem4.filter(n => String(n).includes("8"));
  const escolhidos = new Set([com8[(Math.random() * com8.length) | 0]]);
  while (escolhidos.size < 6) escolhidos.add(sem4[(Math.random() * sem4.length) | 0]);
  return [...escolhidos].sort((a, b) => a - b);
}

// ---------- a sorte de hoje (uma por dia, sem repetir as últimas que você viu) ----------
function sorteDeHoje(mensagens) {
  const hoje = hojeISO();
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem("biscoito-hoje")); } catch {}
  if (salvo?.dia === hoje && salvo.texto) return { ...salvo, jaAberto: true };
  let vistos = [];
  try { vistos = JSON.parse(localStorage.getItem("biscoito-vistos")) || []; } catch {}
  const livres = mensagens.filter(m => !vistos.includes(m));
  const lista = livres.length ? livres : mensagens;
  const texto = lista[(Math.random() * lista.length) | 0];
  return { dia: hoje, texto, numeros: numerosDaSorte(), jaAberto: false };
}
function guardar(sorte) {
  localStorage.setItem("biscoito-hoje", JSON.stringify({ dia: sorte.dia, texto: sorte.texto, numeros: sorte.numeros }));
  // caixinha das sortes: a sorte de cada dia fica guardada por data (só neste navegador)
  const diario = lerDiario();
  diario[sorte.dia] = { texto: sorte.texto, numeros: sorte.numeros };
  localStorage.setItem("biscoito-diario", JSON.stringify(diario));
  let vistos = [];
  try { vistos = JSON.parse(localStorage.getItem("biscoito-vistos")) || []; } catch {}
  vistos.push(sorte.texto);
  localStorage.setItem("biscoito-vistos", JSON.stringify(vistos.slice(-40)));
}

// ---------- som: dedilhado de cordas (Karplus-Strong) na escala pentatônica, lembrando um guzheng ----------
// todo som passa por "mestre": é ele que o botão 🔇 liga e desliga (a escolha fica guardada)
let actx = null, mestre = null, mudo = localStorage.getItem("biscoito-som") === "off";
function som() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    mestre = actx.createGain(); mestre.gain.value = mudo ? 0 : 1; mestre.connect(actx.destination);
  }
  actx.resume();
  return actx;
}
function corda(freq, quando, vol = 0.35) {
  const a = som(), sr = a.sampleRate, n = Math.floor(sr * 2.2), buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const p = Math.round(sr / freq);
  for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
  for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + 1]) * 0.4985;      // a corda vai perdendo energia aos poucos
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  s.buffer = buf; f.type = "lowpass"; f.frequency.value = freq * 6; g.gain.value = vol;
  s.connect(f).connect(g).connect(mestre); s.start(a.currentTime + quando);
}
function estalo() {
  const a = som(), n = Math.floor(a.sampleRate * 0.12), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4) * (Math.random() < 0.3 ? 1 : 0.3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = "bandpass"; f.frequency.value = 2500; g.gain.value = 0.8;
  s.connect(f).connect(g).connect(mestre); s.start();
}
const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];         // Dó Ré Mi Sol Lá (gong-shang-jue-zhi-yu)
function melodia() { [0, 2, 3, 4, 6, 5].forEach((k, i) => corda(PENTA[k], 0.12 + i * 0.13, i === 5 ? 0.4 : 0.28)); }

// música ambiente: um "bordão" bem baixinho + notas de guzheng soltas, andando pela escala pentatônica
const ESCALA = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3];
let musicaLigada = false;
function iniciarMusica() {
  if (musicaLigada) return;
  musicaLigada = true;
  const a = som();
  for (const [f, v] of [[130.8, 0.035], [196, 0.022]]) {     // Dó e Sol graves, respirando devagar
    const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    o.frequency.value = f; g.gain.value = v; lfo.frequency.value = 0.07 + Math.random() * 0.05; lg.gain.value = v * 0.6;
    lfo.connect(lg).connect(g.gain); o.connect(g).connect(mestre); o.start(); lfo.start();
  }
  let pos = 3;
  const tocar = () => {
    pos = Math.max(0, Math.min(ESCALA.length - 1, pos + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0]));
    corda(ESCALA[pos], 0, 0.13 + Math.random() * 0.06);
    if (Math.random() < 0.25) corda(ESCALA[Math.max(0, pos - 2)], 0.18, 0.09);   // às vezes, duas cordas juntas
    setTimeout(tocar, 900 + Math.random() * 1500);
  };
  setTimeout(tocar, 600);
}
function alternarSom() {
  mudo = !mudo;
  localStorage.setItem("biscoito-som", mudo ? "off" : "on");
  if (actx) mestre.gain.setTargetAtTime(mudo ? 0 : 1, actx.currentTime, 0.15);
  if (!mudo) iniciarMusica();
  $("#som").textContent = mudo ? "🔇" : "🔊";
  $("#som").classList.toggle("desligado", mudo);
}

// ---------- abrir o biscoito ----------
let sorte = null, mensagensTodas = [];
const espera = ms => new Promise(r => setTimeout(r, ms));
function rotulo() {
  if (sorte.extra) return "✦ mais uma sorte ✦";
  const s = meuSigno();
  return s ? `✦ sorte de hoje ${s[3]} ${s[0]} ${s[1]} ✦` : "✦ a sua sorte de hoje ✦";
}
function mostrarPapel(animado) {
  $("#rotulo").textContent = rotulo();
  // a mensagem surge palavra por palavra, como tinta de pincel secando no papel
  const alvo = $("#sorte");
  alvo.replaceChildren();
  sorte.texto.split(" ").forEach((p, i) => {
    if (i) alvo.append(" ");
    const w = document.createElement("span");
    w.textContent = p;
    if (animado) { w.className = "palavra"; w.style.animationDelay = `${0.55 + i * 0.09}s`; }
    alvo.append(w);
  });
  $("#numeros").replaceChildren(Object.assign(document.createElement("span"), { textContent: "números da sorte" }), sorte.numeros.map(n => String(n).padStart(2, "0")).join(" · "));
  papel.hidden = false;
  papel.classList.toggle("abrindo", animado);
  $("#depois").hidden = false;
  atualizarVolte();
}
const fechado = () => !["aberto", "tremendo", "rachado"].some(c => biscoito.classList.contains(c));
async function abrir(puxado = false) {
  if (!fechado()) return;
  som();
  if (!puxado) {                                   // tocar: treme antes de rachar · puxar: racha na hora
    biscoito.classList.add("tremendo");
    await espera(650);
    biscoito.classList.remove("tremendo");
  }
  biscoito.classList.add("rachado"); estalo();
  navigator.vibrate?.([25, 40, 45]);                // tremidinha no celular (no computador não faz nada)
  await espera(380);
  biscoito.classList.add("aberto"); estalo();
  migalhas(); melodia();
  if (sorte.extra) lembrarVista(sorte.texto); else guardar(sorte);   // só a primeira do dia vira "a sorte de hoje"
  await espera(250);
  mostrarPapel(true);
}
// depois da sorte do dia: um biscoito novinho chega no prato
function abrirOutro() {
  const vistos = JSON.parse(localStorage.getItem("biscoito-vistos") || "[]");
  const livres = mensagensTodas.filter(m => !vistos.includes(m) && m !== sorte.texto);
  const lista = livres.length ? livres : mensagensTodas;
  sorte = { dia: hojeISO(), texto: lista[(Math.random() * lista.length) | 0], numeros: numerosDaSorte(), extra: true };
  papel.hidden = true; papel.classList.remove("abrindo");
  $("#depois").hidden = true;
  biscoito.classList.remove("aberto", "rachado", "chegando");
  void biscoito.offsetWidth;                       // reinicia a animação de chegada
  biscoito.classList.add("chegando");
  corda(PENTA[4], 0, 0.2);
}
function lembrarVista(texto) {
  let vistos = [];
  try { vistos = JSON.parse(localStorage.getItem("biscoito-vistos")) || []; } catch {}
  vistos.push(texto);
  localStorage.setItem("biscoito-vistos", JSON.stringify(vistos.slice(-40)));
}
// pintinhas de forno espalhadas pela massa
function pintas() {
  const g = $("#pintas"), NS = "http://www.w3.org/2000/svg";
  for (let i = 0; i < 46; i++) {
    const e = document.createElementNS(NS, "ellipse");
    e.setAttribute("cx", 40 + Math.random() * 220); e.setAttribute("cy", 52 + Math.random() * 118);
    e.setAttribute("rx", 0.8 + Math.random() * 2.2); e.setAttribute("ry", 0.6 + Math.random() * 1.4);
    e.setAttribute("class", "pinta");
    g.append(e);
  }
}
function migalhas() {
  const r = biscoito.querySelector(".cookie").getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
  for (let i = 0; i < 22; i++) {
    const el = document.createElement("i");
    const faisca = i % 3 === 0;
    el.className = faisca ? "faisca" : "migalha";
    if (faisca) el.textContent = "✦";
    el.style.left = `${cx}px`; el.style.top = `${cy}px`;
    document.body.append(el);
    const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 120, dy = faisca ? -80 - Math.random() * 80 : 120 + Math.random() * 80;
    el.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist * 0.4 + dy}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 600, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => el.remove();
  }
}
function atualizarVolte() {
  const agora = new Date(), amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
  const min = Math.ceil((amanha - agora) / 60000), h = Math.floor(min / 60), m = min % 60;
  $("#volte").textContent = `a sorte de amanhã fica pronta em ${h ? `${h}h ` : ""}${m}min`;
  if (hojeISO() !== sorte.dia) location.reload();   // virou o dia com a página aberta
}

// ---------- imagem pra compartilhar (tamanho dos stories: 1080×1920) ----------
const CORPO = "M36 172 C 22 96, 82 46, 150 46 C 218 46, 278 96, 264 172 C 244 184, 206 176, 186 156 C 174 141, 163 132, 150 132 C 137 132, 126 141, 114 156 C 94 176, 56 184, 36 172 Z";
const DENTRO = "M116 154 C 127 141, 138 135, 150 135 C 162 135, 173 141, 184 154 C 174 150, 162 147, 150 147 C 138 147, 126 150, 116 154 Z";
const QUEBRA = [[150, 48], [146, 64], [155, 78], [145, 93], [154, 106], [148, 119], [150, 132]];
const FONTE = getComputedStyle(document.documentElement).getPropertyValue("--fonte-texto") || "Georgia, serif";
const IDEO = getComputedStyle(document.documentElement).getPropertyValue("--fonte-ideo") || "serif";
function quebrar(ctx, txt, max) {
  const out = []; let l = "";
  for (const p of txt.split(/\s+/)) { const t = l ? `${l} ${p}` : p; if (ctx.measureText(t).width > max && l) { out.push(l); l = p; } else l = t; }
  if (l) out.push(l);
  return out;
}
function desenharImagem() {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(W / 2, H * 0.35, 50, W / 2, H * 0.45, H * 0.8);
  g.addColorStop(0, "#8a1418"); g.addColorStop(0.5, "#4a0a0e"); g.addColorStop(1, "#1c0405");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // montanhas em tinta (水墨): picos arredondados em camadas, cada uma sumindo numa faixa de névoa
  [[0.3, 1440, 210, 5], [0.5, 1560, 160, 7], [0.85, 1690, 110, 9]].forEach(([a, y0, amp, n], k) => {
    const picos = Array.from({ length: n + 1 }, (_, i) => ({ x: (i / n) * W, y: y0 - amp * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + k * 2.3))) }));
    x.fillStyle = `rgba(18,3,5,${a})`; x.beginPath(); x.moveTo(0, H); x.lineTo(picos[0].x, picos[0].y);
    for (let i = 1; i < picos.length; i++) {
      const p = picos[i - 1], q = picos[i], vale = Math.max(p.y, q.y) + amp * 0.5;
      x.bezierCurveTo(p.x + (q.x - p.x) * 0.3, p.y + 10, p.x + (q.x - p.x) * 0.4, vale, (p.x + q.x) / 2, vale);
      x.bezierCurveTo(p.x + (q.x - p.x) * 0.6, vale, q.x - (q.x - p.x) * 0.3, q.y + 10, q.x, q.y);
    }
    x.lineTo(W, H); x.closePath(); x.fill();
    const nevoa = x.createLinearGradient(0, y0 - 20, 0, y0 + 160);
    nevoa.addColorStop(0, "rgba(120,30,30,0)"); nevoa.addColorStop(0.6, "rgba(120,30,30,.22)"); nevoa.addColorStop(1, "rgba(120,30,30,0)");
    x.fillStyle = nevoa; x.fillRect(0, y0 - 20, W, 180);
  });
  // nuvens auspiciosas (祥云) em traço dourado
  const nuvem = (nx, ny, s, alfa) => {
    x.save(); x.translate(nx, ny); x.scale(s, s); x.globalAlpha = alfa;
    x.strokeStyle = "#e3b75b"; x.lineWidth = 2.4 / s * 1.2; x.lineCap = "round"; x.lineJoin = "round";
    x.stroke(new Path2D("M10 38 C 2 38, 2 24, 14 24 C 12 12, 30 8, 36 18 C 40 6, 62 6, 64 20 C 70 12, 86 14, 84 26 C 96 24, 100 38, 88 38 Z M28 30 C 24 26, 30 20, 35 24 C 38 27, 34 31, 31 29 M60 30 C 56 25, 63 19, 68 24 C 71 28, 66 32, 63 29"));
    x.restore();
  };
  nuvem(60, 560, 2.2, 0.45); nuvem(780, 1290, 2.6, 0.35); nuvem(120, 1380, 1.6, 0.25);
  // lanternas
  for (const [lx, ly, s, ch] of [[150, 40, 1.5, "福"], [930, 10, 1.3, "吉"]]) {
    x.save(); x.translate(lx, ly); x.scale(s, s);
    x.strokeStyle = "#e3b75b"; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 0); x.lineTo(30, 24); x.stroke();
    x.shadowColor = "rgba(255,90,60,.6)"; x.shadowBlur = 30; x.fillStyle = "#c8102e";
    x.beginPath(); x.ellipse(30, 62, 27, 34, 0, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
    x.fillStyle = "#e3b75b"; x.fillRect(21, 22, 18, 7); x.fillRect(21, 95, 18, 7);
    x.fillStyle = "#f6dc9c"; x.font = `22px ${IDEO}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 30, 64);
    x.restore();
  }
  // título + selo
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#f6dc9c"; x.font = `italic 500 92px ${FONTE}`; x.fillText("biscoito da sorte", W / 2 - 40, 330);
  x.save(); x.translate(W / 2 + 390, 330); x.rotate(-0.1);
  x.fillStyle = "#c8102e"; x.strokeStyle = "#f6dc9c"; x.lineWidth = 4; x.beginPath(); x.roundRect(-46, -46, 92, 92, 10); x.fill(); x.stroke();
  x.fillStyle = "#f8efdc"; x.font = `64px ${IDEO}`; x.fillText("福", 0, 4); x.restore();
  const { txt, z } = linhaData();
  x.fillStyle = "rgba(248,236,214,.8)"; x.font = `italic 40px ${FONTE}`; x.fillText(z ? `${txt} · ano do ${z[1]} ${z[2]}` : txt, W / 2, 420);
  // prato de porcelana azul e branca + o biscoito aberto (as duas metades, com a quebra irregular)
  x.save(); x.translate(W / 2, 830);
  x.fillStyle = "#f6f8fc"; x.strokeStyle = "#24479a"; x.lineWidth = 5;
  x.beginPath(); x.ellipse(0, 0, 400, 76, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  x.lineWidth = 3; x.setLineDash([18, 12]); x.beginPath(); x.ellipse(0, -2, 338, 58, 0, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
  x.strokeStyle = "rgba(36,71,154,.45)"; x.beginPath(); x.ellipse(0, -2, 210, 34, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = "rgba(60,25,10,.18)"; x.beginPath(); x.ellipse(0, -30, 290, 30, 0, 0, Math.PI * 2); x.fill();
  x.restore();
  const corpo = new Path2D(CORPO), dentro = new Path2D(DENTRO);
  const massa = x.createRadialGradient(126, 86, 10, 140, 100, 200);
  massa.addColorStop(0, "#fde6ad"); massa.addColorStop(0.42, "#efbd6c"); massa.addColorStop(0.78, "#d4924a"); massa.addColorStop(1, "#a9652b");
  const quebra = new Path2D("M" + QUEBRA.map(p => p.join(" ")).join(" L"));
  for (const lado of [-1, 1]) {
    x.save(); x.translate(W / 2 + lado * 105, 700); x.rotate(lado * 0.36); x.scale(2.3, 2.3); x.translate(-150, -140);
    x.beginPath();                                     // recorte com a borda irregular da quebra
    if (lado < 0) { x.moveTo(0, 0); x.lineTo(150, 0); QUEBRA.forEach(p => x.lineTo(...p)); x.lineTo(150, 240); x.lineTo(0, 240); }
    else { x.moveTo(300, 0); x.lineTo(150, 0); QUEBRA.forEach(p => x.lineTo(...p)); x.lineTo(150, 240); x.lineTo(300, 240); }
    x.closePath(); x.clip();
    x.fillStyle = massa; x.fill(corpo);
    x.fillStyle = "rgba(143,80,32,.85)"; x.fill(dentro);
    x.strokeStyle = "rgba(255,250,230,.8)"; x.lineWidth = 5.5; x.lineCap = "round";
    x.stroke(new Path2D(lado < 0 ? "M70 104 C 84 76, 108 60, 136 56" : "M196 64 C 216 72, 232 88, 240 106"));
    x.strokeStyle = "#6b3a14"; x.lineWidth = 3.2; x.stroke(corpo);
    x.strokeStyle = "#f6dca2"; x.lineWidth = 6; x.lineJoin = "round"; x.stroke(quebra);
    x.restore();
  }
  // papelzinho
  x.font = `italic 500 58px ${FONTE}`;
  const linhas = quebrar(x, sorte.texto, 780), ph = 200 + linhas.length * 74;
  x.save(); x.translate(W / 2, 1130); x.rotate(-0.026);
  x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 40; x.shadowOffsetY = 16;
  x.fillStyle = "#f8efdc"; x.fillRect(-470, -ph / 2, 940, ph); x.shadowColor = "transparent";
  x.fillStyle = "#c8102e"; x.fillRect(-470, -ph / 2, 940, 7); x.fillRect(-470, ph / 2 - 7, 940, 7);
  x.strokeStyle = "rgba(200,16,46,.35)"; x.lineWidth = 2; x.strokeRect(-456, -ph / 2 + 16, 912, ph - 32);
  x.fillStyle = "#c8102e"; x.font = `600 26px ${FONTE}`;
  x.fillText(rotulo().toUpperCase().replace(/✦ /g, "✦  ").replace(/ ✦/g, "  ✦"), 0, -ph / 2 + 44);
  x.fillStyle = "#1f1414"; x.font = `italic 500 58px ${FONTE}`;
  linhas.forEach((l, i) => x.fillText(l, 0, -ph / 2 + 100 + i * 74));
  x.fillStyle = "#c8102e"; x.font = `600 30px ${FONTE}`;
  x.fillText(`NÚMEROS DA SORTE · ${sorte.numeros.map(n => String(n).padStart(2, "0")).join(" · ")}`, 0, ph / 2 - 52);
  x.save(); x.translate(420, -ph / 2 + 44); x.rotate(0.14); x.strokeStyle = "#c8102e"; x.lineWidth = 3; x.strokeRect(-24, -24, 48, 48);   // carimbo 运 no canto de cima
  x.font = `34px ${IDEO}`; x.fillText("运", 0, 2); x.restore();
  x.restore();
  x.fillStyle = "rgba(248,236,214,.55)"; x.font = `italic 34px ${FONTE}`;
  x.fillText(location.host ? `${location.host}${location.pathname}`.replace(/\/$/, "") : "biscoito da sorte", W / 2, H - 90);
  return c;
}
async function compartilhar() {
  const canvas = desenharImagem();
  const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
  const arquivo = new File([blob], `biscoito-da-sorte-${sorte.dia}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], title: "minha sorte de hoje 🥠" }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = arquivo.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// ---------- signo do zodíaco chinês ----------
// ordem tradicional, começando pelo Rato (1924, 1936, 1948, ...): animal = (ano - 4) mod 12
const ANIMAIS = [["Rato", "鼠", "🐀", "do"], ["Boi", "牛", "🐂", "do"], ["Tigre", "虎", "🐅", "do"], ["Coelho", "兔", "🐇", "do"],
  ["Dragão", "龙", "🐉", "do"], ["Serpente", "蛇", "🐍", "da"], ["Cavalo", "马", "🐎", "do"], ["Cabra", "羊", "🐐", "da"],
  ["Macaco", "猴", "🐒", "do"], ["Galo", "鸡", "🐓", "do"], ["Cão", "狗", "🐕", "do"], ["Porco", "猪", "🐖", "do"]];
const animalDoAno = ano => ANIMAIS[(((ano - 4) % 12) + 12) % 12];
function meuSigno() {
  const i = localStorage.getItem("biscoito-signo");
  return i !== null && ANIMAIS[+i] ? ANIMAIS[+i] : null;
}
function mostrarSigno() {
  const s = meuSigno();
  $("#signoTxt").replaceChildren(...(s ? [`${s[0]} `, Object.assign(document.createElement("span"), { className: "ideo", textContent: s[1] })] : ["qual o seu signo?"]));
  $("#btnSigno").firstChild.textContent = s ? `${s[2]} ` : "🐉 ";
  if (sorte && !papel.hidden) $("#rotulo").textContent = rotulo();
}
let signoEscolhido = null;
function abrirSigno() {
  const atual = localStorage.getItem("biscoito-signo");
  signoEscolhido = atual === null ? null : +atual;
  const grade = $("#animais");
  grade.replaceChildren(...ANIMAIS.map((a, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.i = i;
    b.append(Object.assign(document.createElement("b"), { textContent: a[1] }), `${a[2]} ${a[0]}`);
    b.onclick = () => marcarSigno(i);
    return b;
  }));
  marcarSigno(signoEscolhido);
  $("#anoNasc").value = "";
  $("#modalSigno").showModal();
}
function marcarSigno(i) {
  signoEscolhido = i;
  $("#animais").querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
}
$("#anoNasc").addEventListener("input", e => {
  const ano = parseInt(e.target.value);
  if (ano >= 1900 && ano <= 2100) marcarSigno(ANIMAIS.indexOf(animalDoAno(ano)));
});
$("#modalSigno").addEventListener("close", () => {
  const r = $("#modalSigno").returnValue;
  if (r === "limpar") localStorage.removeItem("biscoito-signo");
  else if (r === "ok" && signoEscolhido !== null) localStorage.setItem("biscoito-signo", signoEscolhido);
  mostrarSigno();
});

// ---------- caixinha das sortes ----------
function lerDiario() { try { return JSON.parse(localStorage.getItem("biscoito-diario")) || {}; } catch { return {}; } }
function abrirCaixa() {
  const dias = Object.entries(lerDiario()).sort((a, b) => b[0].localeCompare(a[0]));
  $("#caixaResumo").textContent = dias.length
    ? `${dias.length} ${dias.length === 1 ? "sorte guardada" : "sortes guardadas"} · a primeira de cada dia fica aqui`
    : "abra o seu primeiro biscoito e a sorte do dia vem morar aqui ✦";
  $("#caixaLista").replaceChildren(...dias.map(([dia, s]) => {
    const li = document.createElement("li");
    const [a, m, d] = dia.split("-").map(Number);
    li.append(
      Object.assign(document.createElement("time"), { dateTime: dia, textContent: new Date(a, m - 1, d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) }),
      Object.assign(document.createElement("q"), { textContent: s.texto }),
      Object.assign(document.createElement("small"), { textContent: `números · ${s.numeros.map(n => String(n).padStart(2, "0")).join(" · ")}` }));
    return li;
  }));
  $("#modalCaixa").showModal();
}

// ---------- puxar as metades pra quebrar (dedo ou mouse); tocar/clicar continua abrindo ----------
let arraste = null, puxou = false;
biscoito.addEventListener("pointerdown", e => {
  if (!fechado()) return;
  arraste = { x: e.clientX }; puxou = false;
  biscoito.setPointerCapture(e.pointerId);
});
biscoito.addEventListener("pointermove", e => {
  if (!arraste) return;
  const dx = Math.abs(e.clientX - arraste.x);
  if (dx > 10) { puxou = true; biscoito.classList.add("puxando"); }
  biscoito.style.setProperty("--puxa", Math.min(dx, 90) * 0.35);
  if (dx > 90) { soltarArraste(); abrir(true); }
});
function soltarArraste() { arraste = null; biscoito.classList.remove("puxando"); biscoito.style.setProperty("--puxa", 0); }
biscoito.addEventListener("pointerup", soltarArraste);
biscoito.addEventListener("pointercancel", soltarArraste);

// ---------- traço "fervendo" (como animação desenhada quadro a quadro) ----------
const turb = $("#turb"), turb2 = $("#turb2");
let semente = 1;
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { semente = semente % 3 + 1; turb.setAttribute("seed", semente); turb2.setAttribute("seed", semente); }, 180);

// ---------- começo ----------
(async () => {
  if (new URLSearchParams(location.search).has("de-novo")) localStorage.removeItem("biscoito-hoje");   // pra testar
  const { txt, z } = linhaData();
  $("#data").innerHTML = "";
  $("#data").append(txt, ...(z ? [" · ano do ", z[1], " ", Object.assign(document.createElement("span"), { className: "zod", textContent: z[2] })] : []));
  const mensagens = await carregarMensagens();
  mensagensTodas = mensagens;
  pintas();
  sorte = sorteDeHoje(mensagens);
  if (sorte.jaAberto) {
    biscoito.classList.add("aberto", "rachado"); mostrarPapel(false);
    if (!lerDiario()[sorte.dia]) guardar(sorte);   // sorte aberta antes da caixinha existir: guarda também
  }
  biscoito.onclick = () => { if (puxou) { puxou = false; return; } abrir(); };   // clique normal (o arrasto já abriu sozinho)
  $("#compartilhar").onclick = compartilhar;
  $("#outro").onclick = abrirOutro;
  $("#btnSigno").onclick = abrirSigno;
  $("#btnCaixa").onclick = abrirCaixa;
  $("#som").onclick = e => { e.stopPropagation(); alternarSom(); };
  $("#som").textContent = mudo ? "🔇" : "🔊"; $("#som").classList.toggle("desligado", mudo);
  $("#dica").textContent = matchMedia("(pointer: coarse)").matches ? "toque ou puxe pros lados" : "clique para abrir";
  mostrarSigno();
  // a música começa no primeiro toque em qualquer lugar (os navegadores não deixam tocar antes disso)
  const primeiroToque = e => { if (e.target.closest?.("#som")) return; if (!mudo) iniciarMusica(); removeEventListener("pointerdown", primeiroToque, true); removeEventListener("keydown", primeiroToque, true); };
  addEventListener("pointerdown", primeiroToque, true);
  addEventListener("keydown", primeiroToque, true);
  setInterval(atualizarVolte, 30000);
})();
