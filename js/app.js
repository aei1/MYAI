(function () {
  'use strict';

  const STORAGE_KEY = 'myrecords_data_v1';
  const LOCK_KEY = 'myrecords_lock_v1';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const money = (n) => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { notes: [], transactions: [] };
      const parsed = JSON.parse(raw);
      return {
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : []
      };
    } catch (e) {
      console.error('Failed to load data', e);
      return { notes: [], transactions: [] };
    }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadData();

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  async function sha256(text) {
    const enc = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // ---------- Lock screen ----------
  async function initLock() {
    const hash = localStorage.getItem(LOCK_KEY);
    const lockScreen = document.getElementById('lock-screen');
    const app = document.getElementById('app');
    if (!hash) {
      app.classList.remove('hidden');
      return;
    }
    lockScreen.classList.remove('hidden');
    const input = document.getElementById('lock-input');
    const err = document.getElementById('lock-error');
    document.getElementById('lock-submit').addEventListener('click', tryUnlock);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
    async function tryUnlock() {
      const h = await sha256(input.value);
      if (h === hash) {
        lockScreen.classList.add('hidden');
        app.classList.remove('hidden');
      } else {
        err.classList.remove('hidden');
        input.value = '';
        input.focus();
      }
    }
    input.focus();
  }

  // ---------- Tabs ----------
  function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });
  }

  // ---------- Notes ----------
  function renderSubjectFilter() {
    const sel = document.getElementById('note-subject-filter');
    const current = sel.value;
    const subjects = [...new Set(state.notes.map(n => n.subject).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">ทุกวิชา</option>' + subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    sel.value = current;
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str == null ? '' : String(str);
    return d.innerHTML;
  }

  function renderNotes() {
    renderSubjectFilter();
    const search = document.getElementById('note-search').value.trim().toLowerCase();
    const subjectFilter = document.getElementById('note-subject-filter').value;
    const list = document.getElementById('note-list');

    let notes = [...state.notes].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (subjectFilter) notes = notes.filter(n => n.subject === subjectFilter);
    if (search) notes = notes.filter(n =>
      (n.title || '').toLowerCase().includes(search) ||
      (n.content || '').toLowerCase().includes(search) ||
      (n.subject || '').toLowerCase().includes(search)
    );

    if (notes.length === 0) {
      list.innerHTML = '<div class="empty-state">ยังไม่มีบันทึก กด "+ เพิ่มบันทึก" เพื่อเริ่มต้น</div>';
      return;
    }

    list.innerHTML = notes.map(n => `
      <div class="card" data-id="${n.id}">
        <div class="card-top">
          <div>
            <div class="card-title">${escapeHtml(n.title || '(ไม่มีหัวข้อ)')}</div>
            <div class="card-meta">
              ${n.subject ? `<span class="badge">${escapeHtml(n.subject)}</span> · ` : ''}${escapeHtml(n.date || '')}
            </div>
          </div>
          <div class="card-actions">
            <button class="icon-btn edit-note" data-id="${n.id}" title="แก้ไข">✏️</button>
            <button class="icon-btn del-note" data-id="${n.id}" title="ลบ">🗑️</button>
          </div>
        </div>
        ${n.content ? `<div class="card-body">${escapeHtml(n.content)}</div>` : ''}
      </div>
    `).join('');

    list.querySelectorAll('.edit-note').forEach(b => b.addEventListener('click', () => openNoteModal(b.dataset.id)));
    list.querySelectorAll('.del-note').forEach(b => b.addEventListener('click', () => deleteNote(b.dataset.id)));
  }

  function openNoteModal(id) {
    const modal = document.getElementById('note-modal');
    const note = id ? state.notes.find(n => n.id === id) : null;
    document.getElementById('note-modal-title').textContent = note ? 'แก้ไขบันทึก' : 'เพิ่มบันทึก';
    document.getElementById('note-id').value = note ? note.id : '';
    document.getElementById('note-subject').value = note ? note.subject || '' : '';
    document.getElementById('note-title').value = note ? note.title || '' : '';
    document.getElementById('note-content').value = note ? note.content || '' : '';
    document.getElementById('note-date').value = note ? note.date || todayStr() : todayStr();
    modal.classList.remove('hidden');
    document.getElementById('note-subject').focus();
  }

  function closeNoteModal() {
    document.getElementById('note-modal').classList.add('hidden');
  }

  function saveNote() {
    const id = document.getElementById('note-id').value;
    const subject = document.getElementById('note-subject').value.trim();
    const title = document.getElementById('note-title').value.trim();
    const content = document.getElementById('note-content').value.trim();
    const date = document.getElementById('note-date').value || todayStr();

    if (!title && !subject) {
      toast('กรุณากรอกวิชาหรือหัวข้ออย่างน้อยหนึ่งอย่าง');
      return;
    }

    if (id) {
      const note = state.notes.find(n => n.id === id);
      if (note) Object.assign(note, { subject, title, content, date });
    } else {
      state.notes.push({ id: uid(), subject, title, content, date });
    }
    saveData();
    closeNoteModal();
    renderNotes();
    toast('บันทึกเรียบร้อย');
  }

  function deleteNote(id) {
    if (!confirm('ลบบันทึกนี้หรือไม่?')) return;
    state.notes = state.notes.filter(n => n.id !== id);
    saveData();
    renderNotes();
    toast('ลบแล้ว');
  }

  // ---------- Finance ----------
  function renderMonthFilter() {
    const sel = document.getElementById('tx-month-filter');
    const current = sel.value;
    const months = [...new Set(state.transactions.map(t => (t.date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
    sel.innerHTML = '<option value="">ทุกเดือน</option>' + months.map(m => `<option value="${m}">${m}</option>`).join('');
    sel.value = current;
  }

  function renderTransactions() {
    renderMonthFilter();
    const search = document.getElementById('tx-search').value.trim().toLowerCase();
    const typeFilter = document.getElementById('tx-type-filter').value;
    const monthFilter = document.getElementById('tx-month-filter').value;
    const list = document.getElementById('tx-list');

    let txs = [...state.transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (typeFilter) txs = txs.filter(t => t.type === typeFilter);
    if (monthFilter) txs = txs.filter(t => (t.date || '').slice(0, 7) === monthFilter);
    if (search) txs = txs.filter(t =>
      (t.category || '').toLowerCase().includes(search) ||
      (t.note || '').toLowerCase().includes(search)
    );

    // Summary always based on ALL transactions (not filtered), so totals are meaningful
    const income = state.transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = state.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    document.getElementById('sum-income').textContent = money(income);
    document.getElementById('sum-expense').textContent = money(expense);
    document.getElementById('sum-balance').textContent = money(income - expense);

    if (txs.length === 0) {
      list.innerHTML = '<div class="empty-state">ยังไม่มีรายการ กด "+ เพิ่มรายการ" เพื่อเริ่มต้น</div>';
      return;
    }

    list.innerHTML = txs.map(t => `
      <div class="card" data-id="${t.id}">
        <div class="card-top">
          <div>
            <div class="card-title">${escapeHtml(t.category || '(ไม่มีหมวดหมู่)')}</div>
            <div class="card-meta">${escapeHtml(t.date || '')}${t.note ? ' · ' + escapeHtml(t.note) : ''}</div>
          </div>
          <div class="card-actions" style="align-items:center;">
            <span class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</span>
            <button class="icon-btn edit-tx" data-id="${t.id}" title="แก้ไข">✏️</button>
            <button class="icon-btn del-tx" data-id="${t.id}" title="ลบ">🗑️</button>
          </div>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.edit-tx').forEach(b => b.addEventListener('click', () => openTxModal(b.dataset.id)));
    list.querySelectorAll('.del-tx').forEach(b => b.addEventListener('click', () => deleteTx(b.dataset.id)));
  }

  function openTxModal(id) {
    const modal = document.getElementById('tx-modal');
    const tx = id ? state.transactions.find(t => t.id === id) : null;
    document.getElementById('tx-modal-title').textContent = tx ? 'แก้ไขรายการ' : 'เพิ่มรายการการเงิน';
    document.getElementById('tx-id').value = tx ? tx.id : '';
    document.getElementById('tx-type').value = tx ? tx.type : 'expense';
    document.getElementById('tx-amount').value = tx ? tx.amount : '';
    document.getElementById('tx-category').value = tx ? tx.category || '' : '';
    document.getElementById('tx-note').value = tx ? tx.note || '' : '';
    document.getElementById('tx-date').value = tx ? tx.date || todayStr() : todayStr();
    modal.classList.remove('hidden');
    document.getElementById('tx-amount').focus();
  }

  function closeTxModal() {
    document.getElementById('tx-modal').classList.add('hidden');
  }

  function saveTx() {
    const id = document.getElementById('tx-id').value;
    const type = document.getElementById('tx-type').value;
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const category = document.getElementById('tx-category').value.trim();
    const note = document.getElementById('tx-note').value.trim();
    const date = document.getElementById('tx-date').value || todayStr();

    if (isNaN(amount) || amount <= 0) {
      toast('กรุณากรอกจำนวนเงินให้ถูกต้อง');
      return;
    }

    if (id) {
      const tx = state.transactions.find(t => t.id === id);
      if (tx) Object.assign(tx, { type, amount, category, note, date });
    } else {
      state.transactions.push({ id: uid(), type, amount, category, note, date });
    }
    saveData();
    closeTxModal();
    renderTransactions();
    toast('บันทึกเรียบร้อย');
  }

  function deleteTx(id) {
    if (!confirm('ลบรายการนี้หรือไม่?')) return;
    state.transactions = state.transactions.filter(t => t.id !== id);
    saveData();
    renderTransactions();
    toast('ลบแล้ว');
  }

  // ---------- Settings: export / import / lock / clear ----------
  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myrecords-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('ส่งออกไฟล์แล้ว');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const notes = Array.isArray(parsed.notes) ? parsed.notes : [];
        const transactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
        if (!confirm(`พบบันทึก ${notes.length} รายการ และรายการการเงิน ${transactions.length} รายการ ต้องการแทนที่ข้อมูลปัจจุบันหรือไม่?`)) return;
        state = { notes, transactions };
        saveData();
        renderNotes();
        renderTransactions();
        toast('นำเข้าข้อมูลสำเร็จ');
      } catch (e) {
        toast('ไฟล์ไม่ถูกต้อง ไม่สามารถนำเข้าได้');
      }
    };
    reader.readAsText(file);
  }

  async function setPassword() {
    const val = document.getElementById('new-pass').value;
    if (!val) { toast('กรุณากรอกรหัสผ่าน'); return; }
    const hash = await sha256(val);
    localStorage.setItem(LOCK_KEY, hash);
    document.getElementById('new-pass').value = '';
    toast('ตั้งรหัสผ่านแล้ว จะมีผลครั้งถัดไปที่เปิดหน้าเว็บ');
  }

  function removePassword() {
    localStorage.removeItem(LOCK_KEY);
    toast('ยกเลิกรหัสผ่านแล้ว');
  }

  function clearAll() {
    if (!confirm('ยืนยันลบข้อมูลทั้งหมด? การกระทำนี้ย้อนกลับไม่ได้')) return;
    if (!confirm('ยืนยันอีกครั้ง: ข้อมูลทั้งหมดจะหายถาวรถ้าไม่มีไฟล์สำรอง')) return;
    state = { notes: [], transactions: [] };
    saveData();
    renderNotes();
    renderTransactions();
    toast('ล้างข้อมูลแล้ว');
  }

  // ---------- Init ----------
  function initEvents() {
    document.getElementById('note-add-btn').addEventListener('click', () => openNoteModal(null));
    document.getElementById('note-cancel-btn').addEventListener('click', closeNoteModal);
    document.getElementById('note-save-btn').addEventListener('click', saveNote);
    document.getElementById('note-search').addEventListener('input', renderNotes);
    document.getElementById('note-subject-filter').addEventListener('change', renderNotes);

    document.getElementById('tx-add-btn').addEventListener('click', () => openTxModal(null));
    document.getElementById('tx-cancel-btn').addEventListener('click', closeTxModal);
    document.getElementById('tx-save-btn').addEventListener('click', saveTx);
    document.getElementById('tx-search').addEventListener('input', renderTransactions);
    document.getElementById('tx-type-filter').addEventListener('change', renderTransactions);
    document.getElementById('tx-month-filter').addEventListener('change', renderTransactions);

    document.getElementById('export-btn').addEventListener('click', exportData);
    document.getElementById('import-file').addEventListener('change', (e) => {
      if (e.target.files[0]) importData(e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('set-pass-btn').addEventListener('click', setPassword);
    document.getElementById('remove-pass-btn').addEventListener('click', removePassword);
    document.getElementById('clear-all-btn').addEventListener('click', clearAll);

    [document.getElementById('note-modal'), document.getElementById('tx-modal')].forEach(modal => {
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLock();
    initTabs();
    initEvents();
    renderNotes();
    renderTransactions();
  });
})();
