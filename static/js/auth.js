(function () {
  // ລະຫັດຜ່ານເລີ່ມຕົ້ນ: changeme123 — ປ່ຽນໂດຍແທນຄ່າ hash ນີ້ (ເບິ່ງວິທີໃນ README.md)
  var CORRECT_HASH =
    "494a715f7e9b4071aca61bac42ca858a309524e5864f0920030862a4ae7589be";
  var STORAGE_KEY = "lang-notes-auth";

  var form = document.getElementById("login-form");
  if (!form) return;

  async function sha256Hex(text) {
    var enc = new TextEncoder().encode(text);
    var buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf))
      .map(function (b) {
        return b.toString(16).padStart(2, "0");
      })
      .join("");
  }

  function unlock() {
    document.documentElement.classList.add("authed");
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {}
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var input = document.getElementById("login-password").value;
    var errorEl = document.getElementById("login-error");
    var hash = await sha256Hex(input);
    if (hash === CORRECT_HASH) {
      errorEl.classList.add("hidden");
      unlock();
    } else {
      errorEl.classList.remove("hidden");
    }
  });
})();
