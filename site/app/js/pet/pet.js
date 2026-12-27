// @tugas: Maskot pet robotik berbulu, mesin emosi berprioritas, gerak mikro, dan pembangkit SVG
/* Pet Robotik Berbulu: Maskot chibi, mesin emosi berprioritas, gerak mikro, & 2 varian warna.
   Seluruh warna dikontrol melalui CSS Custom Properties pada .pet-sprite[data-variant="light|dark"]. */
   const Pet = (() => {
    const PROUD_MS = 5 * 60 * 1000, POKE_MS = 1800, IDLE_MS = 3 * 60 * 1000;
    const O = {
      rig: [120, 200],
      tail: [56, 152],
      body: [120, 182],
      earL: [76, 66],
      earR: [164, 66],
      ribbon: [120, 156],
      visor: [120, 116],
      eyes: [120, 118],
      legL: [91, 178],
      legR: [149, 178]
    };
  
    const POSE = {
      calm:  {expr:'idle',  bodyRot:0,    bodyX:0, bodyY:0,    visorRot:0,    visorY:0,    earL:0,   earR:0,   tailRot:0,   tailX:0,  tailY:0,   breath:.016, breathMs:4200, tailWag:7.5,  tailMs:2800},
      proud: {expr:'proud', bodyRot:-1.8, bodyX:0, bodyY:-1.8, visorRot:-2.2, visorY:-2.2, earL:7,   earR:-7,  tailRot:14,  tailX:0,  tailY:-1,  breath:.020, breathMs:2800, tailWag:18,   tailMs:620},
      focus: {expr:'focus', bodyRot:1.5,  bodyX:0, bodyY:1.0,  visorRot:2.0,  visorY:1.2,  earL:9,   earR:-9,  tailRot:3,   tailX:0,  tailY:0,   breath:.018, breathMs:3000, tailWag:2.5,  tailMs:2200},
      care:  {expr:'care',  bodyRot:0.6,  bodyX:0, bodyY:1.8,  visorRot:1.0,  visorY:1.0,  earL:-8,  earR:8,   tailRot:-3,  tailX:-1, tailY:0.5, breath:.016, breathMs:3200, tailWag:4.0,  tailMs:3200},
      sleep: {expr:'sleep', bodyRot:0.8,  bodyX:0, bodyY:4.0,  visorRot:3.5,  visorY:3.2,  earL:-13, earR:13,  tailRot:-6,  tailX:-2, tailY:2.0, breath:.013, breathMs:5600, tailWag:1.2,  tailMs:4600},
      pet:   {expr:'pet',   bodyRot:-2.0, bodyX:0, bodyY:-2.0, visorRot:-2.5, visorY:-2.4, earL:-10, earR:10,  tailRot:14,  tailX:0,  tailY:-1,  breath:.018, breathMs:2200, tailWag:0,    tailMs:1800}
    };
  
    const EASE = [
      'bodyRot', 'bodyX', 'bodyY', 'visorRot', 'visorY',
      'earL', 'earR', 'tailRot', 'tailX', 'tailY'
    ];
  
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pokeStart = 0, lastInput = Date.now(), gtx = 0, gty = 0, gx = 0, gy = 0;
    let blink = null, nextBlink = 0, twitch = null, nextTwitch = 0;
    let walk = null, nextWalk = 0, walkX = 0, facing = 1;
    let raf = 0, staticTimer = 0, running = false, cur = null, svgEl = null, part = {}, down = null;
  
    const rand = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  
    const BELT_LIST = ['default', 'cream', 'dark', 'pink', 'blue', 'green', 'gold', 'purple'];
    function normVariant(v){
      return (v === 'dark' || v === 'pink') ? v : 'light';
    }
    function normBelt(v){
      return BELT_LIST.includes(v) ? v : 'default';
    }
  
    function rawMode(){
      return (typeof S !== 'undefined' && S.prefs && S.prefs.petMode) || 'full';
    }
  
    function mode(){
      const m = rawMode();
      if (m === 'off') return 'off';
      if (mq.matches) return 'static';
      return m === 'micro' || m === 'static' ? m : 'full';
    }
  
    function dailyPending(){
      if (typeof S === 'undefined' || !Array.isArray(S.quests)) return false;
      return S.quests.some(q => q.type === 'daily' && Array.isArray(q.items) && q.items.some(i => !i.done));
    }
  
    function focusOverlayOpen(){
      const overlay = document.getElementById('pomo-ov');
      return !!overlay && !overlay.hidden;
    }

    // Menentukan mood aktif pet berdasarkan prioritas interaksi, pencapaian, waktu malam, atau diam
    function mood(now){
      if (pokeStart && now < pokeStart + POKE_MS) return 'pet';
      if (focusOverlayOpen()) return 'focus';
      const st = (typeof S !== 'undefined' && S.pet) || {};
      if (st.proudUntil > now) return 'proud';
      const h = new Date(now).getHours();
      if (h >= 21 && h <= 23 && dailyPending()) return 'care';
      if (h >= 22 || h < 5 || now - lastInput > IDLE_MS) return 'sleep';
      return 'calm';
    }
  
    function stamp(key, ms){
      if (typeof S === 'undefined') return;
      if (!S.pet || typeof S.pet !== 'object') S.pet = {proudUntil:0, focusUntil:0};
      S.pet[key] = Date.now() + ms;
      if (typeof save === 'function') save();
      if (running) {
        const now = Date.now();
        draw(now);
        if (mode() === 'static') scheduleStaticRefresh(now);
      }
    }
  
    function setVariant(variant){
      const next = normVariant(variant);
      document.querySelectorAll('#pet, .pet-sprite').forEach(el => {
        el.setAttribute('data-variant', next);
      });
      if (svgEl) svgEl.setAttribute('data-variant', next);
      return next;
    }

    function setBelt(belt){
      const next = normBelt(belt);
      document.querySelectorAll('#pet, .pet-sprite').forEach(el => {
        el.setAttribute('data-belt', next);
      });
      if (svgEl) svgEl.setAttribute('data-belt', next);
      return next;
    }
  
    function markup(opts){
      if (!opts?.staticAvatar && rawMode() === 'off') return '';
      const variant = normVariant(typeof S !== 'undefined' && S.prefs && S.prefs.petVariant);
      const belt = normBelt(typeof S !== 'undefined' && S.prefs && S.prefs.petBelt);

      // Definisi path siluet dasar untuk lapisan sticker outline & pengisian bentuk
      const dTail = 'M58 158 C34 166, 12 156, 13 134 C14 116, 26 108, 23 94 C21.5 87, 15 84, 5 81 C16 72, 37 74, 49 88 C56 96, 59 112, 59 134 Z';
      const dEarL = 'M54 78 C53 55, 56 34, 61.5 18 C62.3 16.5, 64.2 16.5, 65.2 18 C76 30, 87 40, 97 50 Z';
      const dEarR = 'M186 78 C187 55, 184 34, 178.5 18 C177.7 16.5, 175.8 16.5, 174.8 18 C164 30, 153 40, 143 50 Z';
      const dTuft = 'M105 48 C104 41, 105.5 35, 109 32 C110.5 35, 111.5 37.5, 113 39 C114.5 33, 117 28, 120 26 C121.8 30, 122.5 34, 123 37 C126.5 34, 130.5 32, 134 32 C133 37, 131.5 42, 130 48 Z';
      const dBody = 'M120 46 C138 46, 156 52, 171 63 L185 74 L195 78 L189 84 L198 89 L191 95 C194 101, 195 108, 194 114 L202 121 L195 125 L200 132 L193 136 C190 154, 179 170, 162 177 C148 182, 134 182, 120 181 C106 182, 92 182, 78 177 C61 170, 50 154, 47 136 L40 132 L45 125 L38 121 L46 114 C45 108, 46 101, 49 95 L42 89 L51 84 L45 78 L55 74 L69 63 C84 52, 102 46, 120 46 Z';
      const dLegL = 'M76 174 C74 185, 75 196, 84 198 C92 200, 102 198, 105 191 C107 185, 106 178, 104 174 Z';
      const dLegR = 'M164 174 C166 185, 165 196, 156 198 C148 200, 138 198, 135 191 C133 185, 134 178, 136 174 Z';
      const dVisor = 'M120 67 C146 67, 169 83, 172 112 C175 142, 153 163, 120 163 C87 163, 65 142, 68 112 C71 83, 94 67, 120 67 Z';

      // === [BLOK 1: OUTLINE & SILUET DASAR + EKOR] ===
      const blok1OutlineBaseTail = `
        <!-- Lapisan Sticker Outline Luar (membungkus seluruh siluet termasuk telinga, jambul & bulu pipi) -->
        <g id="pet-sticker-outline" filter="url(#pet-sticker-halo)" stroke="var(--pet-sticker-outline)" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" fill="var(--pet-sticker-outline)">
          <path id="pet-out-tail" d="${dTail}"/>
          <g id="pet-out-ears">
            <path id="pet-out-ear-l" d="${dEarL}"/>
            <path id="pet-out-ear-r" d="${dEarR}"/>
            <path id="pet-out-tuft" d="${dTuft}"/>
          </g>
          <path id="pet-out-leg-l" d="${dLegL}"/>
          <path id="pet-out-leg-r" d="${dLegR}"/>
          <path id="pet-out-body" d="${dBody}"/>
          <path id="pet-out-ribbon" d="M46.5 137 C82 157, 158 157, 193.5 137 C195.5 142, 193.5 148, 189.5 152.5 C155 172, 85 172, 50.5 152.5 C46.5 148, 44.5 142, 46.5 137 Z M96 162 C92.5 171.5, 89.5 180.5, 93.5 191.5 C97.5 193.5, 102 192.5, 105.5 189 C104.5 180, 103.5 171, 103.5 162 Z M103 162 C104 170, 105.5 178, 108 185.5 C111 186.5, 114.5 185.5, 116.5 182.5 C114 175.5, 111 168.5, 108.5 162 Z"/>
        </g>

        <!-- 1. #pet-tail: Ekor melengkung huruf S gemuk di sisi kiri + ujung runcing berkait & aksen gerigi -->
        <g id="pet-tail">
          <g clip-path="url(#pet-tail-clip)">
            <path d="${dTail}" fill="var(--pet-fur-main, #34373D)"/>
            <path
              d="M12 134 C15 156, 36 165, 59 160 L59 143 C40 150, 22 147, 12 134 Z"
              fill="var(--pet-fur-shade, #292C31)"
            />
            <!-- Aksen warna ujung ekor bergerigi 3 lekukan -->
            <path
              d="M0 68 L54 68 L54 108 Q47 101, 43 111 Q38 100, 33 112 Q28 101, 22 109 Q17 100, 10 104 Z"
              fill="var(--pet-ear-inner, #525761)"
            />
          </g>
          <path
            d="${dTail}"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.8"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </g>

        <!-- 2. #pet-legs: Dua kaki depan gemuk simetris + 2 garis jari kecil di bagian bawah -->
        <g id="pet-legs">
          <g id="pet-leg-l">
            <path
              d="${dLegL}"
              fill="var(--pet-fur-main, #34373D)"
              stroke="var(--pet-fur-outline, #6E7684)"
              stroke-width="2.8"
              stroke-linejoin="round"
            />
            <path
              d="M85 191 L85 197 M94 191 L94 197"
              fill="none"
              stroke="var(--pet-fur-outline, #6E7684)"
              stroke-width="2.3"
              stroke-linecap="round"
            />
          </g>

          <g id="pet-leg-r">
            <path
              d="${dLegR}"
              fill="var(--pet-fur-main, #34373D)"
              stroke="var(--pet-fur-outline, #6E7684)"
              stroke-width="2.8"
              stroke-linejoin="round"
            />
            <path
              d="M155 191 L155 197 M146 191 L146 197"
              fill="none"
              stroke="var(--pet-fur-outline, #6E7684)"
              stroke-width="2.3"
              stroke-linecap="round"
            />
          </g>
        </g>

        <g id="pet-aura" data-slot="aura"></g>
        <!-- 3. #pet-body: Siluet tubuh chibi bulat simetris menghadap depan -->
        <g id="pet-body">
          <path
            d="${dBody}"
            fill="var(--pet-fur-main, #34373D)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="3"
            stroke-linejoin="round"
          />
          <path
            d="M52 146 C64 170, 90 180, 120 180 C150 180, 176 170, 188 146 C174 163, 149 172, 120 172 C91 172, 66 163, 52 146 Z"
            fill="var(--pet-fur-shade, #292C31)"
          />
        </g>
      `;

      // === [BLOK 2: TELINGA, JAMBUL & BULU TUDUNG] ===
      const blok2EarsHood = `
      <!-- 4. #pet-ears: Telinga simetris + segitiga dalam bergerigi, 3 helai jambul puncak & aksen bulu tudung -->
      <g id="pet-ears">
        <!-- Telinga Kiri -->
        <g id="pet-ear-l">
          <path
            d="${dEarL}"
            fill="var(--pet-fur-main, #34373D)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.8"
            stroke-linejoin="round"
          />
          <!-- Bidang segitiga dalam gelap dengan 3 lekukan gerigi bulu di pangkal bawah -->
          <path
            d="M63.5 27 C61 42, 59.5 57, 60 71 L65.5 63 L69.5 68 L74.5 58 L79 63 L83.5 53 L89.5 51 C81 42, 72 34, 63.5 27 Z"
            fill="var(--pet-ear-inner, #525761)"
          />
          <path
            d="M60 71 L65.5 63 L69.5 68 L74.5 58 L79 63 L83.5 53 L89.5 51"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </g>

        <!-- Telinga Kanan -->
        <g id="pet-ear-r">
          <path
            d="${dEarR}"
            fill="var(--pet-fur-main, #34373D)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.8"
            stroke-linejoin="round"
          />
          <!-- Bidang segitiga dalam gelap dengan 3 lekukan gerigi bulu di pangkal bawah -->
          <path
            d="M176.5 27 C179 42, 180.5 57, 180 71 L174.5 63 L170.5 68 L165.5 58 L161 63 L156.5 53 L150.5 51 C159 42, 168 34, 176.5 27 Z"
            fill="var(--pet-ear-inner, #525761)"
          />
          <path
            d="M180 71 L174.5 63 L170.5 68 L165.5 58 L161 63 L156.5 53 L150.5 51"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </g>

        <!-- Jambul Puncak Kepala (3 helai bulu mencuat di tengah atas) -->
        <g id="pet-tuft">
          <path d="${dTuft}" fill="var(--pet-fur-main, #34373D)"/>
          <path
            d="M105 48 C104 41, 105.5 35, 109 32 C110.5 35, 111.5 37.5, 113 39 C114.5 33, 117 28, 120 26 C121.8 30, 122.5 34, 123 37 C126.5 34, 130.5 32, 134 32 C133 37, 131.5 42, 130 48"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </g>

        <!-- Detail Zigzag Bagian Dalam Kain Tudung ("W" dahi atas + "Z" pipi kiri & kanan) -->
        <g id="pet-hood-fur" fill="none" stroke="var(--pet-fur-outline, #6E7684)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <!-- Aksen "W" di dahi atas lingkaran wajah -->
          <path d="M111 58 L115.5 65.5 L120 59.5 L124.5 65.5 L129 58"/>
          <!-- Aksen "Z" / zigzag kecil di pipi tudung kiri & kanan -->
          <path d="M57 98 L65 100.5 L58 105.5 L66 109"/>
          <path d="M183 98 L175 100.5 L182 105.5 L174 109"/>
        </g>
      </g>
    `;

      // === [BLOK 3: WAJAH & EKSPRESI] ===
      const blok3FaceExpr = `
        <!-- 5. #pet-visor: Lingkaran wajah hitam pekat simetris + kilau kaca lengkung kanan atas -->
        <g id="pet-visor">
          <path
            d="${dVisor}"
            fill="var(--pet-visor-bg, #0B0D10)"
            stroke="var(--pet-visor-bg, #0B0D10)"
            stroke-width="3"
          />
        </g>

        <!-- 6. #pet-face: Pipi merona redup, titik hidung tengah & seluruh ekspresi simetris -->
        <g id="pet-face" clip-path="url(#pet-visor-clip)">
          <defs>
            <filter id="pet-led-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.4" flood-color="var(--pet-face-glow, #FFFFFF)" flood-opacity="0.55"/>
            </filter>
          </defs>

          <g id="pet-face-gaze">
            <!-- Dua lingkaran pipi merona (blush) redup di kiri dan kanan bawah -->
            <g id="pet-cheeks" opacity="0.72">
              <ellipse cx="86" cy="131" rx="10.5" ry="5.5" fill="var(--pet-cheek, #484352)"/>
              <ellipse cx="154" cy="131" rx="10.5" ry="5.5" fill="var(--pet-cheek, #484352)"/>
            </g>

            <!-- Pembungkus mata untuk animasi kedipan vertikal (scaleY) -->
            <g id="pet-eyes-wrap" filter="url(#pet-led-glow)">
              <!-- EKSPRESI 1 (DEFAULT): IDLE — Mata terpejam melengkung ke bawah (U lembut) + titik hidung putih -->
              <g class="expr-group expr-idle">
                <path
                  d="M84 116 C87 125.5, 103 125.5, 106 116"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.2"
                  stroke-linecap="round"
                />
                <path
                  d="M134 116 C137 125.5, 153 125.5, 156 116"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.2"
                  stroke-linecap="round"
                />
                <ellipse cx="120" cy="128" rx="4.4" ry="3.1" fill="var(--pet-face-glow, #FFFFFF)"/>
              </g>

              <!-- EKSPRESI 2: FOCUS (Pet.markFocus) — Mata bulat berbinar simetris + titik hidung -->
              <g class="expr-group expr-focus">
                <path d="M83 102 L104 107.5 C106 116, 103.5 126.5, 94.5 126.5 C85 126.5, 81.5 116, 83 102 Z" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path d="M157 102 L136 107.5 C134 116, 136.5 126.5, 145.5 126.5 C155 126.5, 158.5 116, 157 102 Z" fill="var(--pet-face-glow, #FFFFFF)"/>
                <ellipse cx="120" cy="129.5" rx="4.2" ry="2.8" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path
                  d="M113 136 Q120 141.5 127 136"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="3.5"
                  stroke-linecap="round"
                />
              </g>

              <!-- EKSPRESI 3: PROUD (Pet.markProud) — Mata bersemangat (> <) simetris + senyum ceria -->
              <g class="expr-group expr-proud">
                <path
                  d="M85 109 L104 116 L85 123"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M155 109 L136 116 L155 123"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <ellipse cx="120" cy="126.5" rx="3.8" ry="2.5" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path
                  d="M111 132 Q120 143 129 132 Z"
                  fill="var(--pet-face-glow, #FFFFFF)"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="2.2"
                  stroke-linejoin="round"
                />
              </g>

              <!-- EKSPRESI 4: PET (Disentuh / Poke) — Mata lengkung bahagia (^ ^) + senyum terbuka -->
              <g class="expr-group expr-pet">
                <path
                  d="M84 120 C87 108, 103 108, 106 120"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.6"
                  stroke-linecap="round"
                />
                <path
                  d="M134 120 C137 108, 153 108, 156 120"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.6"
                  stroke-linecap="round"
                />
                <ellipse cx="120" cy="126.5" rx="3.8" ry="2.5" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path
                  d="M111 132 Q120 144 129 132 Z"
                  fill="var(--pet-face-glow, #FFFFFF)"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="2.2"
                  stroke-linejoin="round"
                />
              </g>

              <!-- EKSPRESI 5: CARE (Malam hari belum selesai daily) — Mata lembut peduli & senyum hangat -->
              <g class="expr-group expr-care">
                <path d="M104 101 C97 101, 88 104, 82 108 C81 113, 81 119, 82 124 Q94 121, 105 125 C106 119, 106 110, 104 101 Z" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path d="M105 101 Q93 102.5 80 108.5" fill="none" stroke="var(--pet-face-glow, #FFFFFF)" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M81 124.5 Q94 120.5 106 125" fill="none" stroke="var(--pet-face-glow, #FFFFFF)" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M136 101 C143 101, 152 104, 158 108 C159 113, 159 119, 158 124 Q146 121, 135 125 C134 119, 134 110, 136 101 Z" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path d="M135 101 Q147 102.5 160 108.5" fill="none" stroke="var(--pet-face-glow, #FFFFFF)" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M159 124.5 Q146 120.5 134 125" fill="none" stroke="var(--pet-face-glow, #FFFFFF)" stroke-width="3.2" stroke-linecap="round"/>
                <ellipse cx="120" cy="129.5" rx="4.2" ry="2.8" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path
                  d="M114 139 Q120 134 126 139"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="3.5"
                  stroke-linecap="round"
                />
              </g>

              <!-- EKSPRESI 6: SLEEP (Tidur malam / idle lama) — Mata U terpejam + titik hidung + ikon zZ -->
              <g class="expr-group expr-sleep">
                <path
                  d="M84 116 C87 125.5, 103 125.5, 106 116"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.2"
                  stroke-linecap="round"
                />
                <path
                  d="M134 116 C137 125.5, 153 125.5, 156 116"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="5.2"
                  stroke-linecap="round"
                />
                <ellipse cx="120" cy="128" rx="4.4" ry="3.1" fill="var(--pet-face-glow, #FFFFFF)"/>
                <path
                  d="M144 92 L152 91 L145 99 L153 98"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="2.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M154 82 L164 80 L155 90 L165 88"
                  fill="none"
                  stroke="var(--pet-face-glow, #FFFFFF)"
                  stroke-width="3.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </g>
            </g>
          </g>
        </g>
      `;

      // === [BLOK 4: SABUK & SIMPUL DEPAN] ===
      const blok4BeltKnot = `
        <!-- 7. #pet-ribbon: Sabuk lilit horizontal berlapis 3 lipatan, simpul depan & 2 ujung kain menjuntai -->
        <g id="pet-ribbon">
          <defs>
            <clipPath id="pet-belt-clip">
              <path d="M46.5 137 C82 157, 158 157, 193.5 137 C195.5 142, 193.5 148, 189.5 152.5 C155 172, 85 172, 50.5 152.5 C46.5 148, 44.5 142, 46.5 137 Z"/>
            </clipPath>
          </defs>

          <!-- Lilitan sabuk kain utama melingkar penuh dari sisi kiri ke kanan badan -->
          <g clip-path="url(#pet-belt-clip)">
            <path
              d="M46.5 137 C82 157, 158 157, 193.5 137 C195.5 142, 193.5 148, 189.5 152.5 C155 172, 85 172, 50.5 152.5 C46.5 148, 44.5 142, 46.5 137 Z"
              fill="var(--pet-ribbon-fill, #434750)"
            />
            <!-- Bayangan lembut tepi bawah sabuk -->
            <path
              d="M48 148 C84 167.5, 156 167.5, 192 148 L191 155 C155 174, 85 174, 49 155 Z"
              fill="var(--pet-ribbon-shade, #383C44)"
              opacity="0.7"
            />
            <!-- 3 garis lipatan kain tipis sejajar mengikuti lengkung perut -->
            <g fill="none" stroke="var(--pet-fur-outline, #6E7684)" stroke-width="1.5" stroke-linecap="round" opacity="0.8">
              <path d="M47.5 141 C83 161, 157 161, 192.5 141"/>
              <path d="M48.5 145 C84 165, 156 165, 191.5 145"/>
              <path d="M49.5 149 C84.5 168.8, 155.5 168.8, 190.5 149"/>
            </g>
          </g>
          <path
            d="M46.5 137 C82 157, 158 157, 193.5 137 C195.5 142, 193.5 148, 189.5 152.5 C155 172, 85 172, 50.5 152.5 C46.5 148, 44.5 142, 46.5 137 Z"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.6"
            stroke-linejoin="round"
          />

          <!-- Ujung kain kanan menjuntai lebih pendek di celah antara dua kaki -->
          <path
            d="M103 162 C104 170, 105.5 178, 108 185.5 C111 186.5, 114.5 185.5, 116.5 182.5 C114 175.5, 111 168.5, 108.5 162 Z"
            fill="var(--pet-ribbon-shade, #383C44)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.5"
            stroke-linejoin="round"
          />
          <path
            d="M108.5 164.5 C110 171, 111 177, 112 183"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="1.4"
            stroke-linecap="round"
            opacity="0.75"
          />

          <!-- Ujung kain kiri menjuntai lebih lebar mengarah ke bawah-kiri melewati garis perut -->
          <path
            d="M96 162 C92.5 171.5, 89.5 180.5, 93.5 191.5 C97.5 193.5, 102 192.5, 105.5 189 C104.5 180, 103.5 171, 103.5 162 Z"
            fill="var(--pet-ribbon-fill, #434750)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.6"
            stroke-linejoin="round"
          />
          <path
            d="M99.5 164.5 C97.5 173, 96.5 181, 98 189"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="1.5"
            stroke-linecap="round"
            opacity="0.75"
          />

          <!-- Simpul ikatan sabuk di depan perut (sejajar lurus di bawah mata kiri) -->
          <path
            d="M98.5 150.5 C101.5 149.8, 105 150, 107.2 152.2 C109 154.5, 109 159.5, 107.2 162.2 C105.2 164.5, 101 164.8, 98.2 163.5 C95.5 162, 94.8 158.5, 95.2 155 C95.6 152.2, 96.8 151, 98.5 150.5 Z"
            fill="var(--pet-ribbon-fill, #434750)"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2.6"
            stroke-linejoin="round"
          />
          <path
            d="M101.8 151.3 C100.3 155.2, 100.3 159.2, 101.8 163.1"
            fill="none"
            stroke="var(--pet-fur-outline, #6E7684)"
            stroke-width="2"
            stroke-linecap="round"
          />
        </g>
      `;

      return `<svg class="pet pet-sprite" id="pet" data-variant="${variant}" data-belt="${belt}" data-mood="calm" data-expression="idle" viewBox="-30 0 300 220" aria-hidden="true" focusable="false">
        <defs>
          <style>
            :where(.pet-sprite[data-variant="dark"]) {
              --pet-sticker-outline: #6E7684;
              --pet-sticker-glow: rgba(164, 178, 202, 0.28);
              --pet-shadow: rgba(10, 11, 14, 0.42);
            }
            :where(.pet-sprite[data-variant="light"]) {
              --pet-sticker-outline: #BFB6A6;
              --pet-sticker-glow: rgba(82, 74, 62, 0.16);
              --pet-shadow: rgba(24, 25, 28, 0.16);
            }
            :where(.pet-sprite[data-variant="pink"]) {
              --pet-sticker-outline: #B86B84;
              --pet-sticker-glow: rgba(160, 74, 108, 0.18);
              --pet-shadow: rgba(92, 42, 60, 0.16);
            }
          </style>
          <filter id="pet-sticker-halo" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" flood-color="var(--pet-sticker-glow)"/>
          </filter>
          <clipPath id="pet-visor-clip">
            <path d="${dVisor}"/>
          </clipPath>
          <clipPath id="pet-tail-clip">
            <path d="${dTail}"/>
          </clipPath>
        </defs>

        <!-- Bayangan elips gelap di bawah kedua kaki -->
        <ellipse id="pet-ground" cx="120" cy="201" rx="64" ry="8" fill="var(--pet-shadow)"/>

        <!-- Rig utama karakter front-facing -->
        <g id="pet-rig">
          ${blok1OutlineBaseTail}
          ${blok2EarsHood}
          ${blok3FaceExpr}
          ${blok4BeltKnot}
          <g id="pet-acc-neck" data-slot="neck"></g>
          <g id="pet-acc-hat" data-slot="hat"></g>
        </g>
      </svg>`;
    }
  
    // Merender snapshot statis maskot untuk avatar profil tanpa bentrok ID DOM.
    function avatarMarkup(){
      const raw = markup({staticAvatar:true});
      if (!raw) return '';
      return raw
        .replace(/(<svg\b[^>]*?)\s+id="pet"/, '$1')
        .replace(/\bis-walking\b\s*/g, '')
        .replace(/data-expression="[^"]*"/, 'data-expression="idle"')
        .replace(/id="pet-/g, 'id="pfa-pet-')
        .replace(/url\(#pet-/g, 'url(#pfa-pet-')
        .replace(/href="#pet-/g, 'href="#pfa-pet-');
    }

    function bind(){
      const svg = document.querySelector('#pomo-ov:not([hidden]) .pet-sprite')
        || document.querySelector('#pet');
      if (!svg){ svgEl = null; part = {}; return false; }
      if (svg === svgEl && part.body) return true;
      svgEl = svg;
      part = {
        ground: svg.querySelector('#pet-ground'),
        rig: svg.querySelector('#pet-rig'),
        outTail: svg.querySelector('#pet-out-tail'),
        outEars: svg.querySelector('#pet-out-ears'),
        outEarL: svg.querySelector('#pet-out-ear-l'),
        outEarR: svg.querySelector('#pet-out-ear-r'),
        outLegL: svg.querySelector('#pet-out-leg-l'),
        outLegR: svg.querySelector('#pet-out-leg-r'),
        outBody: svg.querySelector('#pet-out-body'),
        outRibbon: svg.querySelector('#pet-out-ribbon'),
        tail: svg.querySelector('#pet-tail'),
        legs: svg.querySelector('#pet-legs'),
        legL: svg.querySelector('#pet-leg-l'),
        legR: svg.querySelector('#pet-leg-r'),
        body: svg.querySelector('#pet-body'),
        ears: svg.querySelector('#pet-ears'),
        earL: svg.querySelector('#pet-ear-l'),
        earR: svg.querySelector('#pet-ear-r'),
        ribbon: svg.querySelector('#pet-ribbon'),
        visor: svg.querySelector('#pet-visor'),
        face: svg.querySelector('#pet-face'),
        faceGaze: svg.querySelector('#pet-face-gaze'),
        eyesWrap: svg.querySelector('#pet-eyes-wrap')
      };
      return !!part.body;
    }
  
    function xform(el, ox, oy, rot, tx, ty, sx, sy){
      if (!el) return;
      el.setAttribute(
        'transform',
        `translate(${(tx || 0).toFixed(2)} ${(ty || 0).toFixed(2)}) translate(${ox} ${oy}) rotate(${(rot || 0).toFixed(2)}) scale(${(sx ?? 1).toFixed(3)} ${(sy ?? 1).toFixed(3)}) translate(${-ox} ${-oy})`
      );
    }
  
    function lidPulse(age, dur){
      if (age < 0 || age > dur) return 1;
      return 1 - Math.sin((age / dur) * Math.PI) * 0.92;
    }
  
    function take(src){
      const o = {};
      EASE.forEach(k => { o[k] = src[k]; });
      return o;
    }
  
    function draw(now){
      const level = mode();
      if (level === 'off') return;
      if (!bind()) return;
  
      const variant = normVariant(typeof S !== 'undefined' && S.prefs && S.prefs.petVariant);
      if (svgEl.getAttribute('data-variant') !== variant) {
        svgEl.setAttribute('data-variant', variant);
      }
      const belt = normBelt(typeof S !== 'undefined' && S.prefs && S.prefs.petBelt);
      if (svgEl.getAttribute('data-belt') !== belt) {
        svgEl.setAttribute('data-belt', belt);
      }
  
      const m = mood(now);
      const still = level === 'static';
      const micro = level === 'micro';
      const target = POSE[m] || POSE.calm;
  
      svgEl.dataset.mood = m;
      svgEl.dataset.expression = target.expr;
  
      if (!cur) cur = take(target);
      else {
        const k = still ? 1 : 0.16;
        EASE.forEach(key => { cur[key] += (target[key] - cur[key]) * k; });
      }
  
      // 1. Siklus Langkah Ringan (Walk) saat mood calm
      let walkBob = 0, walkLean = 0, stepA = 0, stepB = 0;
      if (!still && m === 'calm'){
        if (!walk && now >= nextWalk){
          const maxRange = micro ? 8 : 16;
          const targetX = clamp(walkX + rand(-20, 20), -maxRange, maxRange);
          const dist = Math.abs(targetX - walkX);
          if (dist > 4){
            walk = {
              start: now,
              dur: clamp(dist * (micro ? 95 : 75), 900, 2400),
              fromX: walkX,
              toX: targetX
            };
            facing = 1;
          }
          nextWalk = now + rand(9000, 15000);
        }
  
        if (walk){
          const u = clamp((now - walk.start) / walk.dur, 0, 1);
          const smooth = u * u * (3 - 2 * u);
          walkX = walk.fromX + (walk.toX - walk.fromX) * smooth;
  
          const cycles = Math.max(2, Math.round(walk.dur / 340));
          const phase = u * Math.PI * 2 * cycles;
          const strideAmp = micro ? 0.55 : 1;
          const dir = walk.toX >= walk.fromX ? 1 : -1;
          stepA = Math.sin(phase) * strideAmp;
          stepB = Math.sin(phase + Math.PI) * strideAmp;
          walkBob = -Math.abs(Math.sin(phase)) * (micro ? 1.4 : 2.8);
          walkLean = dir * (micro ? 1.1 : 2.0);
  
          if (u >= 1){
            walk = null;
          }
        }
      } else {
        walk = null;
        if (still) { walkX = 0; facing = 1; }
      }
  
      svgEl.classList.toggle('is-walking', !!walk);
  
      // 2. Napas, Kibasan Ekor, & Pantulan Sentuh (Poke)
      const wave = still ? 0 : Math.sin((now / target.breathMs) * Math.PI * 2);
      const amp = target.breath * (micro ? 0.65 : 1);
      let wag = 0, bounce = 0, squash = 1, earJ = 0;
  
      if (!still && m !== 'pet'){
        wag = Math.sin((now / target.tailMs) * Math.PI * 2) * target.tailWag * (micro ? 0.4 : 1);
      }
      if (m === 'proud' && !still){
        bounce = -Math.abs(Math.sin((now / 520) * Math.PI)) * (micro ? 1.5 : 3.0);
      }
      if (m === 'pet' && pokeStart){
        const u = clamp((now - pokeStart) / POKE_MS, 0, 1);
        const env = Math.sin(u * Math.PI);
        if (!still){
          wag = Math.sin(u * Math.PI * 6) * (micro ? 12 : 24) * env;
          bounce = env * (micro ? -2.4 : -4.8);
          squash = 1 + Math.sin(u * Math.PI * 2) * (micro ? 0.02 : 0.042);
          if (u < 0.5) earJ = Math.sin((u / 0.5) * Math.PI * 2) * (micro ? 7 : 13);
        }
      }
  
      const totalBounce = bounce + walkBob;
      const sy = (1 + wave * (still ? 0 : amp)) * squash;
      const lift = sy - 1;
  
      // 3. Kedipan Mata Berkala Natural (#pet-eyes-wrap)
      let bmul = 1;
      if (still){
        blink = null;
        twitch = null;
      } else if (!blink && now >= nextBlink){
        if (m === 'pet' || m === 'proud' || m === 'sleep') nextBlink = now + 600;
        else blink = {start: now, double: Math.random() < 0.22};
      }
      if (blink){
        const age = now - blink.start;
        bmul = blink.double
          ? Math.min(lidPulse(age, 145), lidPulse(age - 210, 125))
          : lidPulse(age, 145);
        if (age > (blink.double ? 400 : 175)){
          blink = null;
          nextBlink = now + rand(3000, 6000);
        }
      }
  
      // 4. Kedutan Telinga Sesekali (#pet-ears)
      let twL = 0, twR = 0;
      if (!still && (m === 'calm' || m === 'focus')){
        if (!twitch && now >= nextTwitch){
          twitch = {start: now, side: Math.random() < 0.5 ? 'l' : 'r'};
          nextTwitch = now + rand(7000, 12000);
        }
        if (twitch){
          const u = (now - twitch.start) / 380;
          if (u >= 1) twitch = null;
          else {
            const a = Math.sin(u * Math.PI) * (micro ? 6 : 11);
            if (twitch.side === 'l') twL = -a; else twR = a;
          }
        }
      } else {
        twitch = null;
      }
      if (m === 'pet'){ twL -= earJ; twR += earJ; }
  
      // 5. Pelacakan Kursor Halus di Dalam Visor
      const damp = m === 'sleep' ? 0.14 : m === 'pet' ? 0.28 : 1;
      const gMul = still ? 0 : (micro ? 0.55 : 1) * damp;
      gx += (gtx * gMul - gx) * 0.14;
      gy += (gty * gMul - gy) * 0.14;
  
      // 6. Terapkan Transformasi ke Setiap Grup Anatomi & Lapisan Outline Sinkron
      xform(part.rig, O.rig[0], O.rig[1], 0, walkX, 0, facing, 1);
  
      const bodyRot = cur.bodyRot + walkLean;
      const bodyTy = cur.bodyY + totalBounce;
      const headLiftTy = cur.bodyY * 0.6 + cur.visorY + totalBounce * 0.85 - lift * 48;
      const tailRot = cur.tailRot + wag + stepA * 3.0;
      const tailTx = cur.bodyX * 0.7 + cur.tailX;
      const tailTy = cur.bodyY * 0.7 + cur.tailY + totalBounce * 0.4 - lift * 14;
      const earsRot = cur.visorRot * 0.75 + walkLean * 0.8;
  
      xform(part.body, O.body[0], O.body[1], bodyRot, cur.bodyX, bodyTy, 1, sy);
      xform(part.outBody, O.body[0], O.body[1], bodyRot, cur.bodyX, bodyTy, 1, sy);

      xform(part.tail, O.tail[0], O.tail[1], tailRot, tailTx, tailTy, 1, 1);
      xform(part.outTail, O.tail[0], O.tail[1], tailRot, tailTx, tailTy, 1, 1);
  
      xform(part.ears, O.visor[0], O.visor[1], earsRot, cur.bodyX * 0.5, headLiftTy, 1, 1);
      xform(part.earL, O.earL[0], O.earL[1], cur.earL + twL, 0, 0, 1, 1);
      xform(part.earR, O.earR[0], O.earR[1], cur.earR + twR, 0, 0, 1, 1);

      xform(part.outEars, O.visor[0], O.visor[1], earsRot, cur.bodyX * 0.5, headLiftTy, 1, 1);
      xform(part.outEarL, O.earL[0], O.earL[1], cur.earL + twL, 0, 0, 1, 1);
      xform(part.outEarR, O.earR[0], O.earR[1], cur.earR + twR, 0, 0, 1, 1);
  
      xform(part.ribbon, O.ribbon[0], O.ribbon[1], bodyRot * 0.65, cur.bodyX * 0.85, cur.bodyY * 0.85 + totalBounce * 0.92 - lift * 20, 1, 1);
      xform(part.outRibbon, O.ribbon[0], O.ribbon[1], bodyRot * 0.65, cur.bodyX * 0.85, cur.bodyY * 0.85 + totalBounce * 0.92 - lift * 20, 1, 1);
      xform(part.visor, O.visor[0], O.visor[1], cur.visorRot + walkLean * 0.7, cur.bodyX * 0.5, headLiftTy, 1, 1);
      xform(part.face, O.visor[0], O.visor[1], cur.visorRot + walkLean * 0.7, cur.bodyX * 0.5, headLiftTy, 1, 1);
  
      if (part.faceGaze){
        part.faceGaze.setAttribute('transform', `translate(${(gx * 4.5).toFixed(2)} ${(gy * 3.2).toFixed(2)})`);
      }
  
      if (part.eyesWrap){
        xform(part.eyesWrap, O.eyes[0], O.eyes[1], 0, 0, 0, 1, Math.max(0.08, bmul));
      }
  
      // Animasi langkah 2 kaki depan (#pet-leg-l & #pet-leg-r) beserta outline-nya
      const legLRot = -stepA * 8;
      const legLTx = stepA * 2.4;
      const legLTy = -Math.max(0, stepA) * 3.2;
      const legRRot = -stepB * 8;
      const legRTx = stepB * 2.4;
      const legRTy = -Math.max(0, stepB) * 3.2;

      xform(part.legL, O.legL[0], O.legL[1], legLRot, legLTx, legLTy, 1, 1);
      xform(part.outLegL, O.legL[0], O.legL[1], legLRot, legLTx, legLTy, 1, 1);

      xform(part.legR, O.legR[0], O.legR[1], legRRot, legRTx, legRTy, 1, 1);
      xform(part.outLegR, O.legR[0], O.legR[1], legRRot, legRTx, legRTy, 1, 1);
  
      if (part.ground){
        const sc = 1 + cur.bodyY * 0.008 - Math.min(0.08, Math.abs(totalBounce) * 0.012);
        part.ground.setAttribute(
          'transform',
          `translate(${walkX.toFixed(2)} 0) translate(120 201) scale(${sc.toFixed(3)} 1) translate(-120 -201)`
        );
      }
    }

    function scheduleStaticRefresh(now){
      if (staticTimer) clearTimeout(staticTimer);
      staticTimer = 0;
      if (!running || document.hidden || mode() !== 'static') return;
      const st = (typeof S !== 'undefined' && S.pet) || {};
      const nextHour = new Date(now);
      nextHour.setMinutes(0, 0, 0);
      nextHour.setHours(nextHour.getHours() + 1);
      const deadlines = [st.proudUntil, lastInput + IDLE_MS, nextHour.getTime()];
      if (pokeStart) deadlines.push(pokeStart + POKE_MS);
      const next = Math.min(...deadlines.filter(t => t > now));
      staticTimer = setTimeout(() => {
        staticTimer = 0;
        if (!running || document.hidden || mode() !== 'static') return;
        const t = Date.now();
        draw(t);
        scheduleStaticRefresh(t);
      }, Math.max(50, next - now + 20));
    }

    function loop(){
      raf = 0;
      if (!running || document.hidden) return;
      const now = Date.now();
      draw(now);
      if (mode() === 'static') scheduleStaticRefresh(now);
      else {
        if (staticTimer){ clearTimeout(staticTimer); staticTimer = 0; }
        if (running && !document.hidden) raf = requestAnimationFrame(loop);
      }
    }
  
    function start(){
      if (mode() === 'off'){
        stop();
        return;
      }
      if (!bind()) return;
      running = true;
      const now = Date.now();
      if (!nextBlink) nextBlink = now + rand(2800, 5200);
      if (!nextTwitch) nextTwitch = now + rand(5000, 9000);
      if (!nextWalk) nextWalk = now + rand(4000, 8000);
      draw(now);
      if (mode() === 'static'){
        if (raf){ cancelAnimationFrame(raf); raf = 0; }
        scheduleStaticRefresh(now);
      }else{
        if (staticTimer){ clearTimeout(staticTimer); staticTimer = 0; }
        if (!document.hidden && !raf) raf = requestAnimationFrame(loop);
      }
    }
  
    function stop(){
      running = false;
      if (raf) cancelAnimationFrame(raf);
      if (staticTimer) clearTimeout(staticTimer);
      raf = 0;
      staticTimer = 0;
      walk = null;
      svgEl = null;
      part = {};
    }
  
    // Menentukan apakah pengguna sedang dalam flow hari ini (>=1 Monster tuntas atau >=1 langkah Daily selesai).
    function isPetInFlow(){
      if (typeof S === 'undefined' || !S) return false;
      const tgl = typeof today === 'function' ? today() : '';
      const sameLocalDay = ts => {
        const d = new Date(Number(ts)), n = new Date();
        return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
      };
      const monsterDone = (tgl && S.economy?.actDay === tgl)
        || (S.quests || []).some(q => q && q.type === 'monster' && ((tgl && q.paidDay === tgl) || ((q.done || q.status === 'selesai') && q.doneAt > 0 && sameLocalDay(q.doneAt))));
      const dailyDone = (S.quests || []).some(q => q && q.type === 'daily' && Array.isArray(q.items) && q.items.some(i => i && i.done));
      return Boolean(monsterDone || dailyDone);
    }

    function poke(){
      const now = Date.now();
      lastInput = now;
      if (pokeStart && now < pokeStart + POKE_MS) return;
      pokeStart = now;
      walk = null;
      if (running) {
        draw(now);
        if (mode() === 'static') scheduleStaticRefresh(now);
      }
    }
  
    function noteInput(){
      lastInput = Date.now();
      if (running && mode() === 'static') {
        draw(lastInput);
        scheduleStaticRefresh(lastInput);
      }
    }
  
    function track(e){
      const home = document.querySelector('.home');
      if (!home){ gtx = 0; gty = 0; return; }
      const r = home.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (e.clientX - r.left) / r.width - 0.26;
      const dy = (e.clientY - r.top) / r.height - 0.36;
      if (Math.hypot(dx, dy) > 0.95){ gtx = 0; gty = 0; return; }
      gtx = clamp(dx * 2.2, -1, 1);
      gty = clamp(dy * 2.2, -1, 1);
    }
  
    document.addEventListener('visibilitychange', () => {
      if (!running) return;
      if (document.hidden){
        if (raf){ cancelAnimationFrame(raf); raf = 0; }
        if (staticTimer){ clearTimeout(staticTimer); staticTimer = 0; }
      } else {
        const now = Date.now();
        draw(now);
        if (mode() === 'static') scheduleStaticRefresh(now);
        else {
          if (staticTimer){ clearTimeout(staticTimer); staticTimer = 0; }
          if (!raf) raf = requestAnimationFrame(loop);
        }
      }
    });
    const motionChanged = () => {
      if (!running) return;
      if (raf){ cancelAnimationFrame(raf); raf = 0; }
      if (staticTimer){ clearTimeout(staticTimer); staticTimer = 0; }
      const now = Date.now();
      draw(now);
      if (mode() === 'static') scheduleStaticRefresh(now);
      else if (!document.hidden) raf = requestAnimationFrame(loop);
    };
    if (mq.addEventListener) mq.addEventListener('change', motionChanged);
    else mq.addListener(motionChanged);
    document.addEventListener('pointermove', track, {passive: true});
    document.addEventListener('pointerdown', e => {
      noteInput();
      const b = e.target.closest?.('.pet-btn');
      if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
      down = {x: e.clientX, y: e.clientY, id: e.pointerId};
    }, {passive: true});
    document.addEventListener('pointerup', e => {
      if (e.pointerType !== 'mouse'){ gtx = 0; gty = 0; }
      if (!down || e.pointerId !== down.id) return;
      const s = down;
      down = null;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 14) return;
      if (!e.target.closest?.('.pet-btn')) return;
      poke();
    });
    document.addEventListener('pointercancel', e => {
      if (e.pointerType !== 'mouse'){ gtx = 0; gty = 0; }
      if (down && e.pointerId === down.id) down = null;
    });
    document.addEventListener('click', e => {
      if (e.target.closest?.('.pet-btn')) poke();
    });
    document.addEventListener('keydown', e => {
      noteInput();
      if (e.target.matches?.('.pet-btn') && (e.key === 'Enter' || e.key === ' ')){
        e.preventDefault();
        poke();
      }
    });
  
    return {
      markup,
      avatarMarkup,
      start,
      stop,
      poke,
      setVariant,
      setBelt,
      markProud(){ stamp('proudUntil', PROUD_MS); },
      markFocus(){
        if (focusOverlayOpen() && running) draw(Date.now());
      }
    };
  })();