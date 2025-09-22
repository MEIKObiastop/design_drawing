document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("designCanvas");
  if (!canvas) return console.error("canvas not found");
  const ctx = canvas.getContext("2d");

  // レイヤ管理: body は Image、parts はカテゴリごとの Image を保持
  const layers = {
    body: null,
    collar: null,
    sleeve: null,
    bottom: null
  };

  // ヘルパー: src からカテゴリを推測 (例 /img/collar/1.png -> 'collar')
  function getCategoryFromSrc(src) {
    try {
      const m = src && src.match(/\/img\/([^\/]+)\//);
      return m ? m[1] : null;
    } catch (e) {
      return null;
    }
  }

  // 全再描画（body -> collar -> sleeve -> bottom）
  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (layers.body) ctx.drawImage(layers.body, 0, 0, canvas.width, canvas.height);
    if (layers.collar) ctx.drawImage(layers.collar, 0, 0, canvas.width, canvas.height);
    if (layers.sleeve) ctx.drawImage(layers.sleeve, 0, 0, canvas.width, canvas.height);
    if (layers.bottom) ctx.drawImage(layers.bottom, 0, 0, canvas.width, canvas.height);
  }

  // body をロードしてセット
  (function loadBody() {
    const img = new Image();
    img.src = window.bodyImage || "/img/body.png";
    img.crossOrigin = "anonymous";
    img.onload = () => {
      layers.body = img;
      redraw();
    };
    img.onerror = (e) => {
      console.error("body load failed:", img.src, e);
    };
  })();

  // サムネイルの選択状態を更新するヘルパー
  function markSelectedThumbnail(src) {
    // 対象となるサムネイル領域をまとめて選択
    document.querySelectorAll('.sidebar .part, .partsArea .part, .parts-row .part').forEach(el => {
      if (!el) return;
      const elSrc = el.getAttribute('src') || el.src || '';
      if (elSrc === src) el.classList.add('selected');
      else el.classList.remove('selected');
    });
  }

  // addPart: onclick から呼ばれる。src からカテゴリを推測してそのカテゴリだけを上書き
  window.addPart = function(src) {
    if (!src) return;
    const cat = getCategoryFromSrc(src);
    if (!cat || !["collar", "sleeve", "bottom"].includes(cat)) {
      console.warn("Unknown part category for src:", src);
      return;
    }
    const img = new Image();
    img.src = src;
    img.crossOrigin = "anonymous";
    img.onload = () => {
      layers[cat] = img; // 同カテゴリは上書き
      redraw();
      markSelectedThumbnail(src);
    };
    img.onerror = (e) => {
      console.error("part load failed:", src, e);
    };
  };

  // 追加ユーティリティ: 指定カテゴリをクリアする
  window.clearPart = function(category) {
    if (!["collar", "sleeve", "bottom"].includes(category)) return;
    layers[category] = null;
    redraw();
    document.querySelectorAll('.sidebar .part, .partsArea .part, .parts-row .part').forEach(el => {
      if (!el) return;
      const c = getCategoryFromSrc(el.getAttribute('src') || el.src || '');
      if (c === category) el.classList.remove('selected');
    });
  };

  // -----------------------
  // タブ切替とサムネイル描画ロジック
  // -----------------------

  const tabs = document.querySelectorAll('.verticalTabs .tab');
  const partsRow = document.getElementById('partsRow');
  const partsTitle = document.getElementById('partsTitle');

  // parts データの取得優先順:
  // 1) サーバから埋められた window.partsData があれば利用
  // 2) DOM の初期出力（.parts-row .part）から収集
  // 3) 空の配列（安全策）
  const partsData = window.partsData || collectInitialListsFromDOM();

  function collectInitialListsFromDOM() {
    const lists = { collar: [], sleeve: [], bottom: [] };
    document.querySelectorAll('.parts-row .part, .partsArea .part, .sidebar .part').forEach(el => {
      const src = el.getAttribute('src') || el.src || '';
      const c = getCategoryFromSrc(src);
      if (c && lists[c] && !lists[c].includes(src)) lists[c].push(src);
    });
    return lists;
  }

  // サムネイルをカテゴリごとにレンダリング
  function renderThumbnailsFor(category, srcList) {
    if (!partsRow || !partsTitle) return;
    partsTitle.textContent = category === 'collar' ? '衿' : category === 'sleeve' ? '袖' : 'ボトムス';
    partsRow.innerHTML = '';
    (srcList || []).forEach(src => {
      const img = document.createElement('img');
      img.className = 'part';
      img.src = src;
      img.setAttribute('loading', 'lazy');
      img.onclick = () => addPart(src);
      partsRow.appendChild(img);
    });

    // 表示後、現在選択されているパーツがあれば選択状態を反映
    const currentSrc = category === 'collar' ? layers.collar?.src
                       : category === 'sleeve' ? layers.sleeve?.src
                       : category === 'bottom' ? layers.bottom?.src
                       : null;
    if (currentSrc) markSelectedThumbnail(currentSrc);
  }

  // タブのイベント登録
  if (tabs && tabs.length && partsRow) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.setAttribute('aria-pressed', 'false'));
        tab.setAttribute('aria-pressed', 'true');
        const cat = tab.dataset.cat;
        renderThumbnailsFor(cat, partsData[cat] || []);
      });
    });

    // 初期表示: aria-pressed="true" のタブを優先、なければ collar
    const active = Array.from(tabs).find(t => t.getAttribute('aria-pressed') === 'true') || tabs[0];
    if (active) {
      const cat = active.dataset.cat || 'collar';
      renderThumbnailsFor(cat, partsData[cat] || []);
    }
  } else {
    // タブ要素が無い場合、partsData の collar を初期描画（フォールバック）
    if (partsRow) renderThumbnailsFor('collar', partsData['collar'] || []);
  }


  // --- 保存ボタン機能追加（DOMContentLoaded 内） ---
    const saveBtn = document.getElementById('saveImageBtn');

    function updateSaveButtonState() {
    // 保存可能条件：少なくとも body レイヤがある（必要なら他条件を追加）
    const enabled = !!layers.body;
    if (!saveBtn) return;
    saveBtn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
    saveBtn.disabled = !enabled;
    }

    // 実際にキャンバスを画像としてダウンロードする処理
    function downloadCanvasImage(filename = 'design.png') {
    if (!canvas) return;
    try {
        // PNG データを取得
        const dataUrl = canvas.toDataURL('image/png');
        // 一時的なアンカーを作ってクリックでダウンロード
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
    } catch (e) {
        console.error('Failed to download canvas image', e);
    }
    }

    // ボタンイベント
    if (saveBtn) {
    saveBtn.addEventListener('click', () => {
        if (saveBtn.getAttribute('aria-disabled') === 'true') return;
        // ファイル名に日付を入れる例
        const ts = new Date().toISOString().replace(/[:.]/g, '-');
        downloadCanvasImage(`design-${ts}.png`);
    });
    }

    // 呼び出しタイミング：レイヤ更新後や初期ロード後にボタン状態を更新する
    // 既存の redraw 呼び出し箇所の直後に updateSaveButtonState() を呼ぶのが確実です。
    // 例：img.onload の中や clearPart の末尾で既に redraw() を呼んでいるので、その直後に以下を入れてください。
    const originalRedraw = redraw;
    redraw = function() {
    originalRedraw();
    updateSaveButtonState();
    };
    // もし上書きを避けたい場合は、loadBody.onload, addPart の img.onload, clearPart の末尾に直接 updateSaveButtonState(); を追加してください。
    updateSaveButtonState(); // 初期チェック



  // Accessibility: キーボード操作（Enter/Space でタブ切替）
  if (tabs && tabs.length) {
    tabs.forEach(tab => {
      tab.setAttribute('role', 'tab');
      tab.tabIndex = 0;
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          tab.click();
        }
      });
    });
  }
});
