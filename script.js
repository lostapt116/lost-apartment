// 漢堡選單：點擊時切換「展開 / 收起」
const mobWrapper = document.querySelector(".mob-wrapper");
const hamburgerBtn = document.querySelector(".hamburger-btn");

hamburgerBtn.addEventListener("click", () => {
    const isOpen = mobWrapper.classList.toggle("open");
    hamburgerBtn.setAttribute("aria-expanded", isOpen);
    hamburgerBtn.setAttribute("aria-label", isOpen ? "關閉選單" : "開啟選單");
});

// 首頁（這些效果只有 index.html 有對應的元素，一定要先檢查存在，不然在其他頁面會整段中斷）
if (document.querySelector(".definition-item")) {
    // 迷惘的定義：跟著捲動顯現或收起（只在電腦版；手機版的定義本來就直接顯示）
    const definitionItems = document.querySelectorAll(".definition-item");
    const desktopOnly = window.matchMedia("(min-width: 769px)");

    function updateDefinitions() {
        definitionItems.forEach((item) => {
            if (!desktopOnly.matches) {
                item.classList.remove("revealed"); // 手機版不使用這個效果
                return;
            }
            const rect = item.getBoundingClientRect();
            const center = rect.top + rect.height / 2; // 這一組的中心點離螢幕上緣多遠

            // 中心點捲到螢幕 65% 高度以上：顯現定義；往回捲、掉回這條線以下：收起來
            item.classList.toggle("revealed", center < window.innerHeight * 0.65);
        });
    }

    window.addEventListener("scroll", updateDefinitions, { passive: true }); // 每次捲動都檢查
    window.addEventListener("resize", updateDefinitions);                    // 視窗大小改變時也檢查
    updateDefinitions();                                                     // 頁面載入時先檢查一次

    // 迷惘共同經歷
    const lostSame = document.querySelector(".lost-same");
    if (lostSame) {
        lostSame.addEventListener("mouseenter", () => {
            lostSame.classList.add("revealed");
        });
    }

    // 四個面向（gsap 也只有首頁有載入，一併檢查）
    if (typeof gsap !== "undefined") {
        gsap.registerPlugin(ScrollTrigger);

        const aspectsImg = document.querySelector(".aspects-img");
        if (aspectsImg) {
            ScrollTrigger.create({
                trigger: ".aspects-img",
                start: "top 80%",
                onEnter: () => {
                    aspectsImg.classList.add("revealed");
                },
            });
        }
    }
}

// 開門動畫：門開到哪裡跟著捲動位置走，往下捲慢慢打開，往上捲關回去
const doorScene = document.querySelector(".door-scene");
if (doorScene) {
    const doorAnim = doorScene.querySelector(".door-anim");
    const DOOR_FRAMES = 25; // 總共 25 格畫面
    const DOOR_COLS = 5;    // 大圖上一排 5 格
    const DOOR_ROWS = 5;    // 總共 5 排
    let currentFrame = -1;  // 目前顯示的是第幾格，一樣的話就不用重設

    function updateDoor() {
        const rect = doorScene.getBoundingClientRect();
        const center = rect.top + rect.height / 2; // 場景中心點離螢幕上緣多遠

        // 場景中心在螢幕 80% 高度時開始開門，捲到 40% 高度時完全打開
        const startLine = window.innerHeight * 0.8;
        const endLine = window.innerHeight * 0.4;

        // 換算成 0（關著）到 1（全開）之間的進度，超出範圍就固定在 0 或 1
        let progress = (startLine - center) / (startLine - endLine);
        progress = Math.min(1, Math.max(0, progress));

        const frame = Math.round(progress * (DOOR_FRAMES - 1));
        if (frame === currentFrame) return;
        currentFrame = frame;

        // 把「第幾格」換算成它在 5 × 5 大圖上的位置
        const x = (frame % DOOR_COLS) / (DOOR_COLS - 1) * 100;
        const y = Math.floor(frame / DOOR_COLS) / (DOOR_ROWS - 1) * 100;
        doorAnim.style.backgroundPosition = `${x}% ${y}%`;
    }

    window.addEventListener("scroll", updateDoor, { passive: true }); // 每次捲動都更新
    window.addEventListener("resize", updateDoor);                    // 視窗大小改變時也更新
    updateDoor();                                                     // 頁面載入時先算一次
}

// 展覽回顧：右邊捲到哪個互動，左邊平面圖就亮起那間房間和那個圓點（跟著捲動同步，不自動輪播）
const recapShowcase = document.querySelector(".recap-showcase");
if (recapShowcase) {
    const mapInner = recapShowcase.querySelector(".recap-map-inner");
    const items = [...recapShowcase.querySelectorAll(".recap-item")];
    const dots = [...mapInner.querySelectorAll(".recap-dot")];
    const header = document.querySelector("header");

    // 捲到第 index 個互動：讓它的上緣停在導覽列下方
    function scrollToRecap(index) {
        const target = items[index];
        const y = window.scrollY + target.getBoundingClientRect().top - header.offsetHeight - 24;
        window.scrollTo({ top: y, behavior: "smooth" });
    }

    // 手機版用：把大平面圖複製一份，放到每間房間的標題下面，只亮那一間
    // （這樣平面圖只要在 HTML 裡維護一份，換圖、調圓點位置都只要改一個地方）
    recapShowcase.querySelectorAll(".recap-group").forEach((group) => {
        const room = group.dataset.room;
        const wrapper = document.createElement("div");
        wrapper.className = "recap-group-map";
        wrapper.dataset.room = room;
        const copy = mapInner.cloneNode(true);
        copy.dataset.activeRoom = room;                       // 固定亮這一間
        copy.querySelectorAll(".recap-dot").forEach((dot) => {
            dot.addEventListener("click", () => scrollToRecap(Number(dot.dataset.index)));
        });
        wrapper.appendChild(copy);
        group.querySelector(".recap-group-title").after(wrapper);   // 放在房間標題正下方
    });

    // 自我空間的 L 形虛線框：依照實際大小（像素）重畫，讓轉角跟其他房間一樣是 10px 圓角
    // （SVG 會被拉寬拉高，直接在 0~100 的座標畫圓角會變成橢圓，所以改用真實尺寸畫）
    const SELF_RADIUS = 10;     // 圓角半徑，跟 .recap-room-box 的 border-radius 一樣
    function drawSelfOutline(svg) {
        const w = svg.clientWidth;
        const h = svg.clientHeight;
        if (!w || !h) return;                       // 隱藏中（例如手機版的大平面圖）就先不畫
        const inset = 0.5;                          // 線往內縮半像素，跟其他房間的 1px 邊框對齊
        const ax = w * 0.512;                       // L 形缺角的 x 位置（跟原本的 51.2% 一樣）
        const ay = h * 0.556;                       // L 形缺角的 y 位置（跟原本的 55.6% 一樣）
        // L 形的六個轉角，順時針排列
        const pts = [
            [inset, inset], [w - inset, inset], [w - inset, h - inset],
            [ax, h - inset], [ax, ay], [inset, ay],
        ];
        let d = "";
        pts.forEach((p, i) => {
            const prev = pts[(i + pts.length - 1) % pts.length];
            const next = pts[(i + 1) % pts.length];
            // 從轉角往前、往後各退 r 的距離，當作圓弧的起點和終點
            const len1 = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
            const len2 = Math.hypot(next[0] - p[0], next[1] - p[1]);
            const r = Math.min(SELF_RADIUS, len1 / 2, len2 / 2);
            const start = [p[0] + (prev[0] - p[0]) / len1 * r, p[1] + (prev[1] - p[1]) / len1 * r];
            const end = [p[0] + (next[0] - p[0]) / len2 * r, p[1] + (next[1] - p[1]) / len2 * r];
            // 往右轉是外凸的角、往左轉是內凹的角（缺角那個），圓弧方向要相反
            const cross = (p[0] - prev[0]) * (next[1] - p[1]) - (p[1] - prev[1]) * (next[0] - p[0]);
            const sweep = cross > 0 ? 1 : 0;
            d += (i === 0 ? "M" : "L") + start.join(",") + " A" + r + "," + r + " 0 0 " + sweep + " " + end.join(",") + " ";
        });
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
        svg.querySelector("path").setAttribute("d", d + "Z");
    }
    // 大平面圖和每間房間的小平面圖都要畫；尺寸改變（縮放視窗、從隱藏變顯示）時自動重畫
    const selfObserver = new ResizeObserver((entries) => {
        entries.forEach((entry) => drawSelfOutline(entry.target));
    });
    recapShowcase.querySelectorAll(".recap-area-self svg").forEach((svg) => selfObserver.observe(svg));

    // 亮起第 index 個互動：對應的圓點、房間、右邊那一段都變成 active（電腦版）
    function setActiveRecap(index) {
        mapInner.dataset.activeRoom = items[index].dataset.room;   // CSS 會依這個值，讓那間房間亮起、其他變暗
        items.forEach((el, i) => el.classList.toggle("active", i === index));
        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
            dot.setAttribute("aria-pressed", i === index);
        });
    }

    // 左側房間選單：目前所在的房間亮起
    // （看「房間標題」捲到哪，不看互動，因為手機版標題和第一個互動中間還隔著一張平面圖）
    function updateRailActive(line) {
        let room = groups[0].dataset.room;
        groups.forEach((g) => {
            if (g.getBoundingClientRect().top <= line) room = g.dataset.room;
        });
        railItems.forEach((btn) => {
            const isActive = btn.dataset.room === room;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-current", isActive ? "true" : "false");
        });
    }

    // ----- 左側房間選單（手機和平板）-----
    const rail = document.querySelector(".recap-rail");
    const railItems = rail ? [...rail.querySelectorAll(".recap-rail-item")] : [];
    const recapList = recapShowcase.querySelector(".recap-list");
    const groups = [...recapShowcase.querySelectorAll(".recap-group")];

    // 捲到某個房間：讓房間標題停在導覽列下方
    function scrollToRoom(room) {
        const group = recapShowcase.querySelector(`.recap-group[data-room="${room}"]`);
        const y = window.scrollY + group.getBoundingClientRect().top - header.offsetHeight - 16;
        window.scrollTo({ top: y, behavior: "smooth" });
    }

    if (rail) {
        railItems.forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (!rail.classList.contains("open")) {
                    // 收起來的時候：第一下先展開，讓人看得到房間名稱
                    rail.classList.add("open");
                    return;
                }
                // 已經展開：跳到那個房間，然後收起來
                scrollToRoom(btn.dataset.room);
                rail.classList.remove("open");
            });
        });
        // 點選單以外的地方：收起來
        document.addEventListener("click", (e) => {
            if (!rail.contains(e.target)) rail.classList.remove("open");
        });
    }

    // 選單只在畫面中間落在展覽回顧的互動清單範圍內時出現
    function updateRail() {
        if (!rail) return;
        const r = recapList.getBoundingClientRect();
        const mid = window.innerHeight / 2;
        const inside = r.top < mid && r.bottom > mid;
        rail.classList.toggle("show", inside);
        if (!inside) rail.classList.remove("open");
    }

    // 每次捲動時，找出上緣已經過了畫面 45% 高度的最後一個互動，就是目前在看的
    function updateRecap() {
        updateRail();
        const line = window.innerHeight * 0.45;
        let current = 0;
        items.forEach((el, i) => {
            if (el.getBoundingClientRect().top <= line) current = i;
        });
        setActiveRecap(current);
        updateRailActive(line);
    }

    // 點大平面圖上的圓點：右邊捲到那個互動
    dots.forEach((dot) => {
        dot.addEventListener("click", () => scrollToRecap(Number(dot.dataset.index)));
    });

    window.addEventListener("scroll", updateRecap, { passive: true });
    window.addEventListener("resize", updateRecap);
    updateRecap();
}

// 展覽回顧的照片輪播：左右箭頭、下方小圓點、手指左右滑，三種方式都能切換照片
// （不會自動播放，讓參與者自己決定要看哪張）
document.querySelectorAll(".recap-carousel").forEach((carousel) => {
    const track = carousel.querySelector(".recap-carousel-track");
    const slides = [...track.querySelectorAll("img")];
    const prevBtn = carousel.querySelector(".recap-carousel-btn.prev");
    const nextBtn = carousel.querySelector(".recap-carousel-btn.next");
    const dotsBox = carousel.querySelector(".recap-carousel-dots");

    // 有幾張照片就產生幾個小圓點
    const dots = slides.map((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "recap-carousel-dot";
        dot.setAttribute("aria-label", `第 ${i + 1} 張照片`);
        dot.addEventListener("click", () => goTo(i));
        dotsBox.appendChild(dot);
        return dot;
    });

    // 目前停在第幾張：用捲動距離除以一張照片的寬度
    function currentIndex() {
        return Math.round(track.scrollLeft / track.clientWidth);
    }

    // 捲到第 i 張
    function goTo(i) {
        const target = Math.max(0, Math.min(slides.length - 1, i));
        track.scrollTo({ left: target * track.clientWidth, behavior: "smooth" });
    }

    // 更新小圓點和箭頭的狀態（第一張時左箭頭不能按、最後一張時右箭頭不能按）
    function update() {
        const index = currentIndex();
        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
            dot.setAttribute("aria-current", i === index ? "true" : "false");
        });
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === slides.length - 1;
    }

    prevBtn.addEventListener("click", () => goTo(currentIndex() - 1));
    nextBtn.addEventListener("click", () => goTo(currentIndex() + 1));
    track.addEventListener("scroll", update, { passive: true });   // 手指滑動時也會更新
    update();
});

// 首頁導覽列：捲到哪個段落，對應的按鈕就變色
const aboutLostSection = document.getElementById("about-lost");
const reservationSection = document.getElementById("reservation-section");

// 只有首頁有這兩個段落，其他頁面會直接跳過這整段
if (aboutLostSection && reservationSection) {
    const homeBtn = document.querySelector(".nav-button.home");
    const aboutLostBtn = document.querySelector(".nav-button.about-lost");
    const reservationBtn = document.querySelector(".nav-button.reservation");

    function updateActiveNav() {
        // 判斷線：螢幕由上往下 40% 的位置，段落的頂端超過這條線就算「進入」
        const line = window.innerHeight * 0.4;

        // 預設在首頁；越後面的段落越晚判斷，所以會蓋掉前面的結果
        let current = homeBtn;
        if (aboutLostSection.getBoundingClientRect().top <= line) current = aboutLostBtn;
        if (reservationSection.getBoundingClientRect().top <= line) current = reservationBtn;

        // 只有目前所在段落的按鈕加上 active，其他都拿掉
        [homeBtn, aboutLostBtn, reservationBtn].forEach((btn) => {
            btn.classList.toggle("active", btn === current);
        });
    }

    window.addEventListener("scroll", updateActiveNav, { passive: true }); // 每次捲動都檢查一次
    updateActiveNav(); // 頁面剛載入時先檢查一次（例如從別頁點「入住資訊」直接跳過來）
    window.addEventListener("load", updateActiveNav);       // 圖片都載入完、位置確定後再檢查一次
    window.addEventListener("hashchange", updateActiveNav); // 網址後面的 #段落 改變時也檢查一次
}

// 預約入住表單
// 入住資訊表單：可預約時段的多選下拉（按鈕打開／關閉面板，勾選後更新按鈕文字）
document.querySelectorAll(".multi-select").forEach((wrapper) => {
    const toggle = wrapper.querySelector(".multi-select-toggle");
    const panel = wrapper.querySelector(".multi-select-panel");
    const checkboxes = wrapper.querySelectorAll('input[type="checkbox"]');

    function updateToggleText() {
        const checkedCount = wrapper.querySelectorAll('input[type="checkbox"]:checked').length;
        toggle.textContent = checkedCount === 0 ? "請選擇時段" : `已選 ${checkedCount} 個時段`;
    }

    toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = !panel.hidden;

        // 先把「其他天」的選單全部收起來，確保一次只會開一個
        document.querySelectorAll(".multi-select").forEach((other) => {
            if (other !== wrapper) {
                other.querySelector(".multi-select-panel").hidden = true;
                other.querySelector(".multi-select-toggle").setAttribute("aria-expanded", "false");
            }
        });

        // 再切換自己的開關
        panel.hidden = isOpen;
        toggle.setAttribute("aria-expanded", !isOpen);
    });

        // 勾選或取消時段時，更新按鈕上的文字
        checkboxes.forEach((checkbox) => {
            checkbox.addEventListener("change", updateToggleText);
        });
});

document.addEventListener("click", (e) => {
    document.querySelectorAll(".multi-select-panel").forEach((panel) => {
        if (!panel.hidden && !panel.closest(".multi-select").contains(e.target)) {
            panel.hidden = true;
            panel.closest(".multi-select").querySelector(".multi-select-toggle").setAttribute("aria-expanded", "false");
        }
    });
});

  // 租客資訊（手機版）：點姓名分頁籤切換要顯示的那張卡片
  const renterTabs = document.querySelectorAll(".renter-tab");
  if (renterTabs.length) {
      const renterCards = document.querySelectorAll(".renter-card");
      renterTabs.forEach((tab) => {
          tab.addEventListener("click", () => {
              renterTabs.forEach((t) => t.classList.remove("active"));
              renterCards.forEach((c) => c.classList.remove("active"));
              tab.classList.add("active");
              document.querySelector(".renter-card." + tab.dataset.target).classList.add("active");
          });
      });
   }

// 入住資訊表單：預約人數選「2位」才顯示同行者欄位；是否為贊助者選「是」才顯示贊助編號欄位
const reservationForm = document.getElementById("reservation-form");
if (reservationForm) {
    const guestRadios = reservationForm.querySelectorAll('input[name="guest-count"]');
    const companionFields = reservationForm.querySelectorAll(".companion-field");

    guestRadios.forEach((radio) => {
        radio.addEventListener("change", () => {
            const isTwoGuests = reservationForm.querySelector('input[name="guest-count"]:checked').value === "2";
            companionFields.forEach((field) => {
                field.hidden = !isTwoGuests;
            });
        });
    });

    const sponsorRadios = reservationForm.querySelectorAll('input[name="is-sponsor"]');
    const sponsorField = reservationForm.querySelector(".sponsor-field");
    const donateHint = reservationForm.querySelector(".donate-hint"); // 「，我要募資」整段提示

    sponsorRadios.forEach((radio) => {
        radio.addEventListener("change", () => {
            const isSponsor = reservationForm.querySelector('input[name="is-sponsor"]:checked').value === "yes";
            sponsorField.hidden = !isSponsor;
            donateHint.hidden = isSponsor; // 選「否」才顯示募資提示
        });
    });

    reservationForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const formData = new FormData(reservationForm);

        const templateParams = {
            name: formData.get("name"),
            email: formData.get("email"),
            guest_count: formData.get("guest-count"),
            companion_name: formData.get("companion-name") || "無",
            companion_email: formData.get("companion-email") || "無",
            is_sponsor: formData.get("is-sponsor") === "yes" ? "是" : "否",
            sponsor_id: formData.get("sponsor-id") || "無",
            time_1114: formData.getAll("time-1114").join("、") || "未選擇",
            time_1115: formData.getAll("time-1115").join("、") || "未選擇",
            note: formData.get("note") || "無",
        };

        try {
            await emailjs.send("service_5mhhtag", "template_xhj851j", templateParams);

            reservationForm.hidden = true;
            document.querySelector(".form-success").hidden = false;
        } catch (err) {
            console.error(err);
            alert("送出失敗，請稍後再試一次。");
        }
    });

    reservationForm.addEventListener("reset", () => {
        setTimeout(() => {
            document.querySelectorAll(".multi-select-toggle").forEach((toggle) => {
                toggle.textContent = "請選擇時段";
            });
            sponsorField.hidden = true; // 清除時把贊助編號欄位收起來
            donateHint.hidden = true;   // 清除時把募資提示收起來
        }, 0);
    });
}

// FAQ
// 常見問題手風琴：同時只能開一題，用 JS 量出實際高度給 max-height
const faqItems = document.querySelectorAll(".faq-item");

faqItems.forEach((item) => {
  const btn = item.querySelector(".faq-question");
  const answer = item.querySelector(".faq-answer");

  btn.addEventListener("click", () => {
    const isOpen = item.classList.contains("open");

    faqItems.forEach((other) => {
      other.classList.remove("open");
      other.querySelector(".faq-question").setAttribute("aria-expanded", "false");
      other.querySelector(".faq-answer").style.maxHeight = null;
    });

    if (!isOpen) {
      item.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
      answer.style.maxHeight = answer.scrollHeight + "px";
    }
  });
});

// 聯絡我們表單
const contactForm = document.getElementById("contact-form");
if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const formData = new FormData(contactForm);
        const templateParams = {
            name: formData.get("name"),
            phone: formData.get("phone"),
            email: formData.get("email"),
            message: formData.get("message"),
        };

        try {
            await emailjs.send("service_5mhhtag", "template_922yhka", templateParams);

            contactForm.hidden = true;
            document.querySelector(".form-success").hidden = false;
        } catch (err) {
            alert("送出失敗，請稍後再試一次。");
        }
    });
}