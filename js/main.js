// スマホメニュー
const toggle = document.getElementById("menuToggle");
const gnav = document.getElementById("gnav");
toggle.addEventListener("click", () => {
  const open = gnav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
gnav.addEventListener("click", e => {
  if (e.target.tagName === "A") { gnav.classList.remove("open"); toggle.setAttribute("aria-expanded", false); }
});

// 献立表：後ろの紙をタップすると手前に出す。手前の紙をタップすると画像を開く
(() => {
  const cards = [...document.querySelectorAll("#kondateStack .kondate")];
  const openBtn = document.getElementById("kondateOpen");
  const hint = document.getElementById("kondateHint");
  const defaultHint = hint.textContent;
  let front = cards[0];

  const show = card => {
    front = card;
    // 選んだ紙を手前に、残りは新しい順のまま後ろに並べる
    [card, ...cards.filter(c => c !== card)].forEach((c, i) => {
      c.style.setProperty("--pos", i);
      c.classList.toggle("is-front", i === 0);
    });
    openBtn.setAttribute("href", card.getAttribute("href"));
    const past = card !== cards[0];
    hint.classList.toggle("is-past", past);
    hint.textContent = past ? `${card.dataset.title}の献立表を表示しています。` : defaultHint;
  };
  cards.forEach(card => card.addEventListener("click", e => {
    if (card === front || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    show(card);
  }));

  // 「今月の献立.jpg」（拡張子が小文字）で置かれた場合も表示できるようにする
  const img = document.querySelector("img[data-kondate]");
  const retry = () => {
    if (img.dataset.retried) return;
    img.dataset.retried = "1";
    const src = img.getAttribute("src").replace(/\.JPG$/, ".jpg");
    img.src = src;
    cards[0].setAttribute("href", src);
    show(front);
  };
  img.addEventListener("error", retry);
  if (img.complete && img.naturalWidth === 0) retry();

  if (cards.length < 2) hint.hidden = true;
  show(front);
})();

// カード型スライダー（写真の一覧は tools/update_gallery.py が index.html に書き出す）
(() => {
  const track = document.getElementById("slTrack");
  const bar = document.getElementById("slBar");
  const idxEl = document.getElementById("slIdx");
  const prev = document.querySelector(".sl-btn.prev");
  const next = document.querySelector(".sl-btn.next");
  const cards = [...track.querySelectorAll(".sl-card")];
  if (cards.length < 2) return;

  document.getElementById("slTotal").textContent = cards.length;

  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const maxScroll = () => track.scrollWidth - track.clientWidth;
  const currentIndex = () => Math.round(track.scrollLeft / step());
  const goTo = i => track.scrollTo({ left: Math.max(0, Math.min(i, cards.length - 1)) * step(), behavior: "smooth" });

  const update = () => {
    const atEnd = track.scrollLeft >= maxScroll() - 4;
    const i = atEnd ? cards.length - 1 : currentIndex();
    idxEl.textContent = i + 1;
    bar.style.width = ((i + 1) / cards.length * 100) + "%";
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = atEnd;
  };
  let ticking = false;
  track.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });

  prev.addEventListener("click", () => { goTo(currentIndex() - 1); restart(); });
  next.addEventListener("click", () => { goTo(currentIndex() + 1); restart(); });
  track.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(currentIndex() + 1); restart(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(currentIndex() - 1); restart(); }
  });

  // 自動再生：最後まで行ったら先頭へ戻る（ホバー・操作中は止める）
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer = null, paused = false;
  const restart = () => {
    clearInterval(timer);
    if (reduce) return;
    timer = setInterval(() => {
      if (paused || document.hidden) return;
      if (track.scrollLeft >= maxScroll() - 4) track.scrollTo({ left: 0, behavior: "smooth" });
      else goTo(currentIndex() + 1);
    }, 3500);
  };
  const slider = track.closest(".slider-wrap");
  slider.addEventListener("mouseenter", () => paused = true);
  slider.addEventListener("mouseleave", () => paused = false);
  slider.addEventListener("focusin", () => paused = true);
  slider.addEventListener("focusout", () => paused = false);
  track.addEventListener("touchstart", () => { paused = true; }, { passive: true });
  track.addEventListener("touchend", () => { paused = false; restart(); }, { passive: true });

  update();
  restart();
})();
