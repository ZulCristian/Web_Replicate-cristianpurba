/* ==========================================================================
   script.js - WWF recreation (Assignment 16)
   Tidak perlu mengubah index.html. Fitur:
     1. Navbar mengecil saat halaman di-scroll
     2. Smooth scroll untuk link #anchor (mengikuti prefers-reduced-motion)
     3. Menu navbar menandai section yang sedang dilihat (scrollspy)
     4. Tombol panah pada "Donate" membuka menu dropdown
     5. Tombol Search membuka kotak pencarian isi halaman
   Semua kelas gaya memakai Tailwind (ditambahkan lewat JavaScript).
   ========================================================================== */
(function () {
    "use strict";

    /* ---------- Pengaturan ---------- */
    var SHRINK_ON = 60;   // navbar mengecil jika scrollY lebih dari ini
    var SHRINK_OFF = 20;  // navbar kembali besar jika scrollY kurang dari ini
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var scrollBehavior = reduceMotion ? "auto" : "smooth";

    /* ---------- Elemen utama ---------- */
    var navbar = document.querySelector(".navbar");
    var mainEl = document.getElementById("main");

    /* ---------- Fungsi bantu ---------- */

    // Membuat elemen: h("div", "kelas", {atribut}, [anak])
    function h(tag, className, attrs, children) {
        var el = document.createElement(tag);
        if (className) el.className = className;
        if (attrs) {
            Object.keys(attrs).forEach(function (key) {
                el.setAttribute(key, attrs[key]);
            });
        }
        (children || []).forEach(function (child) {
            el.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
        });
        return el;
    }

    // Menghapus huruf besar dan aksen agar pencarian lebih longgar
    function normalize(text) {
        return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    // Elemen yang bisa difokuskan di dalam sebuah wadah
    function focusableIn(container) {
        return Array.prototype.slice.call(
            container.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')
        );
    }

    // Menggulung ke elemen tertentu dengan lembut
    function scrollToElement(el, block) {
        el.scrollIntoView({ behavior: scrollBehavior, block: block || "start" });
    }

    /* ======================================================================
       1 + 3. SCROLL: navbar mengecil dan menu aktif (scrollspy)
       Satu listener scroll dengan requestAnimationFrame supaya ringan.
       ====================================================================== */

    var navLinks = Array.prototype.slice.call(
        document.querySelectorAll('nav[aria-label="Main navigation"] a[href^="#"]')
    );

    // Pasangan: link menu -> section tujuan (urut sesuai posisi di halaman)
    var spyItems = navLinks
        .map(function (link) {
            return { link: link, target: document.querySelector(link.getAttribute("href")) };
        })
        .filter(function (item) { return item.target; })
        .sort(function (a, b) {
            return a.target.getBoundingClientRect().top - b.target.getBoundingClientRect().top;
        });

    var ACTIVE_CLASSES = ["underline", "underline-offset-4", "decoration-2"];
    var currentActive = null;

    function setActiveLink(link) {
        if (link === currentActive) return;
        if (currentActive) {
            ACTIVE_CLASSES.forEach(function (c) { currentActive.classList.remove(c); });
            currentActive.removeAttribute("aria-current");
        }
        if (link) {
            ACTIVE_CLASSES.forEach(function (c) { link.classList.add(c); });
            link.setAttribute("aria-current", "location");
        }
        currentActive = link;
    }

    function updateOnScroll() {
        var y = window.scrollY || window.pageYOffset;

        // 1. Navbar kecil / besar (dengan jarak aman agar tidak berkedip)
        if (navbar) {
            if (y > SHRINK_ON) {
                navbar.classList.add("shrink");
            } else if (y < SHRINK_OFF) {
                navbar.classList.remove("shrink");
            }
        }

        // 3. Menu aktif: section terakhir yang bagian atasnya sudah lewat garis acuan
        if (spyItems.length) {
            var headerHeight = navbar ? navbar.offsetHeight : 0;
            var line = headerHeight + window.innerHeight * 0.3;
            var found = null;
            spyItems.forEach(function (item) {
                var rect = item.target.getBoundingClientRect();
                if (rect.top <= line && rect.bottom > headerHeight) found = item.link;
            });
            setActiveLink(found);
        }
    }

    var ticking = false;
    function requestUpdate() {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
            ticking = false;
            updateOnScroll();
        });
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    updateOnScroll();

    /* ======================================================================
       2. SMOOTH SCROLL untuk semua link #anchor
       ====================================================================== */
    document.addEventListener("click", function (event) {
        var link = event.target.closest('a[href^="#"]');
        if (!link) return;

        var id = link.getAttribute("href");
        if (id.length < 2) return; // "#" saja: biarkan default

        var target = document.querySelector(id);
        if (!target) return;

        event.preventDefault();
        scrollToElement(target, "start");
        if (history.pushState) history.pushState(null, "", id);

        // Pindahkan fokus ke tujuan agar pengguna keyboard tidak "tertinggal"
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
    });

    /* ======================================================================
       4. DROPDOWN tombol panah "Donate"
       ====================================================================== */
    var donateToggle = document.querySelector('button[aria-label="More donate options"]');

    if (donateToggle) {
        var donateWrap = donateToggle.parentElement;
        donateWrap.classList.add("relative");

        var donateItems = [
            { label: "Donate now", href: "#get-involved" },
            { label: "Adopt a tiger", href: "#species" },
            { label: "Gift and estate planning", href: "#legacy" },
            { label: "Visit WWFGifts", href: "#gifts" }
        ];

        var menu = h(
            "div",
            "hidden absolute right-0 top-full mt-2 w-64 py-2 rounded-lg bg-white shadow-lg ring-1 ring-black/10 z-[10000]",
            { role: "menu", id: "donate-menu", "aria-label": "Donate options" },
            donateItems.map(function (item) {
                return h(
                    "a",
                    "block px-5 py-3 text-base text-[#111] hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black",
                    { href: item.href, role: "menuitem" },
                    [item.label]
                );
            })
        );
        donateWrap.appendChild(menu);

        donateToggle.setAttribute("aria-haspopup", "menu");
        donateToggle.setAttribute("aria-expanded", "false");
        donateToggle.setAttribute("aria-controls", "donate-menu");

        var menuOpen = false;

        var setMenu = function (open, returnFocus) {
            menuOpen = open;
            menu.classList.toggle("hidden", !open);
            donateToggle.setAttribute("aria-expanded", String(open));
            if (open) {
                focusableIn(menu)[0].focus();
            } else if (returnFocus) {
                donateToggle.focus();
            }
        };

        donateToggle.addEventListener("click", function () {
            setMenu(!menuOpen, false);
        });

        // Tutup saat klik di luar
        document.addEventListener("click", function (event) {
            if (menuOpen && !donateWrap.contains(event.target)) setMenu(false, false);
        });

        // Tutup saat salah satu pilihan diklik
        menu.addEventListener("click", function (event) {
            if (event.target.closest("a")) setMenu(false, false);
        });

        // Keyboard: Esc menutup, panah atas/bawah berpindah pilihan
        donateWrap.addEventListener("keydown", function (event) {
            if (!menuOpen) return;
            var items = focusableIn(menu);
            var index = items.indexOf(document.activeElement);

            if (event.key === "Escape") {
                event.preventDefault();
                setMenu(false, true);
            } else if (event.key === "ArrowDown") {
                event.preventDefault();
                items[(index + 1) % items.length].focus();
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                items[(index - 1 + items.length) % items.length].focus();
            } else if (event.key === "Tab") {
                setMenu(false, false);
            }
        });
    }

    /* ======================================================================
       5. PENCARIAN (tombol Search)
       Mencari teks pada judul dan paragraf di dalam <main>.
       ====================================================================== */
    var searchButton = document.querySelector('button[aria-label="Search"]');

    if (searchButton && mainEl) {
        var overlay = null;     // dibuat sekali, saat pertama dibuka
        var input = null;
        var resultsList = null;
        var statusEl = null;
        var closeButton = null;
        var searchIndex = [];   // [{ el, text, norm, section }]
        var highlightTimer = null;

        // Membangun daftar teks yang bisa dicari
        function buildIndex() {
            searchIndex = [];
            var seen = {};
            var nodes = mainEl.querySelectorAll("h1, h2, h3, p");
            Array.prototype.forEach.call(nodes, function (el) {
                var text = el.textContent.replace(/\s+/g, " ").trim();
                if (text.length < 3 || seen[text]) return;
                seen[text] = true;

                var sectionEl = el.closest("section[id]");
                var sectionTitle = "";
                if (sectionEl) {
                    var heading = sectionEl.querySelector("h2, h1");
                    sectionTitle = heading ? heading.textContent.replace(/\s+/g, " ").trim() : "";
                }
                searchIndex.push({ el: el, text: text, norm: normalize(text), section: sectionTitle });
            });
        }

        // Potongan teks di sekitar kata yang cocok, dengan <mark>
        function snippet(text, query) {
            var start = normalize(text).indexOf(query);
            var from = Math.max(0, start - 30);
            var to = Math.min(text.length, start + query.length + 70);
            var before = (from > 0 ? "… " : "") + text.slice(from, start);
            var match = text.slice(start, start + query.length);
            var after = text.slice(start + query.length, to) + (to < text.length ? " …" : "");

            var frag = document.createDocumentFragment();
            frag.appendChild(document.createTextNode(before));
            frag.appendChild(h("mark", "bg-yellow-200 text-black rounded-sm px-0.5", null, [match]));
            frag.appendChild(document.createTextNode(after));
            return frag;
        }

        // Menyorot sebentar elemen hasil pencarian
        function flash(el) {
            var classes = ["ring-4", "ring-[#d13f29]", "ring-offset-4", "rounded-sm"];
            classes.forEach(function (c) { el.classList.add(c); });
            clearTimeout(highlightTimer);
            highlightTimer = setTimeout(function () {
                classes.forEach(function (c) { el.classList.remove(c); });
            }, 2200);
        }

        function renderResults() {
            var query = normalize(input.value.trim());
            resultsList.textContent = "";

            if (query.length < 2) {
                statusEl.textContent = "Type at least 2 characters to search this page.";
                return;
            }

            var matches = searchIndex.filter(function (item) {
                return item.norm.indexOf(query) !== -1;
            });

            statusEl.textContent = matches.length === 0
                ? "No results for “" + input.value.trim() + "”."
                : matches.length + (matches.length === 1 ? " result" : " results") + " found.";

            matches.slice(0, 8).forEach(function (item) {
                var link = h(
                    "a",
                    "block rounded-lg px-4 py-3 hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black",
                    { href: "#" },
                    [
                        h("span", "block text-sm font-semibold text-[#d13f29]", null, [item.section || "WWF"]),
                        h("span", "block text-base text-[#111] leading-snug", null, [snippet(item.text, query)])
                    ]
                );
                link.addEventListener("click", function (event) {
                    event.preventDefault();
                    closeSearch(false);
                    scrollToElement(item.el, "center");
                    flash(item.el);
                });
                resultsList.appendChild(h("li", "", null, [link]));
            });
        }

        function buildOverlay() {
            input = h(
                "input",
                "flex-1 min-w-0 bg-transparent text-xl text-[#111] placeholder:text-gray-500 outline-none",
                { type: "search", id: "site-search", placeholder: "Search this page", autocomplete: "off", "aria-label": "Search this page" }
            );

            closeButton = h(
                "button",
                "shrink-0 flex items-center justify-center w-10 h-10 rounded-full text-[#111] hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
                { type: "button", "aria-label": "Close search" },
                ["✕"]
            );

            statusEl = h("p", "px-6 pt-4 text-sm text-gray-600", { "aria-live": "polite" });
            resultsList = h("ul", "px-2 pb-4 max-h-[60vh] overflow-y-auto");

            var box = h(
                "div",
                "mx-auto mt-[8vh] w-[92%] max-w-2xl rounded-2xl bg-white shadow-2xl",
                {},
                [
                    h("div", "flex items-center gap-3 border-b border-gray-200 px-6 py-4", null, [
                        h("span", "text-gray-500", { "aria-hidden": "true" }, ["⌕"]),
                        input,
                        closeButton
                    ]),
                    statusEl,
                    resultsList
                ]
            );

            overlay = h(
                "div",
                "hidden fixed inset-0 z-[10001] bg-black/50",
                { role: "dialog", "aria-modal": "true", "aria-label": "Search" },
                [box]
            );
            document.body.appendChild(overlay);

            input.addEventListener("input", renderResults);
            closeButton.addEventListener("click", function () { closeSearch(true); });

            // Klik area gelap menutup kotak pencarian
            overlay.addEventListener("mousedown", function (event) {
                if (event.target === overlay) closeSearch(true);
            });

            // Esc menutup, Tab berputar di dalam kotak
            overlay.addEventListener("keydown", function (event) {
                if (event.key === "Escape") {
                    event.preventDefault();
                    closeSearch(true);
                } else if (event.key === "Tab") {
                    var items = focusableIn(overlay);
                    var first = items[0];
                    var last = items[items.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
            });
        }

        function openSearch() {
            if (!overlay) buildOverlay();
            buildIndex();
            overlay.classList.remove("hidden");
            document.body.classList.add("overflow-hidden");
            searchButton.setAttribute("aria-expanded", "true");
            input.value = "";
            renderResults();
            input.focus();
        }

        function closeSearch(returnFocus) {
            if (!overlay) return;
            overlay.classList.add("hidden");
            document.body.classList.remove("overflow-hidden");
            searchButton.setAttribute("aria-expanded", "false");
            if (returnFocus) searchButton.focus();
        }

        searchButton.setAttribute("aria-haspopup", "dialog");
        searchButton.setAttribute("aria-expanded", "false");
        searchButton.addEventListener("click", openSearch);

        // Pintasan keyboard: tekan "/" untuk membuka pencarian
        document.addEventListener("keydown", function (event) {
            var tag = (event.target.tagName || "").toLowerCase();
            var typing = tag === "input" || tag === "textarea" || event.target.isContentEditable;
            if (event.key === "/" && !typing && (!overlay || overlay.classList.contains("hidden"))) {
                event.preventDefault();
                openSearch();
            }
        });
    }
})();