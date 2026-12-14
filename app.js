"use strict";

document.addEventListener("DOMContentLoaded", () => {
  /* ---------------------------------------------------------
     Safe storage wrapper
     --------------------------------------------------------- */
  const storage = {
    get(key, fallback) {
      try {
        const val = window.localStorage.getItem(key);
        return val !== null ? val : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore
      }
    }
  };

  /* ---------------------------------------------------------
     1. Theme Toggle
     --------------------------------------------------------- */
  const themeBtn = document.getElementById("theme-toggle");
  const rootEl = document.documentElement;

  function applyTheme(theme) {
    const isDark = theme === "dark";
    if (isDark) {
      rootEl.setAttribute("data-theme", "dark");
    } else {
      rootEl.removeAttribute("data-theme");
    }
    themeBtn.setAttribute("aria-pressed", String(isDark));
    themeBtn.textContent = isDark ? "Mode Terang" : "Mode Gelap";
    storage.set("basdat_theme", theme);
  }

  const savedTheme = storage.get("basdat_theme", "light");
  applyTheme(savedTheme === "dark" ? "dark" : "light");

  themeBtn.addEventListener("click", () => {
    const current = rootEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* ---------------------------------------------------------
     2. 100-Minute Exam Timer
     --------------------------------------------------------- */
  const INITIAL_SECONDS = 100 * 60;
  let remainingSeconds = INITIAL_SECONDS;
  let timerInterval = null;

  const timerDisplay = document.getElementById("timer-display");
  const timerToggleBtn = document.getElementById("timer-toggle");
  const timerResetBtn = document.getElementById("timer-reset");

  function renderTimer() {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    timerDisplay.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    timerDisplay.classList.toggle("is-warning", remainingSeconds <= 600);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    timerToggleBtn.textContent = remainingSeconds === 0 ? "Selesai" : "Mulai";
    timerToggleBtn.disabled = remainingSeconds === 0;
  }

  timerToggleBtn.addEventListener("click", () => {
    if (timerInterval !== null) {
      stopTimer();
      return;
    }
    if (remainingSeconds <= 0) return;
    timerToggleBtn.textContent = "Jeda";
    timerInterval = window.setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        renderTimer();
      }
      if (remainingSeconds === 0) {
        stopTimer();
      }
    }, 1000);
  });

  timerResetBtn.addEventListener("click", () => {
    stopTimer();
    remainingSeconds = INITIAL_SECONDS;
    timerToggleBtn.disabled = false;
    timerToggleBtn.textContent = "Mulai";
    renderTimer();
  });

  renderTimer();

  /* ---------------------------------------------------------
     3. Progress Tracker (4 Questions)
     --------------------------------------------------------- */
  let completedSet = new Set();
  try {
    const raw = JSON.parse(storage.get("basdat_progress", "[]"));
    if (Array.isArray(raw)) {
      raw.forEach((n) => {
        if ([1, 2, 3, 4].includes(Number(n))) completedSet.add(Number(n));
      });
    }
  } catch {
    completedSet = new Set();
  }

  const progressText = document.getElementById("progress-text");
  const progressResetBtn = document.getElementById("progress-reset");

  function syncProgressUI() {
    progressText.textContent = `${completedSet.size} / 4 soal selesai`;
    [1, 2, 3, 4].forEach((q) => {
      const done = completedSet.has(q);
      const btn = document.querySelector(`[data-complete-q="${q}"]`);
      const navLink = document.querySelector(`[data-nav-q="${q}"]`);
      const navStatus = document.querySelector(`[data-status-q="${q}"]`);
      if (btn) {
        btn.setAttribute("aria-pressed", String(done));
        btn.classList.toggle("btn-done", done);
        btn.textContent = done ? `Soal ${q} Selesai` : `Tandai Soal ${q} Selesai`;
      }
      if (navLink) {
        navLink.classList.toggle("is-done", done);
      }
      if (navStatus) {
        navStatus.textContent = done ? "Selesai" : "Belum";
      }
    });
    storage.set("basdat_progress", JSON.stringify(Array.from(completedSet).sort()));
  }

  [1, 2, 3, 4].forEach((q) => {
    const btn = document.querySelector(`[data-complete-q="${q}"]`);
    if (btn) {
      btn.addEventListener("click", () => {
        if (completedSet.has(q)) {
          completedSet.delete(q);
        } else {
          completedSet.add(q);
        }
        syncProgressUI();
      });
    }
  });

  progressResetBtn.addEventListener("click", () => {
    completedSet.clear();
    syncProgressUI();
  });

  syncProgressUI();

  /* ---------------------------------------------------------
     4. Reveal Key Panels (Soal 1..4) & Global Mode Kunci
     --------------------------------------------------------- */
  const keyModeBtn = document.getElementById("key-mode-toggle");

  function setRevealState(q, open) {
    const btn = document.getElementById(`reveal-q${q}-btn`);
    const panel = document.getElementById(`reveal-q${q}-panel`);
    if (!btn || !panel) return;
    btn.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  }

  function syncKeyModeButton() {
    if (!keyModeBtn) return;
    const allOpen = [1, 2, 3, 4].every((q) => {
      const btn = document.getElementById(`reveal-q${q}-btn`);
      return btn && btn.getAttribute("aria-expanded") === "true";
    });
    keyModeBtn.setAttribute("aria-pressed", String(allOpen));
    keyModeBtn.textContent = allOpen ? "Mode Kunci: Aktif" : "Mode Kunci: Mati";
  }

  [1, 2, 3, 4].forEach((q) => {
    const btn = document.getElementById(`reveal-q${q}-btn`);
    const panel = document.getElementById(`reveal-q${q}-panel`);
    if (!btn || !panel) return;
    btn.addEventListener("click", () => {
      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      setRevealState(q, !isExpanded);
      syncKeyModeButton();
    });
  });

  if (keyModeBtn) {
    keyModeBtn.addEventListener("click", () => {
      const isActive = keyModeBtn.getAttribute("aria-pressed") === "true";
      const nextState = !isActive;
      [1, 2, 3, 4].forEach((q) => setRevealState(q, nextState));
      syncKeyModeButton();
    });
  }

  /* ---------------------------------------------------------
     5. SOAL 1: Candidate Key Quiz, Closure Simulator & 27 Superkey Explorer
     --------------------------------------------------------- */
  const SOAL1_ATTRS = ["A", "B", "C", "D", "E"];
  const SOAL1_FDS = [
    { lhs: ["A"], rhs: ["B", "C"], label: "A → BC" },
    { lhs: ["C", "D"], rhs: ["E"], label: "CD → E" },
    { lhs: ["B"], rhs: ["D"], label: "B → D" },
    { lhs: ["E"], rhs: ["A"], label: "E → A" }
  ];
  const SOAL1_CKS = ["A", "E", "BC", "CD"];
  const SOAL1_SUPERKEYS = [
    "A", "E",
    "AB", "AC", "AD", "AE", "BC", "BE", "CD", "CE", "DE",
    "ABC", "ABD", "ABE", "ACD", "ACE", "ADE", "BCD", "BCE", "BDE", "CDE",
    "ABCD", "ABCE", "ABDE", "ACDE", "BCDE",
    "ABCDE"
  ];

  // 1A: Candidate Key Checkbox Quiz
  const ckChoices = ["A", "B", "C", "D", "E", "BC", "BD", "CD", "AB", "AE"];
  const ckOptionsWrap = document.getElementById("ck-options");
  const ckFeedback = document.getElementById("ck-feedback");
  const ckCheckBtn = document.getElementById("ck-check");
  const ckResetBtn = document.getElementById("ck-reset");

  ckChoices.forEach((choice) => {
    const label = document.createElement("label");
    label.className = "check-tile";
    label.dataset.ckValue = choice;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = choice;

    const span = document.createElement("span");
    span.innerHTML = `<code>{${choice.split("").join(",")}}</code>`;

    label.appendChild(cb);
    label.appendChild(span);
    ckOptionsWrap.appendChild(label);
  });

  function clearFeedback(el) {
    el.className = "feedback";
    el.innerHTML = "";
  }

  ckCheckBtn.addEventListener("click", () => {
    const tiles = Array.from(ckOptionsWrap.querySelectorAll(".check-tile"));
    const selected = tiles
      .filter((t) => t.querySelector("input").checked)
      .map((t) => t.dataset.ckValue);

    tiles.forEach((t) => t.classList.remove("is-correct", "is-wrong"));

    if (selected.length === 0) {
      ckFeedback.className = "feedback is-warn";
      ckFeedback.innerHTML = `<span class="status-tag warn">Perlu Pilihan:</span> Centang minimal satu kandidat Candidate Key terlebih dahulu sebelum memeriksa.`;
      return;
    }

    const correctSet = new Set(SOAL1_CKS);
    const isExactMatch =
      selected.length === SOAL1_CKS.length && selected.every((val) => correctSet.has(val));

    tiles.forEach((t) => {
      const val = t.dataset.ckValue;
      const checked = t.querySelector("input").checked;
      if (checked && correctSet.has(val)) t.classList.add("is-correct");
      if (checked && !correctSet.has(val)) t.classList.add("is-wrong");
    });

    if (isExactMatch) {
      ckFeedback.className = "feedback is-good";
      ckFeedback.innerHTML = `<span class="status-tag good">Benar:</span> Keempat Candidate Key adalah <code>{A}</code>, <code>{E}</code>, <code>{B,C}</code>, dan <code>{C,D}</code>. Semua closure-nya menghasilkan <code>R</code> dan tidak memiliki proper subset yang menjadi Superkey.`;
      return;
    }

    const missed = SOAL1_CKS.filter((c) => !selected.includes(c));
    const extras = selected.filter((c) => !correctSet.has(c));
    const notes = [];
    if (missed.includes("BC")) {
      notes.push(`Anda melewatkan <code>{B,C}</code>: perhatikan bahwa <code>B → D</code> menghasilkan <code>D</code>, lalu bersama <code>C</code> memicu <code>CD → E</code> dan <code>E → A</code>, sehingga <code>BC⁺ = R</code>.`);
    }
    if (extras.some((e) => e === "AB" || e === "AE")) {
      notes.push(`<code>{A,B}</code> dan <code>{A,E}</code> adalah Superkey, tetapi bukan Candidate Key karena tidak minimal (<code>{A}</code> dan <code>{E}</code> sudah menjadi Candidate Key).`);
    }
    if (extras.some((e) => ["B", "C", "D", "BD"].includes(e))) {
      notes.push(`<code>B⁺ = {B,D}</code>, <code>C⁺ = {C}</code>, <code>D⁺ = {D}</code>, dan <code>BD⁺ = {B,D}</code> tidak mencapai seluruh atribut <code>R</code>.`);
    }
    if (missed.length > 0) {
      notes.push(`Masih kurang: ${missed.map((m) => `<code>{${m.split("").join(",")}}</code>`).join(", ")}.`);
    }

    ckFeedback.className = "feedback is-bad";
    ckFeedback.innerHTML = `<span class="status-tag bad">Belum Tepat:</span> ${notes.join(" ")}`;
  });

  ckResetBtn.addEventListener("click", () => {
    ckOptionsWrap.querySelectorAll(".check-tile").forEach((t) => {
      t.classList.remove("is-correct", "is-wrong");
      t.querySelector("input").checked = false;
    });
    clearFeedback(ckFeedback);
  });

  // 1B: Closure Simulator
  const closureAttrsWrap = document.getElementById("closure-attrs");
  const closureRunBtn = document.getElementById("closure-run");
  const closureClearBtn = document.getElementById("closure-clear");
  const closureOutput = document.getElementById("closure-output");

  SOAL1_ATTRS.forEach((attr) => {
    const label = document.createElement("label");
    label.className = "check-tile";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = attr;
    const span = document.createElement("span");
    span.innerHTML = `<code>${attr}</code>`;
    label.appendChild(cb);
    label.appendChild(span);
    closureAttrsWrap.appendChild(label);
  });

  function computeClosure(seedAttrs) {
    const current = new Set(seedAttrs);
    const steps = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (const fd of SOAL1_FDS) {
        if (fd.lhs.every((a) => current.has(a))) {
          const added = fd.rhs.filter((a) => !current.has(a));
          if (added.length > 0) {
            added.forEach((a) => current.add(a));
            steps.push({
              fd: fd.label,
              added,
              result: SOAL1_ATTRS.filter((a) => current.has(a))
            });
            changed = true;
          }
        }
      }
    }
    return {
      closure: SOAL1_ATTRS.filter((a) => current.has(a)),
      steps
    };
  }

  closureRunBtn.addEventListener("click", () => {
    const selected = Array.from(closureAttrsWrap.querySelectorAll("input:checked")).map((el) => el.value);
    if (selected.length === 0) {
      closureOutput.className = "feedback is-warn";
      closureOutput.innerHTML = `<span class="status-tag warn">Belum Ada Atribut:</span> Pilih minimal satu atribut (misal <code>B</code> dan <code>C</code>) lalu tekan Hitung Closure.`;
      return;
    }

    const seedKey = selected.join("");
    const res = computeClosure(selected);
    const isSuperkey = res.closure.length === SOAL1_ATTRS.length;
    const isCandidateKey = SOAL1_CKS.includes(seedKey);

    let statusBadge = `<span class="status-tag bad">Bukan Superkey</span>`;
    let boxClass = "feedback is-bad";
    if (isCandidateKey) {
      statusBadge = `<span class="status-tag good">Candidate Key (sekaligus Superkey)</span>`;
      boxClass = "feedback is-good";
    } else if (isSuperkey) {
      statusBadge = `<span class="status-tag warn">Superkey (bukan Candidate Key, karena tidak minimal)</span>`;
      boxClass = "feedback is-warn";
    }

    const rowsHtml = [
      `<tr><td>Awal</td><td>-</td><td>-</td><td><code>{${selected.join(", ")}}</code></td></tr>`
    ];
    if (res.steps.length === 0) {
      rowsHtml.push(
        `<tr><td>1</td><td colspan="2">Tidak ada FD yang dapat menambah atribut baru</td><td><code>{${res.closure.join(", ")}}</code></td></tr>`
      );
    } else {
      res.steps.forEach((st, idx) => {
        rowsHtml.push(
          `<tr><td>${idx + 1}</td><td><code>${st.fd}</code></td><td><code>+${st.added.join(", ")}</code></td><td><code>{${st.result.join(", ")}}</code></td></tr>`
        );
      });
    }

    closureOutput.className = boxClass;
    closureOutput.innerHTML = `
      <div>${statusBadge}</div>
      <p style="margin:6px 0 8px;">Hasil: <code>{${selected.join(", ")}}<sup>+</sup> = {${res.closure.join(", ")}}</code></p>
      <div class="table-scroll">
        <table>
          <thead><tr><th>Langkah</th><th>FD Dipakai</th><th>Penambahan</th><th>Hasil Sementara</th></tr></thead>
          <tbody>${rowsHtml.join("")}</tbody>
        </table>
      </div>
    `;
  });

  closureClearBtn.addEventListener("click", () => {
    closureAttrsWrap.querySelectorAll("input").forEach((el) => {
      el.checked = false;
    });
    clearFeedback(closureOutput);
  });

  // 1C: 27 Superkey Explorer
  const skFiltersWrap = document.getElementById("sk-filters");
  const skSearchInput = document.getElementById("sk-search");
  const skSearchReset = document.getElementById("sk-search-reset");
  const skList = document.getElementById("sk-list");
  const skCountInfo = document.getElementById("sk-count-info");

  let activeSkLen = "all";

  function renderSuperkeys() {
    const query = skSearchInput.value.trim().toUpperCase().replace(/[\s,{}]+/g, "");
    const filtered = SOAL1_SUPERKEYS.filter((sk) => {
      const lenMatch = activeSkLen === "all" || sk.length === Number(activeSkLen);
      const queryMatch = query === "" || query.split("").every((ch) => sk.includes(ch));
      return lenMatch && queryMatch;
    });

    skList.innerHTML = "";
    if (filtered.length === 0) {
      skCountInfo.textContent = "Menampilkan 0 dari 27 Superkey.";
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "muted-note";
      emptyMsg.textContent = "Tidak ada Superkey yang cocok dengan filter ukuran dan pencarian saat ini. Tekan Reset Filter untuk melihat seluruh 27 Superkey.";
      skList.appendChild(emptyMsg);
      return;
    }

    skCountInfo.textContent = `Menampilkan ${filtered.length} dari 27 Superkey (ditandai lebih tebal jika merupakan Candidate Key).`;
    filtered.forEach((sk) => {
      const chip = document.createElement("span");
      const isCk = SOAL1_CKS.includes(sk);
      chip.className = isCk ? "key-chip is-ck" : "key-chip";
      chip.textContent = isCk ? `${sk} (CK)` : sk;
      skList.appendChild(chip);
    });
  }

  skFiltersWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sk-len]");
    if (!btn) return;
    activeSkLen = btn.dataset.skLen;
    skFiltersWrap.querySelectorAll(".filter-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    renderSuperkeys();
  });

  skSearchInput.addEventListener("input", renderSuperkeys);

  skSearchReset.addEventListener("click", () => {
    activeSkLen = "all";
    skSearchInput.value = "";
    skFiltersWrap.querySelectorAll(".filter-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.skLen === "all"));
    });
    renderSuperkeys();
  });

  renderSuperkeys();

  /* ---------------------------------------------------------
     6. SOAL 2: Proof Ordering Interactive (Augmentation & Decomposition)
     --------------------------------------------------------- */
  const PROOF_DATA = {
    a: {
      goal: "Buktikan: jika α → β berlaku pada R, maka γα → γβ juga berlaku pada R.",
      steps: [
        { id: 1, text: "Ambil sembarang dua tupel t1 dan t2 pada r(R) yang memenuhi t1[γα] = t2[γα]." },
        { id: 2, text: "Karena t1 dan t2 sama pada gabungan atribut γα, maka t1[γ] = t2[γ] dan t1[α] = t2[α]." },
        { id: 3, text: "Karena diketahui α → β dan t1[α] = t2[α], menurut definisi FD harus berlaku t1[β] = t2[β]." },
        { id: 4, text: "Dari langkah sebelumnya diperoleh t1[γ] = t2[γ] sekaligus t1[β] = t2[β], sehingga t1[γβ] = t2[γβ]." },
        { id: 5, text: "Jadi setiap t1, t2 dengan t1[γα] = t2[γα] berakibat t1[γβ] = t2[γβ]. Terbukti γα → γβ." }
      ],
      initialOrder: [3, 1, 5, 2, 4]
    },
    b: {
      goal: "Buktikan: jika α → βγ berlaku pada R, maka α → β dan α → γ berlaku pada R.",
      steps: [
        { id: 1, text: "Ambil sembarang dua tupel t1 dan t2 pada r(R) yang memenuhi t1[α] = t2[α]." },
        { id: 2, text: "Karena diketahui α → βγ, menurut definisi FD harus berlaku t1[βγ] = t2[βγ]." },
        { id: 3, text: "Kesamaan tupel pada gabungan atribut βγ berarti sama pada masing-masing bagian: t1[β] = t2[β] dan t1[γ] = t2[γ]." },
        { id: 4, text: "Karena t1[α] = t2[α] mengakibatkan t1[β] = t2[β], maka terbukti α → β." },
        { id: 5, text: "Karena t1[α] = t2[α] juga mengakibatkan t1[γ] = t2[γ], maka terbukti α → γ." }
      ],
      initialOrder: [2, 4, 1, 5, 3]
    }
  };

  let activeProofKey = "a";
  let proofOrderState = {
    a: [...PROOF_DATA.a.initialOrder],
    b: [...PROOF_DATA.b.initialOrder]
  };
  let proofChecked = { a: false, b: false };

  const proofTabA = document.getElementById("tab-proof-a");
  const proofTabB = document.getElementById("tab-proof-b");
  const proofWorkspace = document.getElementById("proof-workspace");
  const proofGoalEl = document.getElementById("proof-goal");
  const proofListEl = document.getElementById("proof-list");
  const proofCheckBtn = document.getElementById("proof-check");
  const proofShuffleBtn = document.getElementById("proof-shuffle");
  const proofFeedbackEl = document.getElementById("proof-feedback");

  function shuffleIds(ids) {
    const arr = [...ids];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.every((val, idx) => val === idx + 1)) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  }

  function renderProofList() {
    const data = PROOF_DATA[activeProofKey];
    const order = proofOrderState[activeProofKey];
    const isChecked = proofChecked[activeProofKey];

    proofGoalEl.textContent = data.goal;
    proofListEl.innerHTML = "";

    order.forEach((stepId, idx) => {
      const stepObj = data.steps.find((s) => s.id === stepId);
      const li = document.createElement("li");
      li.className = "proof-item";
      if (isChecked) {
        li.classList.add(stepId === idx + 1 ? "is-correct" : "is-wrong");
      }

      const textSpan = document.createElement("span");
      textSpan.className = "proof-text";
      textSpan.innerHTML = `<span class="proof-num">Posisi ${idx + 1}:</span> ${stepObj.text}`;

      const btnGroup = document.createElement("div");
      btnGroup.className = "btn-group";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "btn btn-sm";
      upBtn.textContent = "Naik";
      upBtn.disabled = idx === 0;
      upBtn.setAttribute("aria-label", `Pindahkan langkah di posisi ${idx + 1} ke atas`);
      upBtn.addEventListener("click", () => {
        if (idx === 0) return;
        const arr = proofOrderState[activeProofKey];
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        proofChecked[activeProofKey] = false;
        clearFeedback(proofFeedbackEl);
        renderProofList();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "btn btn-sm";
      downBtn.textContent = "Turun";
      downBtn.disabled = idx === order.length - 1;
      downBtn.setAttribute("aria-label", `Pindahkan langkah di posisi ${idx + 1} ke bawah`);
      downBtn.addEventListener("click", () => {
        if (idx === order.length - 1) return;
        const arr = proofOrderState[activeProofKey];
        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
        proofChecked[activeProofKey] = false;
        clearFeedback(proofFeedbackEl);
        renderProofList();
      });

      btnGroup.appendChild(upBtn);
      btnGroup.appendChild(downBtn);
      li.appendChild(textSpan);
      li.appendChild(btnGroup);
      proofListEl.appendChild(li);
    });
  }

  function selectProofTab(key) {
    activeProofKey = key;
    proofTabA.setAttribute("aria-selected", String(key === "a"));
    proofTabB.setAttribute("aria-selected", String(key === "b"));
    proofWorkspace.setAttribute("aria-labelledby", key === "a" ? "tab-proof-a" : "tab-proof-b");
    clearFeedback(proofFeedbackEl);
    renderProofList();
  }

  [proofTabA, proofTabB].forEach((tab) => {
    tab.addEventListener("click", () => selectProofTab(tab.dataset.proof));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const next = tab === proofTabA ? proofTabB : proofTabA;
        next.focus();
        selectProofTab(next.dataset.proof);
      }
    });
  });

  proofCheckBtn.addEventListener("click", () => {
    proofChecked[activeProofKey] = true;
    const order = proofOrderState[activeProofKey];
    const correctCount = order.filter((val, idx) => val === idx + 1).length;
    renderProofList();

    if (correctCount === order.length) {
      proofFeedbackEl.className = "feedback is-good";
      proofFeedbackEl.innerHTML = `<span class="status-tag good">Urutan Benar (5/5):</span> Alur bukti deduktif sudah runtut dari pengambilan dua tupel sembarang hingga kesimpulan akhir.`;
    } else {
      proofFeedbackEl.className = "feedback is-bad";
      proofFeedbackEl.innerHTML = `<span class="status-tag bad">Perlu Perbaikan (${correctCount}/5 posisi tepat):</span> Langkah yang masih merah perlu dipindahkan. Pastikan urutan logisnya: ambil tupel awal, pecah komponen atribut atau terapkan definisi FD yang diketahui, gabungkan persamaan tupel, lalu tarik kesimpulan.`;
    }
  });

  proofShuffleBtn.addEventListener("click", () => {
    proofOrderState[activeProofKey] = shuffleIds([1, 2, 3, 4, 5]);
    proofChecked[activeProofKey] = false;
    clearFeedback(proofFeedbackEl);
    renderProofList();
  });

  renderProofList();

  /* ---------------------------------------------------------
     7. SOAL 3: Decomposition Quiz, Chase Stepper & Ullman Inspector
     --------------------------------------------------------- */
  const dqForm = document.getElementById("decomp-quiz-form");
  const dqFeedback = document.getElementById("dq-feedback");
  const dqResetBtn = document.getElementById("dq-reset");

  const DQ_ANSWERS = {
    dq1: "CD",
    dq2: "lossless",
    dq3: "no",
    dq4: "E->A"
  };

  dqForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(dqForm);
    const missing = ["dq1", "dq2", "dq3", "dq4"].filter((name) => !formData.get(name));
    if (missing.length > 0) {
      dqFeedback.className = "feedback is-warn";
      dqFeedback.innerHTML = `<span class="status-tag warn">Belum Lengkap:</span> Jawab seluruh 4 pertanyaan diagnosis terlebih dahulu sebelum memeriksa.`;
      return;
    }

    const wrongNotes = [];
    if (formData.get("dq1") !== DQ_ANSWERS.dq1) {
      wrongNotes.push(`No. 1: Irisan <code>(A,B,C,D) &cap; (C,D,E)</code> adalah <code>{C, D}</code>.`);
    }
    if (formData.get("dq2") !== DQ_ANSWERS.dq2) {
      wrongNotes.push(`No. 2: Karena <code>{C, D}<sup>+</sup> = {A, B, C, D, E} = R</code> mencakup <code>R2</code> (dan <code>R1</code>), dekomposisi ini <strong>Lossless</strong>.`);
    }
    if (formData.get("dq3") !== DQ_ANSWERS.dq3) {
      wrongNotes.push(`No. 3: Tidak semua FD terjaga, karena terdapat FD yang tidak dapat diturunkan dari <code>F1 &cup; F2</code>.`);
    }
    if (formData.get("dq4") !== DQ_ANSWERS.dq4) {
      wrongNotes.push(`No. 4: FD yang hilang adalah <code>E → A</code>, karena pada <code>R2</code> kita hanya memperoleh <code>E → D</code> dan <code>D</code> tidak menurunkan apa pun di <code>R1</code>.`);
    }

    if (wrongNotes.length === 0) {
      dqFeedback.className = "feedback is-good";
      dqFeedback.innerHTML = `<span class="status-tag good">Semua Benar (4/4):</span> Irisan <code>{C, D}</code> menentukan seluruh <code>R</code> (Lossless), tetapi FD <code>E → A</code> hilang sehingga tidak Dependency-Preserving.`;
    } else {
      dqFeedback.className = "feedback is-bad";
      dqFeedback.innerHTML = `<span class="status-tag bad">Ada ${wrongNotes.length} Jawaban Keliru:</span> ${wrongNotes.join(" ")}`;
    }
  });

  dqResetBtn.addEventListener("click", () => {
    dqForm.reset();
    clearFeedback(dqFeedback);
  });

  // 3B: Interactive Chase Tableau Stepper (Verified from build/verified_data.json)
  const CHASE_STEPS = [
    {
      title: "Langkah 0 dari 3: Tabel Chase Awal",
      note: "Baris R1(A,B,C,D) berisi simbol a untuk A, B, C, D dan b1(E) untuk E. Baris R2(C,D,E) berisi simbol a untuk C, D, E dan b2(A), b2(B) untuk A, B.",
      changed: [],
      rows: [
        { label: "R1 (ABCD)", cells: { A: "a(A)", B: "a(B)", C: "a(C)", D: "a(D)", E: "b1(E)" } },
        { label: "R2 (CDE)", cells: { A: "b2(A)", B: "b2(B)", C: "a(C)", D: "a(D)", E: "a(E)" } }
      ]
    },
    {
      title: "Langkah 1 dari 3: Terapkan CD → E",
      note: "Baris R1 dan R2 memiliki nilai sama pada C=a(C) dan D=a(D). Maka kolom E disamakan mengikuti simbol a(E): b1(E) berubah menjadi a(E). Baris R1 kini penuh berisi simbol a(...), sehingga Lossless sudah terpenuhi.",
      changed: ["0-E"],
      rows: [
        { label: "R1 (ABCD)", cells: { A: "a(A)", B: "a(B)", C: "a(C)", D: "a(D)", E: "a(E)" } },
        { label: "R2 (CDE)", cells: { A: "b2(A)", B: "b2(B)", C: "a(C)", D: "a(D)", E: "a(E)" } }
      ]
    },
    {
      title: "Langkah 2 dari 3: Terapkan E → A",
      note: "Sekarang R1 dan R2 sama-sama memiliki E=a(E). Maka kolom A disamakan menjadi a(A): b2(A) berubah menjadi a(A).",
      changed: ["1-A"],
      rows: [
        { label: "R1 (ABCD)", cells: { A: "a(A)", B: "a(B)", C: "a(C)", D: "a(D)", E: "a(E)" } },
        { label: "R2 (CDE)", cells: { A: "a(A)", B: "b2(B)", C: "a(C)", D: "a(D)", E: "a(E)" } }
      ]
    },
    {
      title: "Langkah 3 dari 3: Terapkan A → B (Tabel Akhir)",
      note: "Karena R1 dan R2 sama-sama memiliki A=a(A), kolom B disamakan menjadi a(B): b2(B) berubah menjadi a(B). Kedua baris penuh simbol a(...), bukti kuat bahwa dekomposisi LOSSLESS.",
      changed: ["1-B"],
      rows: [
        { label: "R1 (ABCD)", cells: { A: "a(A)", B: "a(B)", C: "a(C)", D: "a(D)", E: "a(E)" } },
        { label: "R2 (CDE)", cells: { A: "a(A)", B: "a(B)", C: "a(C)", D: "a(D)", E: "a(E)" } }
      ]
    }
  ];

  let chaseIdx = 0;
  const chaseTitle = document.getElementById("chase-step-title");
  const chaseNote = document.getElementById("chase-step-note");
  const chaseTableWrap = document.getElementById("chase-table-wrap");
  const chasePrev = document.getElementById("chase-prev");
  const chaseNext = document.getElementById("chase-next");
  const chaseReset = document.getElementById("chase-reset");

  function renderChase() {
    const step = CHASE_STEPS[chaseIdx];
    chaseTitle.textContent = step.title;
    chaseNote.textContent = step.note;
    chasePrev.disabled = chaseIdx === 0;
    chaseNext.disabled = chaseIdx === CHASE_STEPS.length - 1;

    const bodyRows = step.rows.map((r, rIdx) => {
      const allA = SOAL1_ATTRS.every((a) => r.cells[a].startsWith("a("));
      const cellsHtml = SOAL1_ATTRS.map((a) => {
        const val = r.cells[a];
        const isChanged = step.changed.includes(`${rIdx}-${a}`);
        let cls = "";
        if (isChanged) cls = "cell-highlight";
        else if (allA) cls = "cell-all-a";
        return `<td class="${cls}"><code>${val}</code></td>`;
      }).join("");
      const statusText = allA ? "Semua a(...) - Lossless" : "Belum penuh";
      return `<tr><th>${r.label}</th>${cellsHtml}<td>${statusText}</td></tr>`;
    }).join("");

    chaseTableWrap.innerHTML = `
      <table>
        <thead>
          <tr><th>Relasi</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>Status Baris</th></tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;
  }

  chasePrev.addEventListener("click", () => {
    if (chaseIdx > 0) {
      chaseIdx -= 1;
      renderChase();
    }
  });
  chaseNext.addEventListener("click", () => {
    if (chaseIdx < CHASE_STEPS.length - 1) {
      chaseIdx += 1;
      renderChase();
    }
  });
  chaseReset.addEventListener("click", () => {
    chaseIdx = 0;
    renderChase();
  });
  renderChase();

  // 3C: Ullman Dependency Preservation Inspector
  const ULLMAN_CHECKS = [
    {
      id: "ab",
      fd: "A → B",
      preserved: true,
      start: "{A}",
      steps: [
        "Cek pada R1(A,B,C,D): irisan dengan hasil adalah {A}. Dari F1, A⁺ di R1 = {A, B, D}.",
        "Hasil diperbarui menjadi {A, B, D}."
      ],
      finalResult: "{A, B, D}",
      conclusion: "Terjaga (Preserved): B sudah termuat di {A, B, D}."
    },
    {
      id: "cde",
      fd: "CD → E",
      preserved: true,
      start: "{C, D}",
      steps: [
        "Cek pada R1(A,B,C,D): CD⁺ di R1 = {A, B, C, D}, sehingga hasil = {A, B, C, D}.",
        "Cek pada R2(C,D,E): irisan dengan hasil adalah {C, D}. CD⁺ di R2 = {C, D, E}, sehingga hasil = {A, B, C, D, E}."
      ],
      finalResult: "{A, B, C, D, E}",
      conclusion: "Terjaga (Preserved): E sudah termuat di {A, B, C, D, E}."
    },
    {
      id: "bd",
      fd: "B → D",
      preserved: true,
      start: "{B}",
      steps: [
        "Cek pada R1(A,B,C,D): irisan dengan hasil adalah {B}. Dari F1, B⁺ di R1 = {B, D}.",
        "Hasil diperbarui menjadi {B, D}."
      ],
      finalResult: "{B, D}",
      conclusion: "Terjaga (Preserved): D sudah termuat di {B, D}."
    },
    {
      id: "ea",
      fd: "E → A",
      preserved: false,
      start: "{E}",
      steps: [
        "Cek pada R1(A,B,C,D): irisan {E} ∩ R1 = ∅, tidak ada penambahan.",
        "Cek pada R2(C,D,E): irisan {E} ∩ R2 = {E}. Dari F2, E⁺ di R2 = {D, E} (lewat E → A → B → D, diproyeksikan ke R2 menjadi E → D). Hasil menjadi {D, E}.",
        "Iterasi ulang ke R1(A,B,C,D): irisan {D, E} ∩ R1 = {D}. Di R1, D⁺ = {D} (tidak menambah atribut baru). Iterasi berhenti di {D, E}."
      ],
      finalResult: "{D, E}",
      conclusion: "HILANG (Not Preserved): A tidak pernah muncul dalam hasil akhir {D, E}."
    }
  ];

  const ullmanTabsWrap = document.getElementById("ullman-tabs");
  const ullmanDetail = document.getElementById("ullman-detail");
  let activeUllmanId = "ab";

  function renderUllman() {
    const item = ULLMAN_CHECKS.find((u) => u.id === activeUllmanId);
    ullmanTabsWrap.querySelectorAll(".tab-btn").forEach((btn) => {
      const selected = btn.dataset.ullmanId === activeUllmanId;
      btn.setAttribute("aria-selected", String(selected));
    });
    ullmanDetail.className = item.preserved ? "feedback is-good" : "feedback is-bad";
    const statusTag = item.preserved
      ? `<span class="status-tag good">Terjaga:</span>`
      : `<span class="status-tag bad">Hilang:</span>`;
    ullmanDetail.innerHTML = `
      <div>${statusTag} Uji Ullman untuk <code>${item.fd}</code> (Mulai <code>hasil = ${item.start}</code>)</div>
      <ol class="step-ol">${item.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
      <p style="margin:6px 0 0;"><strong>Hasil Akhir:</strong> <code>${item.finalResult}</code> (${item.conclusion})</p>
    `;
  }

  ULLMAN_CHECKS.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn";
    btn.setAttribute("role", "tab");
    btn.id = `tab-ullman-${item.id}`;
    btn.dataset.ullmanId = item.id;
    btn.setAttribute("aria-selected", String(idx === 0));
    btn.setAttribute("aria-controls", "ullman-detail");
    btn.textContent = `${item.fd} (${item.preserved ? "Terjaga" : "Hilang"})`;
    btn.addEventListener("click", () => {
      activeUllmanId = item.id;
      renderUllman();
    });
    btn.addEventListener("keydown", (e) => {
      const btns = Array.from(ullmanTabsWrap.querySelectorAll(".tab-btn"));
      const cur = btns.indexOf(btn);
      if (e.key === "ArrowRight") {
        const next = btns[(cur + 1) % btns.length];
        next.focus();
        activeUllmanId = next.dataset.ullmanId;
        renderUllman();
      } else if (e.key === "ArrowLeft") {
        const prev = btns[(cur - 1 + btns.length) % btns.length];
        prev.focus();
        activeUllmanId = prev.dataset.ullmanId;
        renderUllman();
      }
    });
    ullmanTabsWrap.appendChild(btn);
  });

  renderUllman();

  /* ---------------------------------------------------------
     8. SOAL 4: KHS Derived Attributes Quiz & 5-Stage Normalization Explorer
     --------------------------------------------------------- */
  const DERIVED_ITEMS = [
    { id: "no", label: "NO (1..8)", isDerived: true },
    { id: "nim", label: "NOMOR MAHASISWA (035951)", isDerived: false },
    { id: "nama_mhs", label: "NAMA MAHASISWA", isDerived: false },
    { id: "kode_mk", label: "KODE MATA KULIAH", isDerived: false },
    { id: "sks", label: "SKS", isDerived: false },
    { id: "kode_dosen", label: "KODE DOSEN", isDerived: false },
    { id: "nilai", label: "NILAI", isDerived: false },
    { id: "nilai_x_sks", label: "NILAI X SKS", isDerived: true },
    { id: "jumlah_sks", label: "JUMLAH SKS (20)", isDerived: true },
    { id: "ip", label: "INDEKS PRESTASI (3,68)", isDerived: true },
    { id: "total_nilai", label: "TOTAL NILAI (73,50)", isDerived: true },
    { id: "semester", label: "SEMESTER & TAHUN", isDerived: false }
  ];

  const derivedOptionsWrap = document.getElementById("derived-options");
  const derivedCheckBtn = document.getElementById("derived-check");
  const derivedResetBtn = document.getElementById("derived-reset");
  const derivedFeedback = document.getElementById("derived-feedback");

  DERIVED_ITEMS.forEach((item) => {
    const label = document.createElement("label");
    label.className = "check-tile";
    label.dataset.derivedId = item.id;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = item.id;
    const span = document.createElement("span");
    span.textContent = item.label;
    label.appendChild(cb);
    label.appendChild(span);
    derivedOptionsWrap.appendChild(label);
  });

  derivedCheckBtn.addEventListener("click", () => {
    const tiles = Array.from(derivedOptionsWrap.querySelectorAll(".check-tile"));
    const selectedIds = tiles
      .filter((t) => t.querySelector("input").checked)
      .map((t) => t.dataset.derivedId);

    tiles.forEach((t) => t.classList.remove("is-correct", "is-wrong"));

    if (selectedIds.length === 0) {
      derivedFeedback.className = "feedback is-warn";
      derivedFeedback.innerHTML = `<span class="status-tag warn">Perlu Pilihan:</span> Pilih atribut-atribut turunan/laporan sebelum menekan Periksa Pilihan.`;
      return;
    }

    const expectedIds = DERIVED_ITEMS.filter((i) => i.isDerived).map((i) => i.id);
    const expectedSet = new Set(expectedIds);
    const isExact =
      selectedIds.length === expectedIds.length && selectedIds.every((id) => expectedSet.has(id));

    tiles.forEach((t) => {
      const id = t.dataset.derivedId;
      const checked = t.querySelector("input").checked;
      if (checked && expectedSet.has(id)) t.classList.add("is-correct");
      if (checked && !expectedSet.has(id)) t.classList.add("is-wrong");
    });

    if (isExact) {
      derivedFeedback.className = "feedback is-good";
      derivedFeedback.innerHTML = `<span class="status-tag good">Tepat (5/5):</span> <code>NO</code> adalah nomor urut cetak, <code>NILAI X SKS</code> hasil perkalian, serta <code>JUMLAH SKS</code>, <code>INDEKS PRESTASI</code>, dan <code>TOTAL NILAI</code> adalah ringkasan agregasi query, sehingga kelimanya tidak disimpan sebagai kolom tabel normal.`;
    } else {
      const missedCount = expectedIds.filter((id) => !selectedIds.includes(id)).length;
      const extraCount = selectedIds.filter((id) => !expectedSet.has(id)).length;
      derivedFeedback.className = "feedback is-bad";
      derivedFeedback.innerHTML = `<span class="status-tag bad">Belum Tepat:</span> Masih ada ${missedCount} atribut turunan yang terlewat dan ${extraCount} atribut dasar yang ikut dipilih. Atribut turunan yang harus dibuang: <code>NO</code>, <code>NILAI X SKS</code>, <code>JUMLAH SKS</code>, <code>INDEKS PRESTASI</code>, dan <code>TOTAL NILAI</code>.`;
    }
  });

  derivedResetBtn.addEventListener("click", () => {
    derivedOptionsWrap.querySelectorAll(".check-tile").forEach((t) => {
      t.classList.remove("is-correct", "is-wrong");
      t.querySelector("input").checked = false;
    });
    clearFeedback(derivedFeedback);
  });

  // 4B: 5-Stage Normalization Explorer
  const KHS_ROWS = [
    { no: 1, mk: "W1-101", namaMk: "PANCASILA", sks: 2, kdDos: "M101", namaDos: "ETIK KUSWANDARI", nilai: "4,00", nSks: "8,00" },
    { no: 2, mk: "W1-142", namaMk: "AGAMA", sks: 2, kdDos: "M101", namaDos: "ETIK KUSWANDARI", nilai: "4,00", nSks: "8,00" },
    { no: 3, mk: "P1-152", namaMk: "BUDAYA", sks: 2, kdDos: "M101", namaDos: "ETIK KUSWANDARI", nilai: "4,00", nSks: "8,00" },
    { no: 4, mk: "W1-151", namaMk: "PEMROGRAMAN", sks: 3, kdDos: "M102", namaDos: "AGUS MULYADI", nilai: "3,50", nSks: "10,50" },
    { no: 5, mk: "W1-171", namaMk: "PENG. ALGORITMA", sks: 3, kdDos: "M102", namaDos: "AGUS MULYADI", nilai: "3,00", nSks: "9,00" },
    { no: 6, mk: "P1-141", namaMk: "E-COMMERCE", sks: 3, kdDos: "M102", namaDos: "AGUS MULYADI", nilai: "4,00", nSks: "12,00" },
    { no: 7, mk: "P1-121", namaMk: "ARSITEKTUR KOMP.", sks: 3, kdDos: "M111", namaDos: "AJI PRANOTO", nilai: "3,50", nSks: "10,50" },
    { no: 8, mk: "P1-163", namaMk: "TUGAS LAB", sks: 2, kdDos: "M111", namaDos: "AJI PRANOTO", nilai: "3,75", nSks: "7,50" }
  ];

  function renderNormStage(stage) {
    if (stage === "unf") {
      return `
        <h4>Tahap 1: Bentuk Tidak Normal (UNF)</h4>
        <p class="muted-note">Sesuai bentuk dokumen fisik KHS: ada <em>repeating group</em> 8 mata kuliah untuk 1 mahasiswa, sel dosen yang di-merge (<code>M101</code>, <code>M102</code>, <code>M111</code>), serta kolom/ringkasan turunan.</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fakultas</th><th>Alamat</th><th>NIM</th><th>Nama Mhs</th><th>Smt</th><th>Thn</th>
                <th>No</th><th>Kd MK</th><th>Nama Mata Kuliah</th><th>SKS</th><th>Kd Dos</th><th>Nama Dosen</th><th>Nilai</th><th>Nilai x SKS</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td rowspan="8">MIPA</td><td rowspan="8">Jln. Diponegoro 21, Jakarta</td><td rowspan="8">035951</td><td rowspan="8">Ahmad Luthfi Harun</td><td rowspan="8">2</td><td rowspan="8">2024</td>
                <td>1</td><td>W1-101</td><td>PANCASILA</td><td>2</td><td rowspan="3">M101</td><td rowspan="3">ETIK KUSWANDARI</td><td>4,00</td><td>8,00</td>
              </tr>
              <tr><td>2</td><td>W1-142</td><td>AGAMA</td><td>2</td><td>4,00</td><td>8,00</td></tr>
              <tr><td>3</td><td>P1-152</td><td>BUDAYA</td><td>2</td><td>4,00</td><td>8,00</td></tr>
              <tr><td>4</td><td>W1-151</td><td>PEMROGRAMAN</td><td>3</td><td rowspan="3">M102</td><td rowspan="3">AGUS MULYADI</td><td>3,50</td><td>10,50</td></tr>
              <tr><td>5</td><td>W1-171</td><td>PENG. ALGORITMA</td><td>3</td><td>3,00</td><td>9,00</td></tr>
              <tr><td>6</td><td>P1-141</td><td>E-COMMERCE</td><td>3</td><td>4,00</td><td>12,00</td></tr>
              <tr><td>7</td><td>P1-121</td><td>ARSITEKTUR KOMP.</td><td>3</td><td rowspan="2">M111</td><td rowspan="2">AJI PRANOTO</td><td>3,50</td><td>10,50</td></tr>
              <tr><td>8</td><td>P1-163</td><td>TUGAS LAB</td><td>2</td><td>3,75</td><td>7,50</td></tr>
              <tr>
                <td colspan="14" class="cell-highlight">Ringkasan Laporan UNF (Atribut Turunan): JUMLAH SKS = 20 | INDEKS PRESTASI = 3,68 | TOTAL NILAI = 73,50</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }

    if (stage === "1nf") {
      const rows = KHS_ROWS.map((r) => `
        <tr>
          <td>035951</td><td>Ahmad Luthfi Harun</td><td>Jln. Diponegoro 21, Jakarta</td><td>MIPA</td>
          <td>2</td><td>2024</td><td>${r.mk}</td><td>${r.namaMk}</td><td>${r.sks}</td><td>${r.kdDos}</td><td>${r.namaDos}</td><td>${r.nilai}</td>
        </tr>
      `).join("");
      return `
        <h4>Tahap 2: Normal ke-1 (1NF)</h4>
        <p class="muted-note">Semua sel menjadi atomik (tanpa merge atau repeating group), atribut turunan dibuang, dan ditetapkan Primary Key komposit: <code>(<u>nim</u>, <u>semester</u>, <u>tahun</u>, <u>kode_mk</u>)</code>.</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th><u>nim</u></th><th>nama_mhs</th><th>alamat</th><th>fakultas</th>
                <th><u>semester</u></th><th><u>tahun</u></th><th><u>kode_mk</u></th>
                <th>nama_mk</th><th>sks</th><th>kode_dosen</th><th>nama_dosen</th><th>nilai</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }

    if (stage === "2nf") {
      const mkRows = KHS_ROWS.map((r) => `<tr><td>${r.mk}</td><td>${r.namaMk}</td><td>${r.sks}</td></tr>`).join("");
      const detRows = KHS_ROWS.map((r) => `<tr><td>KHS01</td><td>${r.mk}</td><td>${r.kdDos}</td><td>${r.namaDos}</td><td>${r.nilai}</td></tr>`).join("");
      return `
        <h4>Tahap 3: Normal ke-2 (2NF)</h4>
        <p class="muted-note">Menghapus ketergantungan parsial terhadap PK komposit (<code>nim &rarr; nama_mhs, alamat, fakultas</code> dan <code>kode_mk &rarr; nama_mk, sks</code>), serta memisahkan header KHS. Dihasilkan 4 tabel:</p>
        <div class="split-grid">
          <div>
            <p><strong>1. MAHASISWA</strong>(<u>nim</u>, nama_mhs, alamat, fakultas)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>nim</u></th><th>nama_mhs</th><th>alamat</th><th>fakultas</th></tr></thead>
                <tbody><tr><td>035951</td><td>Ahmad Luthfi Harun</td><td>Jln. Diponegoro 21, Jakarta</td><td>MIPA</td></tr></tbody>
              </table>
            </div>
            <p><strong>2. KHS</strong>(<u>id_khs</u>, nim FK, semester, tahun)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>id_khs</u></th><th>nim (FK)</th><th>semester</th><th>tahun</th></tr></thead>
                <tbody><tr><td>KHS01</td><td>035951</td><td>2</td><td>2024</td></tr></tbody>
              </table>
            </div>
            <p><strong>3. MATA_KULIAH</strong>(<u>kode_mk</u>, nama_mk, sks)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>kode_mk</u></th><th>nama_mk</th><th>sks</th></tr></thead>
                <tbody>${mkRows}</tbody>
              </table>
            </div>
          </div>
          <div>
            <p><strong>4. KHS_DETAIL_2NF</strong>(<u>id_khs FK</u>, <u>kode_mk FK</u>, kode_dosen, nama_dosen, nilai)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>id_khs</u></th><th><u>kode_mk</u></th><th>kode_dosen</th><th>nama_dosen (Transitif)</th><th>nilai</th></tr></thead>
                <tbody>${detRows}</tbody>
              </table>
            </div>
            <p class="muted-note">Masalah tersisa pada 2NF: masih ada ketergantungan transitif <code>(id_khs, kode_mk) &rarr; kode_dosen &rarr; nama_dosen</code> sehingga nama dosen berulang.</p>
          </div>
        </div>
      `;
    }

    if (stage === "3nf") {
      const detRows = KHS_ROWS.map((r) => `<tr><td>KHS01</td><td>${r.mk}</td><td>${r.kdDos}</td><td>${r.nilai}</td></tr>`).join("");
      return `
        <h4>Tahap 4: Normal ke-3 (3NF)</h4>
        <p class="muted-note">Menghapus ketergantungan transitif <code>kode_dosen &rarr; nama_dosen</code> ke tabel master <code>DOSEN</code> (dan memisahkan tabel <code>FAKULTAS</code> untuk menghindari pengulangan nama fakultas). Total 6 tabel 3NF:</p>
        <div class="split-grid">
          <div>
            <p><strong>1. FAKULTAS</strong>(<u>kode_fakultas</u>, nama_fakultas)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>kode_fakultas</u></th><th>nama_fakultas</th></tr></thead>
                <tbody><tr><td>F01</td><td>MIPA</td></tr></tbody>
              </table>
            </div>
            <p><strong>2. MAHASISWA</strong>(<u>nim</u>, nama_mhs, alamat, kode_fakultas FK)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>nim</u></th><th>nama_mhs</th><th>alamat</th><th>kode_fakultas (FK)</th></tr></thead>
                <tbody><tr><td>035951</td><td>Ahmad Luthfi Harun</td><td>Jln. Diponegoro 21, Jakarta</td><td>F01</td></tr></tbody>
              </table>
            </div>
            <p><strong>3. DOSEN</strong>(<u>kode_dosen</u>, nama_dosen)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>kode_dosen</u></th><th>nama_dosen</th></tr></thead>
                <tbody>
                  <tr><td>M101</td><td>ETIK KUSWANDARI</td></tr>
                  <tr><td>M102</td><td>AGUS MULYADI</td></tr>
                  <tr><td>M111</td><td>AJI PRANOTO</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <p><strong>4. KHS</strong> &amp; <strong>5. MATA_KULIAH</strong> tetap sama seperti tahap 2NF.</p>
            <p><strong>6. KHS_DETAIL</strong>(<u>id_khs FK</u>, <u>kode_mk FK</u>, kode_dosen FK, nilai)</p>
            <div class="table-scroll">
              <table>
                <thead><tr><th><u>id_khs (FK)</u></th><th><u>kode_mk (FK)</u></th><th>kode_dosen (FK)</th><th>nilai</th></tr></thead>
                <tbody>${detRows}</tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <h4>Tahap 5: Uji Bentuk Normal Boyce-Codd (BCNF) dan Skema Relasional</h4>
      <p class="muted-note">Syarat BCNF: untuk setiap FD nontrivial <code>&alpha; &rarr; &beta;</code> pada tabel, sisi kiri (<code>&alpha;</code>) wajib berupa Superkey tabel tersebut.</p>
      <div class="table-scroll">
        <table>
          <thead>
            <tr><th>Tabel 3NF</th><th>FD Nontrivial di Tabel</th><th>Candidate Key</th><th>Semua Sisi Kiri Superkey?</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>1. FAKULTAS</strong></td><td><code>kode_fakultas &rarr; nama_fakultas</code></td><td><code>kode_fakultas</code></td><td>Ya (Memenuhi BCNF)</td></tr>
            <tr><td><strong>2. MAHASISWA</strong></td><td><code>nim &rarr; nama_mhs, alamat, kode_fakultas</code></td><td><code>nim</code></td><td>Ya (Memenuhi BCNF)</td></tr>
            <tr><td><strong>3. MATA_KULIAH</strong></td><td><code>kode_mk &rarr; nama_mk, sks</code></td><td><code>kode_mk</code></td><td>Ya (Memenuhi BCNF)</td></tr>
            <tr><td><strong>4. DOSEN</strong></td><td><code>kode_dosen &rarr; nama_dosen</code></td><td><code>kode_dosen</code></td><td>Ya (Memenuhi BCNF)</td></tr>
            <tr><td><strong>5. KHS</strong></td><td><code>id_khs &harr; (nim, semester, tahun)</code></td><td><code>{id_khs}, {nim, semester, tahun}</code></td><td>Ya (Memenuhi BCNF)</td></tr>
            <tr><td><strong>6. KHS_DETAIL</strong></td><td><code>(id_khs, kode_mk) &rarr; kode_dosen, nilai</code></td><td><code>(id_khs, kode_mk)</code></td><td>Ya (Memenuhi BCNF)</td></tr>
          </tbody>
        </table>
      </div>
      <div class="svg-wrap">
        <svg viewBox="0 0 760 205" width="760" height="205" role="img" aria-label="Diagram skema relasional akhir KHS 3NF dan BCNF dengan 6 tabel" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <marker id="schema-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <polygon points="0 0, 6 3, 0 6" fill="var(--text-primary)"></polygon>
            </marker>
          </defs>
          <rect x="2" y="2" width="756" height="201" rx="8" fill="var(--bg-surface)" stroke="var(--border)"></rect>
          <text x="16" y="22" font-size="11" font-weight="700" fill="var(--text-primary)">SKEMA RELASIONAL AKHIR KHS (3NF DAN BCNF)</text>

          <rect x="16" y="34" width="160" height="58" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.4"></rect>
          <rect x="16" y="34" width="160" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="96" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">FAKULTAS</text>
          <text x="24" y="68" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK kode_fakultas</text>
          <text x="24" y="83" font-size="10" fill="var(--text-body)">nama_fakultas</text>

          <rect x="16" y="112" width="174" height="76" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.4"></rect>
          <rect x="16" y="112" width="174" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="103" y="126" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">MAHASISWA</text>
          <text x="24" y="146" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK nim (035951)</text>
          <text x="24" y="161" font-size="10" fill="var(--text-body)">nama_mhs, alamat</text>
          <text x="24" y="176" font-size="10" font-weight="700" fill="var(--accent-text)">FK kode_fakultas</text>

          <rect x="234" y="34" width="212" height="76" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.4"></rect>
          <rect x="234" y="34" width="212" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="340" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">KHS (Header Semester)</text>
          <text x="242" y="68" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK id_khs [CK: nim, smt, thn]</text>
          <text x="242" y="83" font-size="10" font-weight="700" fill="var(--accent-text)">FK nim -&gt; MAHASISWA</text>
          <text x="242" y="98" font-size="10" fill="var(--text-body)">semester (2), tahun (2024)</text>

          <rect x="234" y="126" width="234" height="62" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.5"></rect>
          <rect x="234" y="126" width="234" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="351" y="140" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">KHS_DETAIL (Nilai)</text>
          <text x="242" y="160" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK,FK (id_khs, kode_mk)</text>
          <text x="242" y="175" font-size="10" font-weight="700" fill="var(--accent-text)">FK kode_dosen -&gt; DOSEN | nilai</text>

          <rect x="528" y="34" width="214" height="62" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.4"></rect>
          <rect x="528" y="34" width="214" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="635" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">MATA_KULIAH</text>
          <text x="536" y="68" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK kode_mk (W1-101, ...)</text>
          <text x="536" y="83" font-size="10" fill="var(--text-body)">nama_mk, sks</text>

          <rect x="528" y="122" width="214" height="62" rx="6" fill="var(--bg-page)" stroke="var(--border-strong)" stroke-width="1.4"></rect>
          <rect x="528" y="122" width="214" height="20" rx="4" fill="var(--accent)"></rect>
          <text x="635" y="136" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-on)">DOSEN</text>
          <text x="536" y="156" font-size="10" font-weight="700" fill="var(--text-primary)" text-decoration="underline">PK kode_dosen (M101, ...)</text>
          <text x="536" y="171" font-size="10" fill="var(--text-body)">nama_dosen</text>

          <line x1="96" y1="92" x2="96" y2="110" stroke="var(--text-primary)" stroke-width="1.4" marker-end="url(#schema-arrow)"></line>
          <polyline points="190,144 212,144 212,76 232,76" fill="none" stroke="var(--text-primary)" stroke-width="1.4" marker-end="url(#schema-arrow)"></polyline>
          <line x1="340" y1="110" x2="340" y2="124" stroke="var(--text-primary)" stroke-width="1.4" marker-end="url(#schema-arrow)"></line>
          <polyline points="528,68 496,68 496,152 470,152" fill="none" stroke="var(--text-primary)" stroke-width="1.4" marker-end="url(#schema-arrow)"></polyline>
          <line x1="528" y1="168" x2="470" y2="168" stroke="var(--text-primary)" stroke-width="1.4" marker-end="url(#schema-arrow)"></line>
        </svg>
      </div>
    `;
  }

  const normTabsWrap = document.getElementById("norm-tabs");
  const normPanel = document.getElementById("norm-panel");
  let activeNormStage = "unf";

  function selectNormStage(stage) {
    activeNormStage = stage;
    const btns = Array.from(normTabsWrap.querySelectorAll(".tab-btn"));
    btns.forEach((b) => {
      const selected = b.dataset.norm === stage;
      b.setAttribute("aria-selected", String(selected));
      if (selected) normPanel.setAttribute("aria-labelledby", b.id);
    });
    normPanel.innerHTML = renderNormStage(stage);
  }

  normTabsWrap.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectNormStage(btn.dataset.norm));
    btn.addEventListener("keydown", (e) => {
      const btns = Array.from(normTabsWrap.querySelectorAll(".tab-btn"));
      const cur = btns.indexOf(btn);
      if (e.key === "ArrowRight") {
        const next = btns[(cur + 1) % btns.length];
        next.focus();
        selectNormStage(next.dataset.norm);
      } else if (e.key === "ArrowLeft") {
        const prev = btns[(cur - 1 + btns.length) % btns.length];
        prev.focus();
        selectNormStage(prev.dataset.norm);
      }
    });
  });

  selectNormStage(activeNormStage);
});
