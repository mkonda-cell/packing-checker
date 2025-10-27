/* Travel Packing Checker - GitHub Pages ready
 * - Static HTML/CSS/JS only
 * - Persists to localStorage
 * - Export/Import via JSON
 */
(function(){
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];

  // ----- Storage helpers -----
  const STORAGE_KEY = 'packing.list.v1';
  const META_KEY = 'packing.meta.v1';
  const save = (list, meta) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    localStorage.setItem(META_KEY, JSON.stringify(meta));
    updateSummary();
  };
  const load = () => {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      const meta = JSON.parse(localStorage.getItem(META_KEY) || '{"template":"domestic"}');
      return { list, meta };
    } catch(e){
      console.error('Failed to parse localStorage', e);
      return { list: [], meta: { template: 'domestic' } };
    }
  };

  // ----- ID generator -----
  const rid = () => Math.random().toString(36).slice(2, 10);

  // ----- Templates -----
  const templateItems = {
    domestic: {
      name: '国内旅行',
      sections: {
        '書類': ['現金/カード', '身分証（免許/マイナンバー）', '交通系IC', '宿泊情報', '日程メモ'],
        '衣類': ['上着', 'Tシャツ', '下着', '靴下', '寝間着', 'ハンカチ/タオル'],
        '洗面・衛生': ['歯ブラシ', '歯磨き粉', 'ヘアブラシ', '化粧品', 'マスク', 'ウェットティッシュ'],
        '電子機器': ['スマホ', '充電器', 'モバイルバッテリー', 'イヤホン'],
        '薬・健康': ['常備薬', '絆創膏'],
        'その他': ['折りたたみ傘', 'ビニール袋', '小型バッグ']
      }
    },
    international: {
      name: '海外旅行',
      sections: {
        '書類': ['パスポート', '航空券/搭乗券', 'ESTA/ビザ', '海外旅行保険', '現地通貨', 'クレジットカード'],
        '衣類': ['上着', 'Tシャツ', '下着', '靴下', '洗濯袋'],
        '洗面・衛生': ['歯ブラシ/歯磨き粉', 'シャンプー類（機内は容量注意）', '化粧品', '日焼け止め'],
        '電子機器': ['スマホ', '充電器', 'モバイルバッテリー', '変換プラグ', 'USBハブ'],
        '薬・健康': ['常備薬', '整腸剤', '酔い止め'],
        'その他': ['首枕', 'アイマスク', 'ボールペン', 'エコバッグ']
      }
    },
    hiking: {
      name: '登山・アウトドア',
      sections: {
        '書類': ['登山計画書', '現金', '身分証'],
        '衣類': ['レインウェア', 'ベースレイヤー', 'ミドルレイヤー', '防寒具', '替え靴下'],
        '洗面・衛生': ['タオル', 'トイレットペーパー', '日焼け止め'],
        '電子機器': ['スマホ', 'ヘッドライト', 'モバイルバッテリー', 'GPS/地図'],
        '薬・健康': ['救急セット', '常備薬', '虫除け'],
        'その他': ['水', '行動食', '帽子', '手袋', 'ストック', '地図/コンパス']
      }
    },
    business: {
      name: '出張',
      sections: {
        '書類': ['名刺', '交通/宿泊チケット', '会議資料', '領収書入れ'],
        '衣類': ['スーツ/ジャケット', 'シャツ', 'ネクタイ/ベルト', '靴下', '寝間着'],
        '洗面・衛生': ['歯ブラシ', '化粧品/整髪料'],
        '電子機器': ['ノートPC', 'ACアダプタ', 'マウス', 'スマホ', '充電器'],
        '薬・健康': ['常備薬'],
        'その他': ['印鑑', '折りたたみ傘']
      }
    },
    blank: {
      name: '空のリスト',
      sections: {
        '書類': [], '衣類': [], '洗面・衛生': [], '電子機器': [], '薬・健康': [], 'その他': []
      }
    }
  };

  // Convert template to list array
  function createListFromTemplate(key){
    const t = templateItems[key] || templateItems.domestic;
    const list = [];
    for (const [section, names] of Object.entries(t.sections)){
      for (const name of names){
        list.push({ id: rid(), section, name, qty: 1, checked: false });
      }
    }
    return list;
  }

  // ----- State -----
  let { list, meta } = load();
  if (!list.length) {
    list = createListFromTemplate('domestic');
    meta = { template: 'domestic' };
    save(list, meta);
  }

  // ----- DOM refs -----
  const listContainer = $('#listContainer');
  const summaryCount = $('#summaryCount');
  const templateSelect = $('#templateSelect');
  const applyTemplateBtn = $('#applyTemplateBtn');
  const searchBox = $('#searchBox');
  const resetChecksBtn = $('#resetChecksBtn');
  const exportBtn = $('#exportBtn');
  const importInput = $('#importInput');
  const clearAllBtn = $('#clearAllBtn');
  const newItemName = $('#newItemName');
  const newItemSection = $('#newItemSection');
  const newItemQty = $('#newItemQty');
  const addItemBtn = $('#addItemBtn');

  // init template select
  templateSelect.value = meta.template || 'domestic';

  // ----- Rendering -----
  function groupBySection(items){
    return items.reduce((acc, it)=>{
      (acc[it.section] = acc[it.section] || []).push(it);
      return acc;
    }, {});
  }

  function svgTrash(){
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3h6a1 1 0 0 1 1 1v1h4v2h-1v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7H4V5h4V4a1 1 0 0 1 1-1Zm1 2v0h4v0h-4ZM7 7v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7H7Zm3 3h2v8h-2v-8Zm4 0h2v8h-2v-8Z"/></svg>`;
  }
  function svgMinus(){ return `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 11h14v2H5z"/></svg>`; }
  function svgPlus(){ return `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M11 5h2v14h-2zM5 11h14v2H5z"/></svg>`; }

  function render(){
    const q = searchBox.value.trim().toLowerCase();
    const visible = q ? list.filter(it =>
      it.name.toLowerCase().includes(q) || it.section.toLowerCase().includes(q)
    ) : list;

    const bySection = groupBySection(visible);
    listContainer.innerHTML = '';

    Object.keys(bySection).sort().forEach(section => {
      const secEl = document.createElement('div');
      secEl.className = 'section';
      const items = bySection[section];

      // header
      const header = document.createElement('div');
      header.className = 'section-header';
      const title = document.createElement('div');
      title.className = 'section-title';
      title.textContent = `${section}（${items.filter(i=>i.checked).length}/${items.length}）`;
      const tools = document.createElement('div');
      tools.className = 'section-tools';

      const clearBtn = document.createElement('button');
      clearBtn.className = 'secondary';
      clearBtn.textContent = '未チェックに戻す';
      clearBtn.addEventListener('click', () => {
        list.filter(i=>i.section===section).forEach(i=> i.checked=false);
        save(list, meta); render();
      });

      tools.appendChild(clearBtn);
      header.appendChild(title);
      header.appendChild(tools);
      secEl.appendChild(header);

      // items
      items.forEach(it => {
        const row = document.createElement('div');
        row.className = 'item' + (it.checked ? ' checked' : '');

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = it.checked;
        cb.addEventListener('change', () => {
          it.checked = cb.checked;
          save(list, meta); render();
        });

        const name = document.createElement('div');
        name.className = 'item-name';
        name.innerHTML = `<span>${escapeHtml(it.name)}</span> <span class="tag">${escapeHtml(it.section)}</span>`;

        const qty = document.createElement('div');
        qty.className = 'item-qty';
        const minus = document.createElement('button');
        minus.className = 'icon qty-btn';
        minus.innerHTML = svgMinus();
        minus.addEventListener('click', () => {
          it.qty = Math.max(1, (parseInt(it.qty,10)||1)-1);
          save(list, meta); render();
        });
        const qtyInput = document.createElement('input');
        qtyInput.className = 'qty-input';
        qtyInput.type = 'number';
        qtyInput.min = '1';
        qtyInput.value = it.qty;
        qtyInput.addEventListener('change', () => {
          const v = Math.max(1, parseInt(qtyInput.value,10)||1);
          it.qty = v; save(list, meta); render();
        });
        const plus = document.createElement('button');
        plus.className = 'icon qty-btn';
        plus.innerHTML = svgPlus();
        plus.addEventListener('click', () => {
          it.qty = Math.max(1, (parseInt(it.qty,10)||1)+1);
          save(list, meta); render();
        });
        qty.append(minus, qtyInput, plus);

        const actions = document.createElement('div');
        actions.className = 'item-actions';
        const del = document.createElement('button');
        del.className = 'icon danger';
        del.innerHTML = svgTrash();
        del.title = '削除';
        del.addEventListener('click', () => {
          const idx = list.findIndex(x => x.id === it.id);
          if (idx >= 0) list.splice(idx,1);
          save(list, meta); render();
        });
        actions.appendChild(del);

        row.append(cb, name, qty, actions);
        secEl.appendChild(row);
      });

      listContainer.appendChild(secEl);
    });

    updateSummary();
  }

  function updateSummary(){
    const total = list.length;
    const done = list.filter(i=>i.checked).length;
    summaryCount.textContent = `${done} / ${total}`;
  }

  function escapeHtml(str){
    return str.replace(/[&<>"']/g, s => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[s]));
  }

  // ----- Actions -----
  applyTemplateBtn.addEventListener('click', () => {
    const key = templateSelect.value;
    if (!confirm(`「${templateItems[key].name}」のテンプレートで新しいリストを作成します。現在のリストは上書きされます。`)) return;
    list = createListFromTemplate(key);
    meta.template = key;
    save(list, meta); render();
  });

  searchBox.addEventListener('input', () => {
    render();
  });

  resetChecksBtn.addEventListener('click', () => {
    list.forEach(i=> i.checked = false);
    save(list, meta); render();
  });

  exportBtn.addEventListener('click', () => {
    const data = { meta, list };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `packing-list-${meta.template}-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  importInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.list)) throw new Error('Invalid format');
      list = data.list.map(it => ({
        id: it.id || rid(),
        section: it.section || 'その他',
        name: String(it.name || ''),
        qty: Math.max(1, parseInt(it.qty,10)||1),
        checked: !!it.checked
      }));
      meta = { template: (data.meta && data.meta.template) || 'imported' };
      save(list, meta); render();
      alert('インポートしました。');
    } catch(err){
      alert('インポートに失敗しました。JSON形式を確認してください。');
      console.error(err);
    } finally {
      e.target.value = '';
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (!confirm('すべての項目を削除します。元に戻せません。')) return;
    list = [];
    save(list, meta); render();
  });

  addItemBtn.addEventListener('click', () => {
    const name = newItemName.value.trim();
    const section = newItemSection.value;
    const qty = Math.max(1, parseInt(newItemQty.value,10)||1);
    if (!name) {
      newItemName.focus();
      return;
    }
    list.push({ id: rid(), section, name, qty, checked: false });
    newItemName.value=''; newItemQty.value='1';
    save(list, meta); render();
  });

  // Keyboard: Enter to add
  newItemName.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter') addItemBtn.click();
  });

  // initial render
  render();
})();