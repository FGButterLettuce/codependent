const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sheets = new Map();
const running = new Map();
const visible = new Set();
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) visible.add(target);
    else {
      visible.delete(target);
      running.get(target)?.();
      if (target === $(".wall")) clearConfetti();
    }
  }
});
function stopAll() {
  for (const stop of running.values()) stop();
  clearConfetti();
}
document.addEventListener("visibilitychange", stopAll);
reduced.addEventListener("change", stopAll);

// The app packs the same transitions into each eight-column sheet.
const poses = {
  thinking: [1, 9, 13],
  done: [3, 20, 25],
  amused: [5, 32, 37],
  surprised: [6, 38, 43],
  skeptical: [7, 44, 48],
  confused: [8, 49, 53],
};
async function react(img, pose) {
  running.get(img)?.();
  if (reduced.matches || document.hidden || !visible.has(img)) return;
  const src = img.src.replace("/faces/", "/sheets/");
  if (!sheets.has(src)) {
    const sheet = new Image();
    sheet.src = src;
    sheets.set(src, sheet);
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  let timer;
  function stop() {
    clearTimeout(timer);
    canvas.remove();
    img.style.visibility = "";
    running.delete(img);
  }
  running.set(img, stop);
  const sheet = sheets.get(src);
  try {
    await sheet.decode();
  } catch {
    if (running.get(img) === stop) stop();
    return;
  }
  if (running.get(img) !== stop) return;
  img.after(canvas);
  img.style.visibility = "hidden";
  const [end, start, last] = poses[pose];
  const frames = Array.from({ length: last - start + 1 }, (_, i) => start + i);
  const sequence = [...frames, end, ...frames.reverse()];
  function draw() {
    if (!sequence.length) return stop();
    const cell = sequence.shift();
    ctx.drawImage(sheet, (cell % 8) * 128, Math.floor(cell / 8) * 128, 128, 128, 0, 0, 128, 128);
    timer = setTimeout(draw, cell === end ? 730 : 42);
  }
  draw();
}

document.querySelectorAll(".float img").forEach((img, i) => {
  const button = document.createElement("button");
  const name = img.src.split("/").pop().split(".")[0];
  button.setAttribute("aria-label", "Make " + name + " react");
  img.replaceWith(button);
  button.append(img);
  observer.observe(img);
  const play = () =>
    react(img, ["amused", "skeptical", "surprised", "confused", "done", "thinking"][i]);
  button.onclick = play;
  button.onpointerenter = (e) => {
    if (e.pointerType === "mouse") play();
  };
  function update() {
    button.disabled = reduced.matches;
    button.style.cursor = reduced.matches ? "default" : "";
  }
  reduced.addEventListener("change", update);
  update();
});
const agent = $(".agent img");
const portrait = document.createElement("span");
portrait.className = "portrait";
agent.replaceWith(portrait);
portrait.append(agent);
observer.observe(agent);
observer.observe($(".wall"));
const reply = $("#reply"),
  picker = $("#picker"),
  pick = $("#pick");
let away = false,
  builds = 0,
  timer;
function say(text, pose) {
  clearTimeout(timer);
  reply.textContent = text;
  react(agent, pose);
}
function clearConfetti() {
  document.querySelectorAll(".piece").forEach((piece) => piece.remove());
}
function celebrate() {
  if (reduced.matches || document.hidden || !visible.has($(".wall"))) return;
  clearConfetti();
  for (let i = 0; i < 54; i++) {
    const piece = document.createElement("span");
    piece.className = "piece";
    piece.style.background = ["#ff377e", "#ffc200", "#7351fa", "#00cdb4", "#ff592e"][i % 5];
    $(".wall").append(piece);
    const x = Math.random() * 110 - 55;
    const y = 160 + Math.random() * 210;
    piece.animate(
      [
        { transform: "translateY(0)", easing: "ease-out" },
        {
          transform: "translate(" + x * 0.65 + "vw,-" + y + "px) rotate(300deg)",
          offset: 0.42,
          easing: "ease-in",
        },
        { transform: "translate(" + x + "vw,30px) rotate(740deg)" },
      ],
      1100 + Math.random() * 650,
    ).onfinish = () => piece.remove();
  }
}
$("#build").onclick = () => {
  say("Building…", "thinking");
  timer = setTimeout(() => {
    builds++;
    say(
      builds % 2
        ? "Build passed. There goes the confetti!"
        : "Passed again. It’s in the keyboard now.",
      "done",
    );
    celebrate();
  }, 1050);
};
function presence(out) {
  away = out;
  $(".agent").classList.toggle("away", away);
  $("#away").textContent = away ? "Bring back" : "Shoo Walter";
  $("#build").disabled = away;
  say(away ? "Finally. Some quiet." : "What now.", away ? "amused" : "skeptical");
}
$("#away").onclick = () => presence(!away);
$("#clap").onclick = () => {
  if (away) presence(false);
  else say("Oh. For me.", "surprised");
};
function closePicker(focus = false) {
  picker.hidden = true;
  pick.setAttribute("aria-expanded", "false");
  if (focus) pick.focus();
}
pick.onclick = () => {
  if (!picker.hidden) return closePicker();
  if (!picker.childElementCount) {
    for (const name of "grit peep huff snooze chief glint scrappy drip mono pop smooch gloom loop slick echo snip yolk flint pip brace frost kettle dot trio".split(
      " ",
    )) {
      const button = document.createElement("button");
      const img = new Image(42, 42);
      img.alt = button.title = name[0].toUpperCase() + name.slice(1);
      img.src = "faces/" + name + ".webp";
      button.append(img);
      button.setAttribute("aria-pressed", img.src === agent.src);
      button.onclick = () => {
        running.get(agent)?.();
        agent.src = $("#pick img").src = img.src;
        picker.querySelector("[aria-pressed=true]").setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        closePicker(true);
        if (!away) react(agent, "amused");
      };
      picker.append(button);
    }
  }
  picker.hidden = false;
  pick.setAttribute("aria-expanded", "true");
  picker.querySelector("[aria-pressed=true]").focus();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !picker.hidden) closePicker(true);
});
for (const event of ["click", "focusin"])
  document.addEventListener(event, (e) => {
    if (!picker.contains(e.target) && !pick.contains(e.target)) closePicker();
  });
$(".controls").hidden = false;
