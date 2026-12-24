// GBÈ — client (PWA) : signalement VBG confidentiel + orientation.
// Principe : AUCUN signalement n'est public. Il est transmis en confidence
// au serveur privé (data/reports.json), lisible seulement par un agent habilité.
// Anonymat par défaut : pas de compte, pas de nom, pas de numéro, pas de GPS.

(function () {
  "use strict";

  // --- Types de violences (VBG) ---
  var CATS = [
    { k: "physique",     emo: "✊", label: "Physique" },
    { k: "sexuelle",     emo: "🚫", label: "Sexuelle" },
    { k: "psychologique",emo: "💢", label: "Psychologique" },
    { k: "economique",   emo: "💰", label: "Économique" },
    { k: "mariage",      emo: "💍", label: "Mariage forcé / précoce" },
    { k: "mgf",          emo: "⚠️", label: "Mutilation (MGF)" },
    { k: "autre",        emo: "❓", label: "Autre / je ne sais pas" }
  ];
  var ZONES = ["Alibori","Atacora","Atlantique","Borgou","Collines","Couffo","Donga","Littoral","Mono","Ouémé","Plateau","Zou"];

  // --- Guides d'orientation (langage simple). À co-valider avec l'INF. ---
  var GUIDES = [
    { t: "Je suis en danger maintenant", b: "Mets-toi en lieu sûr si tu peux. Appelle le 117 (police). Préviens une personne de confiance de l'endroit où tu es." },
    { t: "J'ai subi une violence sexuelle", b: "Essaie de consulter un centre de santé au plus vite (dans les 72 h, un soignant peut agir pour ta santé). Garde, si possible, tes vêtements sans les laver." },
    { t: "Je veux porter plainte", b: "Tu peux aller à la police, à la gendarmerie, ou te faire accompagner par une association. Un certificat médical peut aider. Tu n'es pas obligée d'être seule." },
    { t: "Je veux juste parler", b: "La ligne verte gratuite de l'Institut National de la Femme, le 114, et les associations peuvent t'écouter, sans te juger et sans t'obliger à rien." },
    { t: "Protéger une autre personne", b: "Si c'est une enfant ou une personne en danger, signale ici ou appelle le 117. Ton signalement reste anonyme." }
  ];

  var LS = { seen: "gbe_seen", zone: "gbe_zone" };
  function lget(k, fb) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function uid() { try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2); }
  var $ = function (s) { return document.querySelector(s); };

  var selected = null, pendingAudio = null;

  // ---------- Lecture vocale (synthèse) : pour celles qui ne lisent pas ----------
  var speaking = false;
  function stopSpeak() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} speaking = false; }
  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      if (speaking) { stopSpeak(); return; } // ré-appui = stop
      var u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.rate = 0.95;
      u.onend = function () { speaking = false; };
      speaking = true; window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ---------- Construction des listes ----------
  function buildCats() {
    $("#cats").innerHTML = CATS.map(function (c) {
      return '<button type="button" class="cat" data-k="' + c.k + '" aria-pressed="false"><span class="cat-emo">' + c.emo + '</span>' + c.label + '</button>';
    }).join("");
    Array.prototype.forEach.call(document.querySelectorAll(".cat"), function (b) {
      b.addEventListener("click", function () {
        selected = b.getAttribute("data-k");
        Array.prototype.forEach.call(document.querySelectorAll(".cat"), function (x) { x.setAttribute("aria-pressed", x === b); });
        refreshSend();
      });
    });
  }
  function buildZones() {
    var z = lget(LS.zone, "");
    $("#zone").innerHTML = '<option value="">Département…</option>' + ZONES.map(function (d) { return '<option' + (d === z ? ' selected' : '') + '>' + d + '</option>'; }).join("");
    $("#zone").addEventListener("change", function () { lset(LS.zone, $("#zone").value); });
  }
  function buildGuides() {
    $("#guides").innerHTML = GUIDES.map(function (g, i) {
      return '<details class="guide"' + (i === 0 ? ' open' : '') + '><summary>' + g.t + '</summary><p>' + g.b +
             '</p><button type="button" class="listen" data-i="' + i + '">🔊 Écouter</button></details>';
    }).join("");
    Array.prototype.forEach.call(document.querySelectorAll("#guides .listen"), function (b) {
      b.addEventListener("click", function () { var g = GUIDES[+b.getAttribute("data-i")]; speak(g.t + ". " + g.b); });
    });
  }

  // ---------- Envoi du signalement ----------
  function refreshSend() {
    $("#sendBtn").disabled = !(selected && $("#consent").checked);
  }
  function resetForm() {
    selected = null;
    Array.prototype.forEach.call(document.querySelectorAll(".cat"), function (x) { x.setAttribute("aria-pressed", "false"); });
    $("#msg").value = ""; $("#consent").checked = false; clearAudio(); refreshSend();
  }
  function send() {
    if ($("#sendBtn").disabled) return;
    var report = {
      id: uid(),
      type: selected,
      zone: $("#zone").value || "",
      text: ($("#msg").value || "").trim(),
      createdAt: Date.now()
    };
    if (pendingAudio) { report.audioUrl = pendingAudio.url; }
    $("#sendBtn").disabled = true; $("#sendBtn").textContent = "Envoi…";
    fetch("api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(report) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function () { finishSend(); })
      .catch(function () { finishSend(); }); // on confirme à l'utilisatrice quoi qu'il arrive (sa sécurité prime)
  }
  function finishSend() {
    $("#sendBtn").textContent = "Transmettre en confidence";
    resetForm();
    $("#done").hidden = false;
  }

  // ---------- Audio natif (MediaRecorder) ----------
  var mediaRec = null, chunks = [], recording = false, recTimer = null;
  function clearAudio() { pendingAudio = null; $("#audioTag").hidden = true; }
  function stopStream(stream) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }

  function startRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { $("#recHint").textContent = "Enregistrement indisponible ici. Tu peux écrire."; return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      chunks = []; mediaRec = new MediaRecorder(stream);
      mediaRec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      mediaRec.onstop = function () { stopStream(stream); uploadAudio(new Blob(chunks, { type: (mediaRec.mimeType || "audio/webm") })); };
      mediaRec.start(); recording = true;
      $("#micBtn").classList.add("recording"); $("#micBtn").innerHTML = "⏹ <span>Arrêter</span>";
      $("#recHint").textContent = "🎙️ Enregistrement… appuie à nouveau pour arrêter.";
      recTimer = setTimeout(function () { if (recording) stopRec(); }, 60000);
    }).catch(function () { $("#recHint").textContent = "Micro refusé. Autorise le micro, ou écris."; });
  }
  function stopRec() {
    recording = false; if (recTimer) { clearTimeout(recTimer); recTimer = null; }
    $("#micBtn").classList.remove("recording"); $("#micBtn").innerHTML = "🎤 <span>Parler</span>";
    try { if (mediaRec && mediaRec.state !== "inactive") mediaRec.stop(); } catch (e) {}
  }
  function uploadAudio(blob) {
    $("#micBtn").innerHTML = "⏳ <span>…</span>";
    fetch("api/audio", { method: "POST", headers: { "Content-Type": blob.type || "audio/webm" }, body: blob })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        $("#micBtn").innerHTML = "🎤 <span>Parler</span>";
        if (j && j.ok && j.url) { pendingAudio = { url: j.url }; $("#audioTag").hidden = false; $("#recHint").textContent = "Vocal prêt. ⚠️ Une voix peut être reconnue."; }
        else { $("#recHint").textContent = "Échec du vocal. Réessaie ou écris."; }
      })
      .catch(function () { $("#micBtn").innerHTML = "🎤 <span>Parler</span>"; $("#recHint").textContent = "Vocal non envoyé (hors-ligne ?). Écris ton message."; });
  }

  // ---------- Sortie rapide ----------
  function quickExit() {
    stopSpeak();
    try { resetForm(); } catch (e) {}
    // remplace l'historique → le bouton "retour" ne ramène pas sur GBÈ
    location.replace("https://www.google.com/search?q=m%C3%A9t%C3%A9o+aujourd%27hui");
  }

  // ---------- Navigation ----------
  function show(view) {
    stopSpeak();
    var rep = view === "report";
    $("#viewReport").hidden = !rep; $("#viewHelp").hidden = rep;
    $("#tabReport").setAttribute("aria-selected", rep); $("#tabHelp").setAttribute("aria-selected", !rep);
    $(".scroll").scrollTop = 0;
  }

  // ---------- Événements ----------
  $("#tabReport").addEventListener("click", function () { show("report"); });
  $("#tabHelp").addEventListener("click", function () { show("help"); });
  $("#micBtn").addEventListener("click", function () { if (recording) stopRec(); else startRec(); });
  $("#audioRemove").addEventListener("click", function () { clearAudio(); $("#recHint").textContent = "Pour celles qui préfèrent parler. ⚠️ Une voix peut être reconnue."; });
  $("#consent").addEventListener("change", refreshSend);
  $("#sendBtn").addEventListener("click", send);
  $("#doneClose").addEventListener("click", function () { $("#done").hidden = true; show("report"); });
  $("#exitBtn").addEventListener("click", quickExit);
  $("#listenReport").addEventListener("click", function () {
    speak("Décris un fait. Tu restes anonyme : pas de nom, pas de numéro. Ton signalement part en confidence, il n'est jamais public. Choisis le type de fait, puis, si tu veux, écris ou parle avec le micro.");
  });
  $("#listenIntro").addEventListener("click", function () {
    speak("Bienvenue sur GBÈ. Signaler en confidence, trouver de l'aide. Tu es anonyme : aucun compte, aucun nom, aucun numéro. Ton signalement n'est jamais public. Le bouton Quitter, en haut, ferme l'application d'un geste si quelqu'un approche.");
  });
  // Touche Échap = sortie rapide (sur clavier)
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") quickExit(); });

  // ---------- Init ----------
  buildCats(); buildZones(); buildGuides(); refreshSend();
  if (!lget(LS.seen, false)) { $("#intro").hidden = false; }
  $("#introClose").addEventListener("click", function () { $("#intro").hidden = true; lset(LS.seen, true); });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
