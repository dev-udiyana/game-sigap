"use strict";

const byId = (id) => document.getElementById(id);

const screens = {
  intro: byId("intro"),
  scene: byId("scene"),
  complete: byId("complete"),
};
const board = byId("board");
const route = byId("route");
const routeToDestination = [byId("route-bridge"), byId("route-end")];
const worm = byId("worm");
const target = byId("target");
const instruction = byId("instruction");
const cardTemplate = byId("card-template").content.firstElementChild;
const cards = sigapScenes[0].choices.map(() => byId("cards").appendChild(cardTemplate.cloneNode(true)));
const progress = sigapScenes.map(() => byId("progress-track").appendChild(document.createElement("i")));
const feedback = byId("feedback");
const feedbackButton = byId("feedback-button");
const summary = byId("sigap-summary");
const summaryButton = byId("show-sigap");
const sound = byId("sound");
const announcement = byId("announcement");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const choiceInstruction = "Geser kartu ke target, atau ketuk kartu lalu target.";

let phase = "intro";
let sceneIndex = 0;
let selection = null;
let gesture = null;
let suppressCardClick = false;
let movementFrame = 0;
let muted = false;

function setIcon(element, icon) {
  element.querySelector("use").setAttribute("href", "#i-" + icon);
}

function showScreen(name) {
  for (const [key, screen] of Object.entries(screens)) {
    screen.hidden = key !== name;
  }
}

function setTarget(label, icon = "drop") {
  target.querySelector("span").textContent = label;
  setIcon(target, icon);
}

function displayScene() {
  const scene = sigapScenes[sceneIndex];
  showScreen("scene");
  board.dataset.theme = scene.id;
  byId("progress-label").textContent = "Adegan " + (sceneIndex + 1) + " dari " + sigapScenes.length;
  byId("scene-title").textContent = scene.title;
  byId("situation").textContent = scene.situation;
  byId("route-label").textContent = scene.route;
  for (const [key, endpoint] of Object.entries({ origin: scene.origin, destination: scene.destination })) {
    byId(key + "-label").textContent = endpoint.label;
    setIcon(board.querySelector("." + key), endpoint.icon);
  }
  cards.forEach((card, index) => {
    card.querySelector(".action-text").textContent = scene.choices[index].label;
  });
  startApproach();
}

function startApproach({ focusCard = false } = {}) {
  phase = "moving";
  delete board.dataset.arrived;
  selectCard(null);
  setTarget("Taruh di sini");
  updateSceneControls();
  byId("scene-title").focus({ preventScroll: true });
  animateWorm([route], sceneIndex === 0 ? 2250 : 1900, () => allowChoice({ focusCard }));
}

function updateSceneControls() {
  board.dataset.phase = phase;
  const inFeedback = phase === "feedbackCorrect" || phase === "feedbackIncorrect";
  byId("actions").hidden = inFeedback;
  feedback.hidden = !inFeedback;
  target.disabled = phase !== "awaitingChoice";
  cards.forEach((card) => { card.disabled = phase !== "awaitingChoice"; });
  progress.forEach((segment, index) => {
    segment.classList.toggle("current", index === sceneIndex && phase !== "feedbackCorrect");
    segment.classList.toggle("solved", index < sceneIndex || (index === sceneIndex && phase === "feedbackCorrect"));
  });
  if (phase === "moving") instruction.textContent = "Cacing sedang mendekati jalur…";
}

function animateWorm(paths, duration, onFinish) {
  cancelAnimationFrame(movementFrame);
  const segments = paths.map((path) => ({ path, length: path.getTotalLength() }));
  const distance = segments.reduce((sum, { length }) => sum + length, 0);
  let started;

  function draw(fraction) {
    let remaining = distance * fraction;
    for (const { path, length } of segments) {
      if (remaining <= length || path === paths.at(-1)) {
        const point = path.getPointAtLength(remaining);
        worm.style.left = (point.x / 4) + "%";
        worm.style.top = point.y + "%";
        return;
      }
      remaining -= length;
    }
  }

  function finish() {
    delete board.dataset.crawling;
    onFinish();
  }

  function advance(time) {
    started ??= time;
    const fraction = Math.min((time - started) / duration, 1);
    const ease = fraction * fraction * (3 - 2 * fraction);
    draw(.2 * fraction + .8 * ease);
    if (fraction === 1) {
      finish();
    } else {
      movementFrame = requestAnimationFrame(advance);
    }
  }
  if (reducedMotion.matches) {
    draw(1);
    finish();
  } else {
    board.dataset.crawling = "";
    draw(0);
    movementFrame = requestAnimationFrame(advance);
  }
}

function allowChoice({ focusCard = false } = {}) {
  phase = "awaitingChoice";
  selectCard(null);
  setTarget("Taruh di sini");
  updateSceneControls();
  announcement.textContent = "Cacing berhenti. " + choiceInstruction;
  if (focusCard && document.activeElement === byId("scene-title")) {
    cards[0].focus({ preventScroll: true });
  }
}

function selectCard(index) {
  selection = index;
  cards.forEach((card, position) => card.setAttribute("aria-pressed", String(index === position)));
  board.toggleAttribute("data-ready", index !== null);
  instruction.textContent = index === null ? choiceInstruction : "Kartu dipilih. Ketuk target untuk menaruhnya.";
}

function submitCard(index) {
  if (phase !== "awaitingChoice") return;
  const scene = sigapScenes[sceneIndex];
  const { correct = false, feedback: message } = scene.choices[index];
  phase = correct ? "feedbackCorrect" : "feedbackIncorrect";
  selectCard(null);
  if (correct) setTarget(scene.success?.target ?? "Terputus!", "check");
  feedback.dataset.result = correct ? "correct" : "incorrect";
  byId("feedback-title").textContent = correct ? (scene.success?.title ?? "Jalur terputus!") : "Kurang tepat";
  byId("feedback-text").textContent = message;
  setIcon(feedback, correct ? "check" : "retry");
  feedbackButton.querySelector("span").textContent = correct ? "Lanjut" : "Coba lagi";
  setIcon(feedbackButton, correct ? "arrow" : "retry");
  updateSceneControls();
  sigapAudio.playEffect(correct ? "correct" : "try-again");
  byId("feedback-title").focus({ preventScroll: true });
  if (!correct) {
    animateWorm(routeToDestination, 1450, () => { board.dataset.arrived = ""; });
  }
}

function hitTarget(x, y) {
  const box = target.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function startDrag(event, index) {
  if (event.button !== 0 || !event.isPrimary || phase !== "awaitingChoice" || gesture) return;
  const card = cards[index];
  const box = card.getBoundingClientRect();
  suppressCardClick = false;
  gesture = {
    index,
    card,
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    offsetX: event.clientX - box.left,
    offsetY: event.clientY - box.top,
    width: box.width,
    height: box.height,
    copy: null,
  };
  card.setPointerCapture(event.pointerId);
}

function dragCard(event) {
  if (!gesture || gesture.id !== event.pointerId) return;
  const { clientX: x, clientY: y } = event;
  if (!gesture.copy) {
    if (Math.hypot(gesture.x - x, gesture.y - y) < 8) return;
    selectCard(null);
    sigapAudio.playEffect("pick-up");
    const copy = gesture.card.cloneNode(true);
    copy.classList.add("drag-copy");
    copy.setAttribute("aria-hidden", "true");
    copy.tabIndex = -1;
    copy.style.width = gesture.width + "px";
    copy.style.height = gesture.height + "px";
    gesture.copy = copy;
    gesture.card.dataset.dragging = "";
    document.body.append(copy);
  }
  gesture.copy.style.transform = "translate3d(" + (x - gesture.offsetX) + "px," + (y - gesture.offsetY) + "px,0)";
  board.toggleAttribute("data-hover", hitTarget(x, y));
}

function clearDrag(event) {
  if (!gesture || (event && gesture.id !== event.pointerId)) return;
  const { id, index, card, copy } = gesture;
  gesture = null;
  if (card.hasPointerCapture(id)) card.releasePointerCapture(id);
  if (!copy) return;
  copy.remove();
  delete card.dataset.dragging;
  delete board.dataset.hover;
  suppressCardClick = true;
  if (event?.type === "pointerup" && hitTarget(event.clientX, event.clientY)) {
    submitCard(index);
  } else if (event?.type === "pointerup") {
    instruction.textContent = "Kartu kembali. Taruh kartu di jalur yang menyala.";
    announcement.textContent = instruction.textContent;
  }
}

function showEnding() {
  phase = "complete";
  sigapAudio.playEffect("finish");
  sigapAudio.stopMusic({ fade: true });
  showScreen("complete");
  byId("complete-title").focus({ preventScroll: true });
}

function resetGame() {
  cancelAnimationFrame(movementFrame);
  clearDrag();
  sigapAudio.stopMusic();
  sceneIndex = 0;
  phase = "intro";
  selection = null;
  announcement.textContent = "";
  byId("reminder").hidden = true;
  byId("reminder").textContent = "";
  summary.hidden = true;
  summaryButton.hidden = true;
  summaryButton.setAttribute("aria-expanded", "false");
  document.querySelectorAll(".pledge input").forEach((input) => { input.checked = false; });
  showScreen("intro");
  window.scrollTo(0, 0);
  byId("start").focus({ preventScroll: true });
}

function populateEnding() {
  sigapPledges.forEach(({ action, label, reminder }) => {
    const choice = document.createElement("label");
    choice.className = "pledge";
    choice.dataset.color = sigapActions[action].color;
    choice.innerHTML = '<input type="radio" name="pledge"><span class="action-icon"><svg aria-hidden="true"><use></use></svg></span><span></span>';
    choice.lastElementChild.textContent = label;
    setIcon(choice, sigapActions[action].icon);
    choice.querySelector("input").addEventListener("change", () => {
      byId("reminder").hidden = false;
      byId("reminder").textContent = reminder;
      summaryButton.hidden = false;
    });
    byId("pledge-options").append(choice);
  });
  sigapSummary.forEach(([letter, text]) => {
    const item = document.createElement("li");
    const initial = document.createElement("strong");
    initial.textContent = letter;
    initial.setAttribute("aria-hidden", "true");
    item.append(initial, document.createTextNode(text));
    byId("sigap-list").append(item);
  });
  byId("transmission-note").textContent = sigapTransmissionNote;
}

cards.forEach((card, index) => {
  card.addEventListener("pointerdown", (event) => startDrag(event, index));
  card.addEventListener("lostpointercapture", clearDrag);
  card.addEventListener("click", (event) => {
    if (event.detail && suppressCardClick) {
      suppressCardClick = false;
      return;
    }
    if (phase !== "awaitingChoice") return;
    const nextSelection = selection === index ? null : index;
    selectCard(nextSelection);
    if (nextSelection !== null) {
      sigapAudio.playEffect("pick-up");
      announcement.textContent = instruction.textContent;
      if (!event.detail) target.focus({ preventScroll: true });
    }
  });
});

document.addEventListener("pointermove", dragCard);
document.addEventListener("pointerup", clearDrag);
document.addEventListener("pointercancel", clearDrag);
window.addEventListener("blur", () => clearDrag());

target.addEventListener("click", () => {
  if (phase !== "awaitingChoice") return;
  if (selection === null) {
    instruction.textContent = "Pilih satu kartu dulu, lalu ketuk target.";
    announcement.textContent = instruction.textContent;
    return;
  }
  submitCard(selection);
});

byId("start").addEventListener("click", () => {
  if (phase !== "intro") return;
  sigapAudio.startMusic();
  displayScene();
});
feedbackButton.addEventListener("click", () => {
  if (phase === "feedbackIncorrect") {
    startApproach({ focusCard: true });
  } else if (phase === "feedbackCorrect") {
    if (sceneIndex + 1 === sigapScenes.length) {
      showEnding();
    } else {
      sceneIndex++;
      displayScene();
    }
  }
});
byId("restart").addEventListener("click", resetGame);
summaryButton.addEventListener("click", () => {
  summary.hidden = !summary.hidden;
  summaryButton.setAttribute("aria-expanded", String(!summary.hidden));
  if (!summary.hidden) byId("sigap-title").focus();
});
sound.addEventListener("click", () => {
  muted = !muted;
  sigapAudio.setMuted(muted);
  sound.querySelector("span").textContent = muted ? "Suara: Mati" : "Suara: Hidup";
  setIcon(sound, muted ? "mute" : "sound");
});

document.addEventListener("visibilitychange", () => { if (document.hidden) clearDrag(); });
populateEnding();
