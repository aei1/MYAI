(function () {
  var input = document.getElementById("global-search");
  var resultsBox = document.getElementById("search-results");
  if (!input || !resultsBox) return;

  var indexUrl = input.dataset.indexUrl || "/index.json";
  var items = null;
  var loading = null;

  function loadIndex() {
    if (items) return Promise.resolve(items);
    if (!loading) {
      loading = fetch(indexUrl)
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          items = data;
          return items;
        });
    }
    return loading;
  }

  var TYPE_LABEL = {
    vocabulary: "ຄຳສັບ",
    grammar: "ໄວຍະກອນ",
    phrases: "ປະໂຫຍກ",
  };
  var SECTION_LABEL = {
    english: "ພາສາອັງກິດ",
    chinese: "ພາສາຈີນ",
  };

  function matches(item, q) {
    if (q.charAt(0) === "#") {
      var tagQ = q.slice(1);
      return item.tags.some(function (t) {
        return t.toLowerCase().indexOf(tagQ) !== -1;
      });
    }
    if (item.title.toLowerCase().indexOf(q) !== -1) return true;
    if (item.meaning && item.meaning.toLowerCase().indexOf(q) !== -1)
      return true;
    return item.tags.some(function (t) {
      return t.toLowerCase().indexOf(q) !== -1;
    });
  }

  function render(list) {
    resultsBox.innerHTML = "";
    if (list.length === 0) {
      var empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "ບໍ່ພົບຜົນການຄົ້ນຫາ";
      resultsBox.appendChild(empty);
    } else {
      list.slice(0, 20).forEach(function (item) {
        var a = document.createElement("a");
        a.href = item.url;
        a.className = "search-result-item";

        var title = document.createElement("span");
        title.className = "search-result-title";
        title.textContent = item.title;

        var meta = document.createElement("span");
        meta.className = "search-result-meta";
        var sectionLabel = SECTION_LABEL[item.section] || item.section;
        var typeLabel = TYPE_LABEL[item.type] || item.type;
        meta.textContent =
          sectionLabel + " · " + typeLabel + (item.meaning ? " · " + item.meaning : "");

        a.appendChild(title);
        a.appendChild(meta);
        resultsBox.appendChild(a);
      });
    }
    resultsBox.classList.remove("hidden");
  }

  input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    if (!q) {
      resultsBox.classList.add("hidden");
      return;
    }
    loadIndex().then(function (data) {
      var filtered = data.filter(function (item) {
        return matches(item, q);
      });
      render(filtered);
    });
  });

  input.addEventListener("focus", function () {
    if (input.value.trim()) resultsBox.classList.remove("hidden");
  });

  document.addEventListener("click", function (e) {
    if (!resultsBox.contains(e.target) && e.target !== input) {
      resultsBox.classList.add("hidden");
    }
  });
})();
