document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("designCanvas");
  if (!canvas) return console.error("canvas not found");
  const ctx = canvas.getContext("2d");

  // レイヤ管理
  const layers = { body: null, collar: null, sleeve: null, bottom: null };

  // ------------------------
  // 全レイヤ再描画
  // ------------------------
  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (layers.body) ctx.drawImage(layers.body, 0, 0, canvas.width, canvas.height);
    if (layers.collar) ctx.drawImage(layers.collar, 0, 0, canvas.width, canvas.height);
    if (layers.sleeve) ctx.drawImage(layers.sleeve, 0, 0, canvas.width, canvas.height);
    if (layers.bottom) ctx.drawImage(layers.bottom, 0, 0, canvas.width, canvas.height);
    updateSaveButtonState();
  }

  // ------------------------
  // body をロード
  // ------------------------
  function loadBody() {
    const img = new Image();
    img.src = window.bodyImage || "./img/body.png";
    img.onload = () => {
      layers.body = img;
      redraw();
    };
    img.onerror = (e) => console.error("body load failed:", img.src, e);
  }

  // ------------------------
  // パーツ追加
  // ------------------------
  window.addPart = function(src) {
    if (!src) return;
    const cat = src.match(/\/img\/([^\/]+)\//)?.[1];
    if (!cat || !["collar","sleeve","bottom"].includes(cat)) return;

    const img = new Image();
    img.src = src;
    img.onload = () => {
      layers[cat] = img;
      redraw();
      markSelectedThumbnail(src);
    };
  };

  // ------------------------
  // サムネイル選択状態
  // ------------------------
  function markSelectedThumbnail(src) {
    document.querySelectorAll(".parts-row .part").forEach(el => {
      el.classList.toggle("selected", el.src.includes(src));
    });
  }

  // ------------------------
  // タブ切替とサムネイル表示
  // ------------------------
  const tabs = document.querySelectorAll(".verticalTabs .tab");
  const partsRow = document.getElementById("partsRow");
  const partsTitle = document.getElementById("partsTitle");

  function renderThumbnailsFor(category) {
    if (!partsRow || !partsTitle) return;
    partsTitle.textContent = category === "collar" ? "衿" :
                             category === "sleeve" ? "袖" : "ボトムス";
    partsRow.innerHTML = "";

    (window.partsData[category] || []).forEach(src => {
      const img = document.createElement("img");
      img.className = "part";
      img.src = src;
      img.onclick = () => addPart(src);
      partsRow.appendChild(img);
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.setAttribute("aria-pressed", "false"));
      tab.setAttribute("aria-pressed", "true");
      renderThumbnailsFor(tab.dataset.cat);
    });
  });

  // 初期表示
  const active = Array.from(tabs).find(t => t.getAttribute("aria-pressed") === "true") || tabs[0];
  renderThumbnailsFor(active.dataset.cat);

  // ------------------------
  // 保存ボタン
  // ------------------------
  const saveBtn = document.getElementById("saveImageBtn");

  function updateSaveButtonState() {
    if (!saveBtn) return;
    // どれかのレイヤが存在すれば有効化する
    const hasAnyLayer = Object.values(layers).some(v => !!v);
    saveBtn.disabled = !hasAnyLayer;
    saveBtn.setAttribute("aria-disabled", hasAnyLayer ? "false" : "true");
  }


  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      if (saveBtn.disabled) return;
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `design-${Date.now()}.png`;
      document.body.appendChild(a); // ←ここが重要
      a.click();
      a.remove();
    });
  }

  // ------------------------
  // キーボード操作（アクセシビリティ）
  // ------------------------
  if (tabs && tabs.length) {
    tabs.forEach(tab => {
      tab.setAttribute("role", "tab");
      tab.tabIndex = 0;
      tab.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          tab.click();
        }
      });
    });
  }

  // 初期ロード
  loadBody();
});

