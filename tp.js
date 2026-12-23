/* TaterPeeler web shell — WebGL / WebAudio / storage glue for the C game core (WebAssembly).
 * Made by Andres Campos. */
(function () {
  'use strict';
  const SAVE_KEY = 'taterpeeler.save.v1';
  const canvas = document.getElementById('game');
  const loader = document.getElementById('loader');
  const bar = document.getElementById('loader-bar');

  function readSave() { try { return localStorage.getItem(SAVE_KEY) || ''; } catch (e) { return ''; } }
  function writeSave(s) { try { localStorage.setItem(SAVE_KEY, s); } catch (e) { /* storage unavailable */ } }
  function readFlag(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function writeFlag(key, value) { try { localStorage.setItem(key, String(value)); } catch (e) { /* storage unavailable */ } }

  if (/dark=1/.test(readSave())) document.documentElement.classList.add('dark');

  /* the language: the one picked in Settings (lng= in the save), or the browser's. Same order as the game's list. */
  const LANG_CODES = ['en', 'zh', 'es', 'es-ES', 'ru', 'pt', 'de', 'ja', 'fr', 'ko', 'pl', 'tr', 'pirate'];
  const LANG_PACK = { zh: 'zh', ru: 'ru', ja: 'ja', ko: 'ko' };
  function langFromLocale(l) {
    l = (l || '').toLowerCase().replace('_', '-');
    if (/^es-es/.test(l)) return 'es-ES';
    const k = l.slice(0, 2);
    return ['zh', 'es', 'ru', 'pt', 'de', 'ja', 'fr', 'ko', 'pl', 'tr'].includes(k) ? k : 'en';
  }
  const LANG = (() => { const m = /(?:^|;)lng=(-?\d+)/.exec(readSave()); const i = m ? parseInt(m[1], 10) : -1;
    return i >= 0 && i < LANG_CODES.length ? LANG_CODES[i] : langFromLocale(navigator.language); })();
  /* the page's own few words (the game's are in data/lang_*.txt) */
  const V = window.TP_V ? '?v=' + window.TP_V : '';   /* the website stamps each release: no old cached files after an update */
  const WORDS = {
    load: { en: 'Loading potatoes', zh: '正在加载土豆', es: 'Cargando papas', 'es-ES': 'Cargando patatas', ru: 'Загружаем картошку', pt: 'Carregando batatas', de: 'Kartoffeln werden geladen', ja: 'じゃがいもを読み込み中', fr: 'Chargement des patates', ko: '감자 불러오는 중', pl: 'Ładowanie ziemniaków', tr: 'Patatesler yükleniyor', pirate: 'Haulin\' aboard the spuds' },
    wait: { en: 'This may take a few minutes.', zh: '这可能需要几分钟。', es: 'Esto puede tardar unos minutos.', 'es-ES': 'Esto puede tardar unos minutos.', ru: 'Это может занять несколько минут.', pt: 'Isso pode levar alguns minutos.', de: 'Das kann ein paar Minuten dauern.', ja: '数分かかることがあります。', fr: 'Cela peut prendre quelques minutes.', ko: '몇 분 정도 걸릴 수 있어요.', pl: 'To może potrwać kilka minut.', tr: 'Bu birkaç dakika sürebilir.', pirate: 'This may take a few turns o\' the hourglass.' },
    joke: { en: 'Lol u thought - please wait', zh: '哈哈，想得美——请稍等', es: 'Jaja, eso creías - espera, por favor', 'es-ES': 'Jaja, eso creías - espera, por favor', ru: 'Ха, размечтался - подожди, пожалуйста', pt: 'Kkk achou errado - espera aí', de: 'Haha, dachtest du - bitte warten', ja: 'なーんちゃって - もう少し待ってね', fr: 'Mdr, tu croyais - patiente encore', ko: 'ㅋㅋ 속았지 - 잠시만 기다려 줘', pl: 'Haha, myślałeś - poczekaj chwilę', tr: 'Haha, öyle sandın - lütfen bekle', pirate: 'Har har, ye thought - hold fast' },
    game: { en: 'While you wait for TaterPeeler to load. Play this minigame.', zh: '等待 TaterPeeler 加载时，来玩玩这个小游戏吧。', es: 'Mientras esperas a que cargue TaterPeeler, juega este minijuego.', 'es-ES': 'Mientras esperas a que cargue TaterPeeler, juega a este minijuego.', ru: 'Пока TaterPeeler загружается, сыграй в эту мини-игру.', pt: 'Enquanto o TaterPeeler carrega, jogue este minigame.', de: 'Während TaterPeeler lädt: Spiel dieses Minispiel.', ja: 'TaterPeeler の読み込みを待つ間、このミニゲームで遊んでね。', fr: 'Pendant que TaterPeeler se charge, joue à ce mini-jeu.', ko: 'TaterPeeler가 로딩되는 동안 이 미니게임을 해 보세요.', pl: 'Zanim TaterPeeler się załaduje, zagraj w tę minigrę.', tr: 'TaterPeeler yüklenirken bu mini oyunu oyna.', pirate: 'While ye wait fer TaterPeeler to load. Play this wee game.' },
    swipe: { en: 'Swipe to steer the peeler', zh: '滑动来控制削皮器', es: 'Desliza para mover el pelador', 'es-ES': 'Desliza para mover el pelador', ru: 'Проводи пальцем, чтобы рулить овощечисткой', pt: 'Deslize para guiar o descascador', de: 'Wische, um den Schäler zu lenken', ja: 'スワイプでピーラーを動かそう', fr: 'Glisse pour diriger l\'éplucheur', ko: '밀어서 필러를 움직이세요', pl: 'Przesuń palcem, by sterować obieraczką', tr: 'Soyacağı yönlendirmek için kaydır', pirate: 'Swipe to steer yer peeler' },
    keys: { en: 'Arrow keys or WASD to steer the peeler', zh: '用方向键或 WASD 控制削皮器', es: 'Flechas o WASD para mover el pelador', 'es-ES': 'Flechas o WASD para mover el pelador', ru: 'Стрелки или WASD, чтобы рулить овощечисткой', pt: 'Setas ou WASD para guiar o descascador', de: 'Pfeiltasten oder WASD zum Lenken des Schälers', ja: '矢印キーか WASD でピーラーを動かそう', fr: 'Flèches ou WASD pour diriger l\'éplucheur', ko: '방향키나 WASD로 필러를 움직이세요', pl: 'Strzałki lub WASD, by sterować obieraczką', tr: 'Soyacağı yönlendirmek için ok tuşları veya WASD', pirate: 'Arrow keys or WASD to steer yer peeler' },
    peeled: { en: 'Peeled: ', zh: '已削皮：', es: 'Peladas: ', 'es-ES': 'Peladas: ', ru: 'Очищено: ', pt: 'Descascadas: ', de: 'Geschält: ', ja: 'むいた数：', fr: 'Épluchées : ', ko: '깎은 수: ', pl: 'Obrane: ', tr: 'Soyulan: ', pirate: 'Spuds skinned: ' },
    oops: { en: 'Oops! Again...', zh: '哎呀！再来…', es: '¡Uy! Otra vez...', 'es-ES': '¡Uy! Otra vez...', ru: 'Ой! Ещё раз...', pt: 'Ops! De novo...', de: 'Hoppla! Nochmal...', ja: 'あっ！もう一回…', fr: 'Oups ! Encore...', ko: '앗! 다시...', pl: 'Ups! Jeszcze raz...', tr: 'Hay aksi! Tekrar...', pirate: 'Blimey! Again...' },
    cancel: { en: 'Cancel', zh: '取消', es: 'Cancelar', 'es-ES': 'Cancelar', ru: 'Отмена', pt: 'Cancelar', de: 'Abbrechen', ja: 'キャンセル', fr: 'Annuler', ko: '취소', pl: 'Anuluj', tr: 'İptal', pirate: 'Belay that' },
    ok: { en: 'OK', zh: '确定', es: 'OK', 'es-ES': 'Vale', ru: 'ОК', pt: 'OK', de: 'OK', ja: 'OK', fr: 'OK', ko: '확인', pl: 'OK', tr: 'Tamam', pirate: 'Aye' },
    photo: { en: 'Choose a photo', zh: '选择一张照片', es: 'Elige una foto', 'es-ES': 'Elige una foto', ru: 'Выбери фото', pt: 'Escolha uma foto', de: 'Wähl ein Foto', ja: '写真を選ぶ', fr: 'Choisis une photo', ko: '사진 고르기', pl: 'Wybierz zdjęcie', tr: 'Bir fotoğraf seç', pirate: 'Pick a paintin\'' },
    video: { en: 'Choose a video' },   /* (4.2: only the owner sees it, in Admin) */
    videos: { en: 'Open videos' },
    photos: { en: 'Open photos', zh: '打开照片', es: 'Abrir fotos', 'es-ES': 'Abrir fotos', ru: 'Открыть фото', pt: 'Abrir fotos', de: 'Fotos öffnen', ja: '写真を開く', fr: 'Ouvrir les photos', ko: '사진 열기', pl: 'Otwórz zdjęcia', tr: 'Fotoğrafları aç', pirate: 'Open the gallery' },
    sgame: { en: 'Getting the game', zh: '正在获取游戏', es: 'Descargando el juego', 'es-ES': 'Descargando el juego', ru: 'Скачиваем игру', pt: 'Baixando o jogo', de: 'Lade das Spiel', ja: 'ゲームを取得中', fr: 'Téléchargement du jeu', ko: '게임 받는 중', pl: 'Pobieranie gry', tr: 'Oyun indiriliyor', pirate: 'Haulin\' in the game' },
    spotato: { en: 'Getting the potatoes', zh: '正在获取土豆', es: 'Descargando las papas', 'es-ES': 'Descargando las patatas', ru: 'Скачиваем картошку', pt: 'Baixando as batatas', de: 'Lade die Kartoffeln', ja: 'じゃがいもを取得中', fr: 'Téléchargement des patates', ko: '감자 받는 중', pl: 'Pobieranie ziemniaków', tr: 'Patatesler indiriliyor', pirate: 'Haulin\' in the spuds' },
    speeler: { en: 'Sharpening the peeler', zh: '正在磨削皮器', es: 'Afilando el pelador', 'es-ES': 'Afilando el pelador', ru: 'Точим овощечистку', pt: 'Afiando o descascador', de: 'Schärfe den Schäler', ja: 'ピーラーを研いでいます', fr: 'Affûtage de l\'éplucheur', ko: '필러 가는 중', pl: 'Ostrzenie obieraczki', tr: 'Soyacak bileniyor', pirate: 'Sharpenin\' the peeler' },
    swords: { en: 'Getting the words', zh: '正在获取文字', es: 'Descargando los textos', 'es-ES': 'Descargando los textos', ru: 'Скачиваем тексты', pt: 'Baixando os textos', de: 'Lade die Texte', ja: '文字を取得中', fr: 'Téléchargement des textes', ko: '글자 받는 중', pl: 'Pobieranie tekstów', tr: 'Yazılar indiriliyor', pirate: 'Fetchin\' the scrolls' },
    skitchen: { en: 'Setting up the kitchen', zh: '正在布置厨房', es: 'Preparando la cocina', 'es-ES': 'Preparando la cocina', ru: 'Готовим кухню', pt: 'Arrumando a cozinha', de: 'Richte die Küche ein', ja: 'キッチンを準備中', fr: 'Installation de la cuisine', ko: '주방 준비 중', pl: 'Przygotowanie kuchni', tr: 'Mutfak hazırlanıyor', pirate: 'Riggin\' the galley' },
    sstart: { en: 'Starting up', zh: '正在启动', es: 'Iniciando', 'es-ES': 'Iniciando', ru: 'Запускаем', pt: 'Iniciando', de: 'Starte', ja: '起動中', fr: 'Démarrage', ko: '시작하는 중', pl: 'Uruchamianie', tr: 'Başlatılıyor', pirate: 'Hoistin\' the sails' },
    lefts: { en: 'about # s left', zh: '还剩约 # 秒', es: 'faltan unos # s', 'es-ES': 'faltan unos # s', ru: 'осталось ~# с', pt: 'faltam uns # s', de: 'noch etwa # s', ja: '残り約 # 秒', fr: 'encore ~# s', ko: '약 #초 남음', pl: 'jeszcze ok. # s', tr: 'yaklaşık # sn kaldı', pirate: 'about # ticks left' },
    leftm: { en: 'about # min left', zh: '还剩约 # 分钟', es: 'faltan unos # min', 'es-ES': 'faltan unos # min', ru: 'осталось ~# мин', pt: 'faltam uns # min', de: 'noch etwa # Min.', ja: '残り約 # 分', fr: 'encore ~# min', ko: '약 #분 남음', pl: 'jeszcze ok. # min', tr: 'yaklaşık # dk kaldı', pirate: 'about # turns o\' the glass left' },
    nowebgl: { en: 'TaterPeeler needs WebGL, which this browser has turned off. Please try another browser.' },
    noconsole: { en: 'This console\'s browser can\'t run 3D games, so TaterPeeler can\'t start here. Play it on a phone, tablet or computer.' },
    failed: { en: 'TaterPeeler could not load its files. Reload the page to try again. If this persists try using the web app or website.' }
  };
  function W(k) { const w = WORDS[k]; return (w && (w[LANG] || w.en)) || ''; }
  {
    const m = loader.querySelector('.msg'), sb = loader.querySelector('.msg-sub');
    if (LANG !== 'en') { if (m) m.textContent = W('load'); if (sb) sb.textContent = W('wait'); }
  }

  /* how much this device can take. ?q= wins; otherwise a guess from the screen, the processor and memory, lowered
     further if an earlier visit found it struggling (remembered in perf). Watches, a Rabbit R1, old phones: quality 0. */
  const PERF_KEY = 'taterpeeler.perf.v1';
  let perf = {}; try { perf = JSON.parse(localStorage.getItem(PERF_KEY) || '{}') || {}; } catch (e) { perf = {}; }
  const savePerf = () => { try { localStorage.setItem(PERF_KEY, JSON.stringify(perf)); } catch (e) {} };
  const qp = new URLSearchParams(location.search).get('q');
  const tinyScreen = Math.min(screen.width || 999, screen.height || 999) <= 320;
  const cores = navigator.hardwareConcurrency || 4, devMem = navigator.deviceMemory || 4;
  let autoQ = (tinyScreen || cores <= 2 || devMem <= 1) ? 0 : (cores <= 4 && devMem <= 2) ? 1 : 2;
  if (typeof perf.q === 'number') autoQ = Math.min(autoQ, perf.q);
  const quality = qp === null ? autoQ : Math.max(0, Math.min(2, parseInt(qp, 10) || 0));
  const tryGl = (t, o) => { try { return canvas.getContext(t, o); } catch (e) { return null; } };
  const gl = tryGl('webgl', { antialias: quality >= 1, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' })
          || tryGl('experimental-webgl', { antialias: quality >= 1, alpha: false })
          || tryGl('webgl') || tryGl('experimental-webgl') || tryGl('webgl2');   /* (4.3: browsers that won't take the options, or have only the newer one) */
  if (!gl) {
    const consoleUA = /PlayStation|Xbox|Nintendo/i.test(navigator.userAgent || '');
    loader.querySelector('.msg').textContent = W(consoleUA ? 'noconsole' : 'nowebgl');
    const sb = loader.querySelector('.msg-sub'); if (sb) sb.style.display = 'none';   /* (not "a few minutes": it won't) */
    return;
  }
  const extUint = gl.getExtension('OES_element_index_uint');
  const extAniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');

  /* ---------------- random shit called assets ---------------- */
  const big = quality >= 2;
  const FILES = ['font.tpf', 'peeler.tpk', (big && extUint) ? 'potato_l3.tpm' : (quality === 0 ? 'potato_l1.tpm' : 'potato_l2.tpm')];
  /* 4.0: the sharpest pictures (2048) come AFTER the game has started; it starts on the 1024 ones and swaps them in
     place when they arrive (about 3.5 MB less to wait for) */
  const SHARP = big ? { 'potato_detail_2048.jpg': 'potato_detail_1024.jpg', 'potato_normal_2048.jpg': 'potato_normal_1024.jpg', 'wood_2048.jpg': 'wood_1024.jpg' } : {};
  const IMAGES = ['font_atlas.png', 'potato_detail_1024.jpg'].concat(quality >= 1 ? ['potato_normal_1024.jpg'] : [])
    .concat([quality >= 1 ? 'logo_512.png' : 'logo_256.png', quality >= 1 ? 'wood_1024.jpg' : 'wood_512.jpg'])
    .concat(quality === 0 ? ['potato_mix_1024.png'] : []);
  /* index = SFX_* id in the core; slot 0 (the old synthesized loop) is unused -idk what that means chatgpt told me to fix that */
  const SOUNDS = [null, 'sfx_snap.wav', 'sfx_done.wav', 'sfx_land.wav', 'sfx_tap.wav', 'sfx_unlock.wav', 'sfx_tick.wav', 'sfx_timeup.wav', 'sfx_whoosh.wav']
    .concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => 'sfx_stroke' + i + '.wav'))
    /* fry station ouuu fries yum */
    .concat([0, 1, 2].map(i => 'sfx_cut' + i + '.wav'), [0, 1, 2, 3, 4, 5].map(i => 'sfx_thump' + i + '.wav'),
            [0, 1, 2].map(i => 'sfx_scrape' + i + '.wav'),
            ['sfx_woodtap.wav', 'sfx_plop.wav', 'sfx_fryin.wav', 'sfx_fryloop.wav', 'sfx_clink.wav', 'sfx_paper.wav'])
    /* 2.0: salt shaker, coins, the screaming potato */
    .concat(['sfx_salt0.wav', 'sfx_salt1.wav', 'sfx_salt2.wav', 'sfx_coin.wav', 'sfx_coins.wav', 'sfx_scream0.wav', 'sfx_scream1.wav'])
    /* the Baked Potato's tin foil */
    .concat(['sfx_foil0.wav', 'sfx_foil1.wav', 'sfx_foil2.wav'])
    /* 3.0: blowing out the birthday candles */
    .concat(['sfx_blow0.wav', 'sfx_blow1.wav', 'sfx_tape0.wav', 'sfx_tape1.wav', 'sfx_gobble0.wav', 'sfx_gobble1.wav'])
    /* 3.0: TaterAngle's drive-thru */
    .concat(['sfx_car_in.wav', 'sfx_car_out.wav', 'sfx_driveoff.wav', 'sfx_horn0.wav', 'sfx_horn1.wav', 'sfx_micro_run.wav',
             'sfx_micro_beep.wav', 'sfx_micro_door.wav', 'sfx_micro_open.wav', 'sfx_register.wav', 'sfx_squelch0.wav', 'sfx_squelch1.wav',
             'sfx_sink_plop0.wav', 'sfx_sink_plop1.wav', 'sfx_sink_on.wav', 'sfx_sink_off.wav', 'sfx_sink_run.wav', 'sfx_scrub.wav',
             'sfx_ev_spill.wav', 'sfx_ev_door.wav', 'sfx_ev_hum.wav', 'sfx_ev_flicker.wav', 'sfx_ev_breaker.wav', 'sfx_ev_growl0.wav', 'sfx_ev_growl1.wav', 'sfx_ev_growl2.wav', 'sfx_ev_roar.wav', 'sfx_ev_heart.wav', 'sfx_ev_run.wav', 'sfx_ev_meow.wav', 'sfx_ev_mrrp.wav', 'sfx_ev_purr.wav', 'sfx_ev_sweep0.wav', 'sfx_ev_sweep1.wav', 'sfx_ev_sweep2.wav', 'sfx_tractor.wav', 'sfx_pop0.wav', 'sfx_pop1.wav', 'sfx_pop2.wav', 'sfx_rain.wav', 'sfx_thunder0.wav', 'sfx_thunder1.wav', 'sfx_engine.wav', 'sfx_peel.wav', 'sfx_crash.wav', 'sfx_hohoho.wav', 'sfx_phone.wav', 'sfx_knock.wav', 'sfx_step0.wav', 'sfx_step1.wav', 'sfx_drone.wav', 'sfx_siren.wav', 'sfx_print.wav']);
  const files = {}, images = {}, soundData = {};
  let total = FILES.length + IMAGES.length + 1, done = 0;   /* (the sounds load after the game has started) */
  let joking = false;
  /* 4.0: under the bar, what it's getting, how fast, and about how long is left. Sizes are guesses until each file
     answers (then its real size); the bar follows the bytes, so it moves smoothly instead of in jumps. */
  const GUESS = { 'taterpeeler.wasm': 260e3, 'peeler.tpk': 1.49e6, 'potato_l3.tpm': 1.26e6, 'potato_l2.tpm': 330e3, 'potato_l1.tpm': 82e3, 'font.tpf': 22e3,
    'font_atlas.png': 230e3, 'potato_detail_1024.jpg': 957e3, 'potato_normal_1024.jpg': 325e3, 'logo_512.png': 158e3, 'logo_256.png': 50e3,
    'wood_1024.jpg': 192e3, 'wood_512.jpg': 50e3, 'potato_mix_1024.png': 2.81e6 };
  const prog = {};   /* name -> [got, size] */
  let t0 = performance.now(), speedT = t0, speed = 0, infoShown = false, infoTimer = 0;
  const info = document.createElement('div'); info.className = 'msg-info';
  { const tr = loader.querySelector('.track'); if (tr && tr.parentNode) tr.parentNode.insertBefore(info, tr.nextSibling); }
  function stageOf(n) { return /\.wasm$/.test(n) ? 'sgame' : /^potato_l|^potato_detail|^potato_normal|^potato_mix/.test(n) ? 'spotato' : /^peeler/.test(n) ? 'speeler' : /^font|^lang_/.test(n) ? 'swords' : 'skitchen'; }
  function want(n) { if (!prog[n]) prog[n] = [0, GUESS[n] || 150e3]; }
  function got(n, bytes, size) { want(n); const p = prog[n]; if (size > 0) p[1] = size; p[0] = Math.min(p[1], bytes); showInfo(); }
  function bytesNow() { let g = 0, t = 0; for (const k in prog) { g += prog[k][0]; t += prog[k][1]; } return [g, t]; }
  let lastG = 0;
  function showInfo() {
    const now = performance.now(), [g, t] = bytesNow();
    if (now - speedT > 400) { const inst = (g - lastG) / ((now - speedT) / 1000); speed = speed ? speed * 0.6 + inst * 0.4 : inst; lastG = g; speedT = now; }
    if (!joking) bar.style.transform = 'scaleX(' + Math.min(1, t ? g / t * 0.96 + done / total * 0.04 : done / total).toFixed(3) + ')';
    if (infoTimer) return;
    infoTimer = setTimeout(() => { infoTimer = 0; drawInfo(); }, 250);
  }
  function drawInfo() {
    if (!document.getElementById('loader')) return;
    const [g, t] = bytesNow();
    let what = 'sstart';
    for (const k in prog) if (prog[k][0] < prog[k][1]) { what = stageOf(k); if (what === 'spotato' || what === 'sgame') break; }
    let line = W(what);
    const el = (performance.now() - t0) / 1000;
    if (what !== 'sstart' && el > 0.8 && speed > 1000) {
      line += ' \u00b7 ' + (speed >= 1e6 ? (speed / 1e6).toFixed(1) + ' MB/s' : Math.round(speed / 1e3) + ' KB/s');
      const left = Math.max(0, t - g) / speed;
      if (left >= 1) line += ' \u00b7 ' + W(left < 60 ? 'lefts' : 'leftm').replace('#', left < 60 ? Math.ceil(left) : Math.ceil(left / 60));
    }
    info.textContent = line;
    if (!infoShown) { infoShown = true; info.classList.add('on'); const sb = loader.querySelector('.msg-sub'); if (sb && !joking) sb.style.display = 'none'; }
  }
  function tick() { done++; showInfo(); }
  /* a fetch, counted as it arrives (when the browser can stream it) */
  function counted(name, r) {
    const size = +(r.headers.get('content-length') || 0), enc = r.headers.get('content-encoding');
    want(name);
    if (size && !enc) prog[name][1] = size;   /* (gzip: the header is the packed size; the guess is closer) */
    if (!r.body || !r.body.getReader || typeof Response === 'undefined') return r.arrayBuffer().then(b => { got(name, b.byteLength, b.byteLength); return b; });
    const rd = r.body.getReader(), parts = []; let n = 0;
    const pump = () => rd.read().then(({ done: d, value }) => {
      if (d) { const out = new Uint8Array(n); let o = 0; for (const c of parts) { out.set(c, o); o += c.length; } prog[name][1] = n; got(name, n, n); return out.buffer; }
      parts.push(value); n += value.length; got(name, n, Math.max(prog[name][1], n)); return pump();
    });
    return pump();
  }
  /* still loading after 10 seconds: a little game to play meanwhile. The snake is a peeler, the apples are
     potatoes; run the peeler over one to peel it, and a new one turns up somewhere else. */
  setTimeout(() => { if (done < total && document.getElementById('loader')) waitGame(); }, 10000);
  function waitGame() {
    const st = document.createElement('style');
    st.textContent = `
      #tp-wait { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 18px; opacity: 0; transition: opacity .4s ease; }
      #tp-wait.on { opacity: 1; }
      #tp-wait .t { color: var(--ink); font-size: 15px; font-weight: 600; text-align: center; max-width: 320px; }
      #tp-wait canvas { position: static; width: 336px; height: 252px; max-width: calc(100vw - 32px); height: auto; aspect-ratio: 4 / 3; border-radius: 16px; background: color-mix(in srgb, var(--hair) 45%, var(--bg));
        box-shadow: inset 0 0 0 1px var(--hair); touch-action: none; }
      #tp-wait .h { font-size: 12px; color: var(--soft); }`;
    document.head.appendChild(st);
    const box = document.createElement('div'); box.id = 'tp-wait';
    const title = document.createElement('div'); title.className = 't';
    title.textContent = W('game');
    const cv = document.createElement('canvas');
    const hint = document.createElement('div'); hint.className = 'h';
    hint.textContent = ('ontouchstart' in window) ? W('swipe') : W('keys');
    box.append(title, cv, hint); loader.appendChild(box);
    requestAnimationFrame(() => box.classList.add('on'));
    const COLS = 16, ROWS = 12, CELL = 21, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = COLS * CELL * dpr; cv.height = ROWS * CELL * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    /* the UI tap sound for each potato peeled */
    let tap = null;
    try {
      if (window.TP_DATA_B64) fetch('data/sfx_tap.wav.txt').then(r => r.text()).then(t => { tap = new Audio('data:audio/wav;base64,' + t.replace(/\s+/g, '')); });
      else tap = new Audio('data/sfx_tap.wav');
    } catch (e) {}
    const click = () => { try { if (tap) { const a = tap.cloneNode(); a.volume = 0.7; a.play().catch(() => {}); } } catch (e) {} };
    let snake, dir, next, potato, peeled, score, alive, stepMs, last = 0, flash = 0;
    function reset() {
      snake = [{ x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }]; dir = { x: 1, y: 0 }; next = dir;
      score = 0; alive = true; stepMs = 150; peeled = null; place();
    }
    function place() {
      let p, tries = 0;
      do { p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
      while (snake.some(c => c.x === p.x && c.y === p.y) && ++tries < 200);
      potato = p;
    }
    function turn(x, y) { if (x === -dir.x && y === -dir.y) return; next = { x, y }; }
    const keys = e => {
      if (!document.getElementById('tp-wait')) { window.removeEventListener('keydown', keys); return; }
      const k = e.key, m = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
      if (m) { turn(m[0], m[1]); e.preventDefault(); }
    };
    window.addEventListener('keydown', keys);
    let sx = 0, sy = 0;
    loader.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    loader.addEventListener('touchmove', e => {
      const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
      sx = t.clientX; sy = t.clientY;
    }, { passive: true });
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
    function drawPotato(p, pe) {
      const cx = p.x * CELL + CELL / 2, cy = p.y * CELL + CELL / 2;
      g.save(); g.translate(cx, cy); g.rotate(0.35);
      g.fillStyle = pe ? '#F3E6C6' : '#97704E';
      g.beginPath(); g.ellipse(0, 0, 8.5, 6.2, 0, 0, Math.PI * 2); g.fill();
      if (!pe) { g.fillStyle = '#5E4430'; for (const [ex, ey] of [[-3, -1.5], [2.5, 1.8], [4, -2.2]]) { g.beginPath(); g.arc(ex, ey, 0.9, 0, 7); g.fill(); } }
      g.restore();
    }
    function drawPeeler(c, d) {   /* a little Y peeler, blade first */
      const cx = c.x * CELL + CELL / 2, cy = c.y * CELL + CELL / 2;
      g.save(); g.translate(cx, cy); g.rotate(Math.atan2(d.y, d.x) + Math.PI / 2);
      g.strokeStyle = css('--ink'); g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-6.5, -6); g.quadraticCurveTo(-6, 1, 0, 2); g.quadraticCurveTo(6, 1, 6.5, -6); g.stroke();
      g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 9.5); g.stroke();
      g.strokeStyle = '#B8BEC6'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -6.5); g.lineTo(6, -6.5); g.stroke();
      g.restore();
    }
    function frame(t) {
      if (!document.getElementById('tp-wait')) { window.removeEventListener('keydown', keys); return; }
      requestAnimationFrame(frame);
      if (t - last >= stepMs && alive) {
        last = t; dir = next;
        const h = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };   /* the walls wrap round */
        if (snake.some(c => c.x === h.x && c.y === h.y)) { alive = false; flash = t; setTimeout(reset, 1100); }
        else {
          snake.unshift(h);
          if (h.x === potato.x && h.y === potato.y) {   /* peeled it */
            score++; click(); peeled = { x: h.x, y: h.y, t };
            place(); stepMs = Math.max(85, stepMs - 3);
          } else snake.pop();
        }
      }
      g.clearRect(0, 0, COLS * CELL, ROWS * CELL);
      if (peeled && t - peeled.t < 280) drawPotato(peeled, true);   /* a moment of bare potato before it's gone */
      drawPotato(potato, false);
      /* the peel trails behind the peeler as one ribbon (broken where it wraps round an edge) */
      g.globalAlpha = alive ? 1 : 0.5;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, col] of [[11, '#8C6A48'], [5, '#E9D8B4']]) {   /* brown skin, pale inside showing */
        g.lineWidth = w; g.strokeStyle = col; g.beginPath();
        for (let i = 0; i < snake.length; i++) {
          const c = snake[i], X = c.x * CELL + CELL / 2, Y = c.y * CELL + CELL / 2;
          if (i === 0 || Math.abs(c.x - snake[i - 1].x) + Math.abs(c.y - snake[i - 1].y) > 1) g.moveTo(X, Y); else g.lineTo(X, Y);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      drawPeeler(snake[0], dir);
      g.fillStyle = css('--soft'); g.font = '600 12px -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
      g.fillText(W('peeled') + score, 8, 16);
      if (!alive) { g.fillStyle = css('--ink'); g.font = '700 16px -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
        g.textAlign = 'center'; g.fillText(W('oops'), COLS * CELL / 2, ROWS * CELL / 2); g.textAlign = 'left'; }
    }
    reset(); requestAnimationFrame(frame);
  }

  /* a slow connection (over 10 seconds), once per visit: the bar shoots to the end... and slides back */
  setTimeout(() => {
    if (done >= total || !document.getElementById('loader')) return;
    try { if (sessionStorage.getItem('tp.joke')) return; sessionStorage.setItem('tp.joke', '1'); } catch (e) { return; }
    const msg = loader.querySelector('.msg'), sub = loader.querySelector('.msg-sub');
    const was = msg ? msg.textContent : '', wasSub = sub ? sub.textContent : '';
    joking = true;
    bar.style.transition = 'transform .45s cubic-bezier(.2,.9,.3,1)';
    bar.style.transform = 'scaleX(1)';
    setTimeout(() => {
      if (msg) msg.textContent = W('joke');
      if (sub) sub.textContent = '';
      bar.style.transition = 'transform .9s ease-in-out';
      bar.style.transform = 'scaleX(0)';
    }, 900);
    setTimeout(() => {
      joking = false;
      bar.style.transition = '';
      bar.style.transform = 'scaleX(' + (done / total).toFixed(3) + ')';
      if (msg) msg.textContent = was; if (sub) sub.textContent = wasSub;
    }, 3600);
  }, 10000);

  /* a flaky connection (school wifi, a slow phone) loses a file now and then: try each one up to 6 times, waiting a
     little longer each time, and ask past any half-saved copy on the later tries */
  function fetchRetry(url, tries) {
    tries = tries || 6;
    const go = n => fetch(n ? url + (url.indexOf('?') < 0 ? '?' : '&') + 'r=' + n : url, n ? { cache: 'reload' } : undefined)
      .then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r; })
      .catch(e => { if (n + 1 >= tries) throw e; return new Promise(res => setTimeout(res, 500 * Math.pow(2, n))).then(() => go(n + 1)); });
    return go(0);
  }
  function imgRetry(src, tries) {
    tries = tries || 6;
    return new Promise((res, rej) => {
      const go = n => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => { if (n + 1 >= tries) rej(new Error(src)); else setTimeout(() => go(n + 1), 500 * Math.pow(2, n)); };
        im.src = n ? src + (src.indexOf('?') < 0 ? '?' : '&') + 'r=' + n : src;
      };
      go(0);
    });
  }
  function b64(s) { const bin = atob(s.replace(/\s+/g, '')); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function loadBin(name) {
    /* hosts that only serve common file types get the data as base64 text -#sounded so pro*/
    if (window.TP_DATA_B64) return fetchRetry('data/' + name + '.txt' + V).then(r => r.text()).then(t => { files[name] = b64(t); tick(); });
    want(name);
    return fetchRetry('data/' + name + V).then(r => counted(name, r)).then(b => { files[name] = new Uint8Array(b); tick(); });
  }
  /* pictures come through fetch too (so they're counted), then become an <img>; a plain <img> if that fails */
  function loadImg(name) {
    want(name);
    const viaImg = () => imgRetry('data/' + name + V).then(im => { images[name] = im; got(name, prog[name][1], prog[name][1]); tick(); });
    if (typeof URL === 'undefined' || !URL.createObjectURL || typeof Blob === 'undefined') return viaImg();
    return fetchRetry('data/' + name + V).then(r => counted(name, r)).then(b => new Promise((res, rej) => {
      const u = URL.createObjectURL(new Blob([b], { type: /\.png$/.test(name) ? 'image/png' : 'image/jpeg' }));
      const im = new Image(); im.onload = () => { images[name] = im; res(); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error(name)); }; im.src = u;
    })).then(tick, viaImg);
  }
  /* a language's words and letters: fetched when it's picked (or before the game starts, for the saved one) */
  const lazyF = {};
  function lazyFile(n) {
    if (files[n] || lazyF[n]) return;
    lazyF[n] = 1;
    fetchRetry('data/' + n + V, 3).then(r => r.arrayBuffer())
      .then(b => { files[n] = new Uint8Array(b); })
      .catch(() => { setTimeout(() => { lazyF[n] = 0; }, 4000); });
  }
  function langFiles(code) {
    if (code === 'en') return { files: [], images: [] };
    const p = LANG_PACK[code];
    return { files: ['lang_' + code + '.txt'].concat(p ? ['font_' + p + '.tpf'] : []), images: p ? ['font_atlas_' + p + '.png'] : [] };
  }
  /* the credits: credits.txt at the top of the website (Andres edits it on GitHub) is read fresh every visit;
     the copy in data/ is the fallback (and what the apps use) */
  (window.TP_DOWNLOAD_PAGE ? fetch('credits.txt', { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    : Promise.reject(0)).catch(() => fetchRetry('data/credits.txt' + V, 3).then(r => r.arrayBuffer()))
    .then(b => { files['credits.txt'] = new Uint8Array(b); }).catch(() => {});
  /* kitchen pictures are fetched the first time the game asks for them, so the page never waits for all of them */
  const lazy = {};
  function lazyImage(n) {
    if (images[n] || lazy[n]) return;
    lazy[n] = 1;
    const im = new Image();
    im.onload = () => { images[n] = im; };
    im.onerror = () => { setTimeout(() => { lazy[n] = 0; }, 4000); };   /* offline for a moment: try again later */
    im.src = 'data/' + n + V;
  }
  /* the player's own background photo, kept in this browser */
  const PHOTO_KEY = 'taterpeeler.photo.v1';
  const POTATO_KEY = 'taterpeeler.potato.v1';
  let potatoImg = null, potatoTried = false;
  let photoImg = null, photoTried = false;
  function photoFromStore() {
    if (photoTried) return;
    photoTried = true;
    let d = null; try { d = localStorage.getItem(PHOTO_KEY); } catch (e) {}
    if (d) { const im = new Image(); im.onload = () => { photoImg = im; }; im.src = d; }
  }
  function loadSnd(name) {
    if (!name) return Promise.resolve();
    return fetchRetry('data/' + name + V).then(r => r.arrayBuffer()).then(b => {
      soundData[name] = b;
      const i = SOUNDS.indexOf(name);   /* audio already on: ready to play right away */
      if (actx && i > 0) actx.decodeAudioData(b.slice(0), buf => { buffers[i] = buf; }, () => {});
    }).catch(() => {});
  }
  want('taterpeeler.wasm');
  const wasmP = fetchRetry('taterpeeler.wasm' + V).then(r => counted('taterpeeler.wasm', r)).then(b => { tick(); return b; });

  /* ---------------- audio ---------------- */
  let actx = null, master = null, buffers = [], unlocked = false;
  const music = new Audio();
  /* Android app: the music is handed to the <audio> element as a blob (its media player can't read the app's files directly) */
  let mainBlob = null;
  if (window.TP_PLATFORM === 'android') fetch('data/music.mp3').then(r => r.blob()).then(b => { mainBlob = URL.createObjectURL(b); if (musicTrack === 0) { music.src = mainBlob; if (musicWanted) music.play().catch(() => {}); } }).catch(() => {});
  else music.src = 'data/music.mp3';
  music.loop = true; music.preload = 'none'; music.volume = 0.54;   /* fetched once the game is running */
  let minFrameMs = 0, lastFrameT = -1e9;   /* battery saver skips every other display frame */
  let musicWanted = false;
  /* the credits' own music (3.0: the 1,000th potato). It plays in the SAME <audio> element as the game's music, with
     its address swapped: Safari only lets an element play by itself once a tap has started it, so a second element
     would wait for another tap (the credits' music only started when you tapped). */
  const TRACKS = ['data/music.mp3', 'data/credits_music.mp3' + V, 'data/corner_intro.mp3' + V, 'data/corner_music.mp3' + V, 'data/radio_1.mp3' + V, 'data/radio_2.mp3' + V, 'data/radio_3.mp3' + V, 'data/master_music.mp3' + V, 'data/master_menu.mp3' + V];   /* (4.2: 4..6, the kitchen radio) (4.3: 7 TaterMaster's music, 8 its menu's) */   /* (4.2: 2, Tater Corner's arrival; 3, its own music) */
  let musicTrack = 0, musicFrom = -1;   /* (4.2.1: where the next track starts, 0..1; -1 the start) */
  let musicBase = 0.54, musicFade = 1, musicFadeTimer = 0;   /* 4.2: the settings' volume, and a fade on top of it */
  function musicVolNow() { try { music.volume = Math.max(0, Math.min(1, musicBase * musicFade)); } catch (e) {} }
  function musicFadeTo(v, ms, then) {
    clearInterval(musicFadeTimer);
    const from = musicFade, t0 = performance.now();
    musicFadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / Math.max(1, ms));
      musicFade = from + (v - from) * k; musicVolNow();
      if (k >= 1) { clearInterval(musicFadeTimer); if (then) then(); }
    }, 30);
  }
  const trackBlobs = {};
  function useTrack(t) {
    musicTrack = t;
    if (window.TP_PLATFORM === 'android') {   /* (as blobs there, see above) */
      if (trackBlobs[t]) { music.src = trackBlobs[t]; return true; }
      if (t === 0 && mainBlob) { music.src = trackBlobs[0] = mainBlob; return true; }
      fetch(TRACKS[t].replace(V, '')).then(r => r.blob()).then(b => {
        trackBlobs[t] = URL.createObjectURL(b);
        if (musicTrack === t) { music.src = trackBlobs[t]; if (musicWanted) music.play().then(() => { musicStarted = true; }).catch(() => {}); }
      }).catch(() => {});
      return false;
    }
    music.src = TRACKS[t];
    return true;
  }
  const tvVids = [];   /* 4.0: TaterTV's videos */
  /* 1.0.2: the TV's video players, made ready inside a tap: Safari plays a video with sound only if it was started by a
     tap, and the TV starts its video a frame later. A player that has been started once inside a tap may play later */
  const vidPool = [];
  function vidEl() {   /* (in the page, a dot in the corner nobody sees: an iPad doesn't always draw a video that isn't in it) */
    const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.crossOrigin = 'anonymous'; v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; try { document.body.appendChild(v); } catch (e) {}
    return v;
  }
  function vidPlayer() {
    for (const v of vidPool) if (!v.tpBusy) { v.tpBusy = true; return v; }
    const v = vidEl(); v.tpBusy = true; vidPool.push(v); return v;
  }
  const vidPlay = o => { try { const pr = o.v.play(); return pr || Promise.resolve(); } catch (e) { return Promise.reject(e); } };
  /* (in a tap: every free player is started once, so it may play later; a muted or stuck one gets going, with its sound).
     5.0 (build 88): only as the finger lifts. An iPad doesn't count it coming down, and the one chance was used up on that */
  function vidBless() {
    while (vidPool.length < 2) vidPool.push(vidEl());
    for (const v of vidPool) if (!v.tpBlessed && !v.tpBusy) { v.tpBlessed = true; try { const pr = v.play(); if (pr) pr.catch(e => { if (e && e.name === 'NotAllowedError') v.tpBlessed = false; }); } catch (e) {} }
    for (const o of tvVids) if (o && (o.needSound || (o.want && o.v.paused && !o.v.ended))) {
      o.v.muted = false; vidPlay(o).then(() => { o.needSound = false; }, () => { if (tvVids.includes(o) && o.v.paused) { o.v.muted = true; o.needSound = true; vidPlay(o).catch(() => {}); } });
    }
  }
  /* a video that hasn't got going: ask again, then fetch the whole of it and play that */
  setInterval(() => {
    for (const o of tvVids) {
      if (!o || !o.want || o.v.ended || (o.v.readyState >= 2 && !o.v.paused)) { if (o) o.stuck = 0; continue; }
      o.stuck++;
      if (o.v.paused && o.stuck % 3 === 2) { vidPlay(o).catch(() => { if (o.v.paused && !o.v.muted) { o.v.muted = true; o.needSound = true; vidPlay(o).catch(() => {}); } }); }
      if ((o.stuck === 6 || o.v.error) && !o.whole && o.v.readyState < 2) {
        o.whole = 1;
        fetch(o.url).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(bl => {
          if (!tvVids.includes(o) || o.v.readyState >= 2) return;
          o.blob = URL.createObjectURL(bl.type ? bl : new Blob([bl], { type: 'video/mp4' })); o.v.src = o.blob; vidPlay(o).catch(() => { o.v.muted = true; o.needSound = true; vidPlay(o).catch(() => {}); });
        }).catch(() => {});
      }
    }
  }, 500);
  const tvThumbs = {}; let thumbBusy = 0;   /* 1.0.2: TaterTube's thumbnails: a picture from a second in */
  let tvPicked = null;   /* 4.2: the video chosen in Admin, until it's uploaded */
  const loops = {};
  function ensureAudio() {
    if (actx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination);
    SOUNDS.forEach((n, i) => {
      const data = n && soundData[n];
      if (!data) return;
      actx.decodeAudioData(data.slice(0), buf => { buffers[i] = buf; }, () => {});
    });
  }
  /* iOS: Web Audio follows the silent switch / Silent Mode unless the page asks for media playback,
     which is why the music (an <audio> element) played while the effects stayed quiet */
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
  let musicStarted = false;
  function unlockAudio() {
    ensureAudio();
    if (actx && actx.state !== 'running') {
      try { actx.resume(); } catch (e) {}
      /* a silent buffer started inside the touch is what finally wakes Safari's audio output */
      try { const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0); } catch (e) {}
    }
    unlocked = true;
    if (musicWanted && !musicStarted) music.play().then(() => { musicStarted = true; }).catch(() => {});
  }
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, () => { try { vidBless(); } catch (e) {} }, { passive: true, capture: true });
  /* keep listening: iOS only counts some gestures, and it suspends audio again after backgrounding */
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'keydown'].forEach(ev => window.addEventListener(ev, unlockAudio, { passive: true, capture: true }));

  /* ---------------- wasm instance ---------------- */
  let mem, u8, i32, f32, ex;
  function views() { if (!u8 || u8.buffer !== mem.buffer) { u8 = new Uint8Array(mem.buffer); i32 = new Int32Array(mem.buffer); f32 = new Float32Array(mem.buffer); } }
  const td = new TextDecoder('utf-8'), te = new TextEncoder();
  function str(p) { views(); let e = p; while (u8[e]) e++; return td.decode(u8.subarray(p, e)); }
  function putStr(s) { const b = te.encode(s + '\0'); const p = ex.tp_malloc(b.length); views(); u8.set(b, p); return p; }
  const filePtrs = {};

  const objs = { buf: [null], tex: [null], prog: [null], sh: [null], uni: [null], fb: [null] };
  function add(list, o) { list.push(o); return list.length - 1; }
  const uniCache = new Map();

  const glImports = {
    activeTexture: t => gl.activeTexture(t),
    attachShader: (p, s) => gl.attachShader(objs.prog[p], objs.sh[s]),
    bindAttribLocation: (p, i, n) => gl.bindAttribLocation(objs.prog[p], i, str(n)),
    bindBuffer: (t, b) => gl.bindBuffer(t, objs.buf[b]),
    bindTexture: (t, x) => gl.bindTexture(t, objs.tex[x]),
    blendColor: (r, g, b, a) => gl.blendColor(r, g, b, a),
    blendFunc: (a, b) => gl.blendFunc(a, b),
    blendFuncSeparate: (a, b, c, d) => gl.blendFuncSeparate(a, b, c, d),
    bufferData: (t, size, ptr, usage) => { if (!ptr) gl.bufferData(t, size, usage); else { views(); gl.bufferData(t, u8.subarray(ptr, ptr + size), usage); } },
    bufferSubData: (t, off, size, ptr) => { views(); gl.bufferSubData(t, off, u8.subarray(ptr, ptr + size)); },
    clear: m => gl.clear(m),
    clearColor: (r, g, b, a) => gl.clearColor(r, g, b, a),
    compileShader: s => gl.compileShader(objs.sh[s]),
    createProgram: () => add(objs.prog, gl.createProgram()),
    createShader: t => add(objs.sh, gl.createShader(t)),
    cullFace: m => gl.cullFace(m),
    depthFunc: f => gl.depthFunc(f),
    depthMask: f => gl.depthMask(!!f),
    disable: c => gl.disable(c),
    disableVertexAttribArray: i => gl.disableVertexAttribArray(i),
    drawArrays: (m, f, c) => gl.drawArrays(m, f, c),
    drawElements: (m, c, t, o) => gl.drawElements(m, c, t, o),
    enable: c => gl.enable(c),
    enableVertexAttribArray: i => gl.enableVertexAttribArray(i),
    frontFace: m => gl.frontFace(m),
    genBuffer: () => add(objs.buf, gl.createBuffer()),
    deleteTexture: x => { if (objs.tex[x]) gl.deleteTexture(objs.tex[x]); objs.tex[x] = null; },
    getProgramiv: (p, pn, out) => { views(); i32[out >> 2] = gl.getProgramParameter(objs.prog[p], pn) ? 1 : 0; },
    getShaderiv: (s, pn, out) => { views(); i32[out >> 2] = gl.getShaderParameter(objs.sh[s], pn) ? 1 : 0; },
    getShaderInfoLog: (s, max, lenp, bufp) => { const l = (gl.getShaderInfoLog(objs.sh[s]) || '').slice(0, max - 1); console.warn(l); views(); const b = te.encode(l); u8.set(b, bufp); u8[bufp + b.length] = 0; if (lenp) i32[lenp >> 2] = b.length; },
    getProgramInfoLog: (p, max, lenp, bufp) => { const l = (gl.getProgramInfoLog(objs.prog[p]) || '').slice(0, max - 1); console.warn(l); views(); const b = te.encode(l); u8.set(b, bufp); u8[bufp + b.length] = 0; if (lenp) i32[lenp >> 2] = b.length; },
    getUniformLocation: (p, n) => { const loc = gl.getUniformLocation(objs.prog[p], str(n)); return loc ? add(objs.uni, loc) : -1; },
    linkProgram: p => gl.linkProgram(objs.prog[p]),
    scissor: (x, y, w, h) => gl.scissor(x, y, w, h),
    shaderSource1: (s, p) => gl.shaderSource(objs.sh[s], str(p)),
    uniform1f: (l, x) => { if (l > 0) gl.uniform1f(objs.uni[l], x); },
    uniform1i: (l, x) => { if (l > 0) gl.uniform1i(objs.uni[l], x); },
    uniform2f: (l, x, y) => { if (l > 0) gl.uniform2f(objs.uni[l], x, y); },
    uniform3f: (l, x, y, z) => { if (l > 0) gl.uniform3f(objs.uni[l], x, y, z); },
    uniform4f: (l, x, y, z, w) => { if (l > 0) gl.uniform4f(objs.uni[l], x, y, z, w); },
    uniform3fv: (l, n, p) => { if (l > 0) { views(); gl.uniform3fv(objs.uni[l], f32.subarray(p >> 2, (p >> 2) + 3 * n)); } },
    uniform4fv: (l, n, p) => { if (l > 0) { views(); gl.uniform4fv(objs.uni[l], f32.subarray(p >> 2, (p >> 2) + 4 * n)); } },
    uniformMatrix4fv: (l, n, t, p) => { if (l > 0) { views(); gl.uniformMatrix4fv(objs.uni[l], false, f32.subarray(p >> 2, (p >> 2) + 16 * n)); } },
    useProgram: p => gl.useProgram(objs.prog[p]),
    vertexAttribPointer: (i, s, t, n, st, o) => gl.vertexAttribPointer(i, s, t, !!n, st, o),
    viewport: (x, y, w, h) => gl.viewport(x, y, w, h),
    colorMask: (r, g, b, a) => gl.colorMask(!!r, !!g, !!b, !!a),
    vertexAttrib4f: (i, x, y, z, w) => gl.vertexAttrib4f(i, x, y, z, w),
    genTexture: () => add(objs.tex, gl.createTexture()),
    texImage2D: (t, l, ifmt, w, h, b, fmt, ty, p) => {   /* only ever called to make an empty render target */
      views(); gl.texImage2D(t, l, ifmt, w, h, b, fmt, ty, p ? u8.subarray(p, p + w * h * 4) : null);
    },
    texParameteri: (t, pn, v) => gl.texParameteri(t, pn, v),
    genFramebuffer: () => add(objs.fb, gl.createFramebuffer()),
    bindFramebuffer: (t, f) => gl.bindFramebuffer(t, objs.fb[f] || null),
    genRenderbuffer: () => add(objs.rb = objs.rb || [null], gl.createRenderbuffer()),
    deleteRenderbuffer: x => { if (objs.rb && objs.rb[x]) gl.deleteRenderbuffer(objs.rb[x]); if (objs.rb) objs.rb[x] = null; },
    deleteFramebuffer: x => { if (objs.fb[x]) gl.deleteFramebuffer(objs.fb[x]); objs.fb[x] = null; },
    bindRenderbuffer: (t, r) => gl.bindRenderbuffer(t, objs.rb[r] || null),
    renderbufferStorage: (t, f, w, h) => gl.renderbufferStorage(t, f, w, h),
    framebufferRenderbuffer: (t, a, rt, r) => gl.framebufferRenderbuffer(t, a, rt, objs.rb[r] || null),
    framebufferTexture2D: (t, a, tt, x, l) => gl.framebufferTexture2D(t, a, tt, objs.tex[x], l),
    checkFramebufferStatus: t => gl.checkFramebufferStatus(t),
    getIntegerv: (pn, out) => {
      views();
      if (pn === gl.FRAMEBUFFER_BINDING) { const f = gl.getParameter(pn); i32[out >> 2] = f ? Math.max(0, objs.fb.indexOf(f)) : 0; }
      else if (pn === gl.VIEWPORT) { const v = gl.getParameter(pn); for (let k = 0; k < 4; k++) i32[(out >> 2) + k] = v[k]; }
    },
  };

  /* ---- the text box (names, codes, PINs, messages): a small card in the game's own style ---- */
  const netImages = {};
  let textBox = null;
  function tbStyle() {
    if (!document.getElementById('tp-tb-style')) {
      const st = document.createElement('style'); st.id = 'tp-tb-style';
      st.textContent = `
        @font-face { font-family: "Archivo"; src: url("archivo.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; font-display: swap; }
        #tp-tb { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 18px;
          background: rgba(20,18,16,.32); opacity: 0; transition: opacity .09s ease; font-family: Archivo, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
        #tp-tb.on { opacity: 1; }
        #tp-tb .card { width: min(420px, 100%); background: #fff; color: #26221e; border-radius: 22px; padding: 22px 20px 16px;
          box-shadow: 0 24px 60px rgba(0,0,0,.22); transform: translateY(6px); transition: transform .09s ease; }
        #tp-tb.on .card { transform: none; }
        :root.dark #tp-tb .card { background: #26221e; color: #f1ede7; }
        #tp-tb h3 { margin: 0 0 14px; font-size: 19px; font-weight: 640; letter-spacing: -.01em; }
        #tp-tb input, #tp-tb textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: 18px; padding: 12px 14px; border-radius: 14px;
          border: 1.5px solid #e2ddd6; background: #faf8f5; color: inherit; outline: none; }
        #tp-tb textarea { min-height: 120px; resize: vertical; font-size: 16px; line-height: 1.45; }
        :root.dark #tp-tb input, :root.dark #tp-tb textarea { background: #1b1916; border-color: #4a4139; }
        #tp-tb input:focus, #tp-tb textarea:focus { border-color: #26221e; }
        :root.dark #tp-tb input:focus, :root.dark #tp-tb textarea:focus { border-color: #f1ede7; }
        #tp-tb input.code { text-transform: uppercase; letter-spacing: .32em; text-align: center; font-weight: 700; font-size: 26px; }
        #tp-tb input.pin { letter-spacing: .4em; text-align: center; font-size: 26px; }
        #tp-tb .row { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; }
        #tp-tb button { appearance: none; border: 0; border-radius: 999px; font: inherit; font-size: 16px; font-weight: 620; padding: 11px 20px; cursor: pointer; }
        #tp-tb .ok { background: #26221e; color: #fff; }
        :root.dark #tp-tb .ok { background: #f1ede7; color: #1b1916; }
        #tp-tb .no { background: transparent; color: inherit; opacity: .7; }
        #tp-tb .count { font-size: 12px; opacity: .55; margin-top: 6px; text-align: right; }`;
      document.head.appendChild(st);
    }
  }
  /* ---- the photo pickers (your own potato, the kitchen photo, the admin's popup picture) ----
     The file box stays in the page until it answers (iPhone can lose a detached one). Browsers only open it during
     a tap, and the game answers a tap on its next frame: Chrome allows that, but Safari (and every iPhone/iPad
     browser) doesn't, so there a small card asks for one more tap, which opens the photos right away. */
  const webkitTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  function pickFile(onFile, onNone, video) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = video ? 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v' : 'image/*';
    inp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(inp);
    let answered = false;
    const done = f => { if (answered) return; answered = true; inp.remove(); if (f) onFile(f); else onNone(); };
    inp.addEventListener('change', () => done(inp.files && inp.files[0]));
    inp.addEventListener('cancel', () => done(null));
    const direct = !webkitTouch && !safari && (!navigator.userActivation || navigator.userActivation.isActive);
    if (direct) { inp.click(); return; }
    tbStyle();
    if (textBox) textBox.cancel();
    const wrap = document.createElement('div'); wrap.id = 'tp-tb';
    const card = document.createElement('div'); card.className = 'card';
    const h = document.createElement('h3'); h.textContent = W(video ? 'video' : 'photo');
    const row = document.createElement('div'); row.className = 'row';
    const no = document.createElement('button'); no.className = 'no'; no.textContent = W('cancel');
    const ok = document.createElement('button'); ok.className = 'ok'; ok.textContent = W(video ? 'videos' : 'photos');
    row.append(no, ok); card.append(h, row); wrap.appendChild(card);
    const close = () => { wrap.id = ''; wrap.style.pointerEvents = 'none'; wrap.classList.remove('on'); setTimeout(() => wrap.remove(), 180); };
    no.onclick = () => { close(); done(null); };
    ok.onclick = () => { close(); inp.click(); };   /* this tap opens the photos */
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap) { close(); done(null); } });
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('on'));
  }
  /* a picked photo, shrunk to at most `max` pixels across; bad(): the browser couldn't open it (HEIC on Windows, say) */
  function shrinkPhoto(f, max, quality, good, bad) {
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      good(c, c.toDataURL('image/jpeg', quality));
    };
    im.onerror = () => { URL.revokeObjectURL(url); bad(); };
    im.src = url;
  }
  /* 5.0: Messages' bar: docked at the bottom like a texting app, open for as long as the conversation is. Each message
     sent is answered on the same request (the bar stays); typing tells the game (for "typing..."); kind -1 closes it */
  /* 5.0: photo mode: the picture, with Share (the phone's share sheet, so Photos too), Save and Close */
  let photoReq = null;
  function photoShow(blob, q) {
    const url = URL.createObjectURL(blob), L3 = q.labels;
    const file = (() => { try { return new File([blob], q.name, { type: 'image/png' }); } catch (e) { return null; } })();
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(10,8,6,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;opacity:0;transition:opacity .25s;-webkit-user-select:none;user-select:none';
    const img = document.createElement('img'); img.src = url; img.alt = q.name;
    img.style.cssText = 'max-width:min(92vw,900px);max-height:70vh;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.5);background:#fff;-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
    const btn = (label, primary, fn) => {
      const b = document.createElement('button'); b.textContent = label;
      b.style.cssText = 'font:600 16px system-ui,-apple-system,sans-serif;padding:12px 22px;border-radius:999px;border:0;cursor:pointer;' +
        (primary ? 'background:#C8323A;color:#fff' : 'background:#F4EFE6;color:#221E1A');
      b.onclick = e => { e.stopPropagation(); fn(); }; row.appendChild(b); return b;
    };
    const close = () => { wrap.style.opacity = '0'; setTimeout(() => { wrap.remove(); URL.revokeObjectURL(url); }, 260); };
    const save = () => { const a = document.createElement('a'); a.href = url; a.download = q.name; document.body.appendChild(a); a.click(); a.remove(); };
    if (file && navigator.canShare && navigator.canShare({ files: [file] }))
      btn(L3[0] || 'Share', true, () => { navigator.share({ files: [file] }).catch(() => {}); });
    btn(L3[1] || 'Save', !(file && navigator.canShare && navigator.canShare({ files: [file] })), save);
    btn(L3[2] || 'Close', false, close);
    wrap.onclick = e => { if (e.target === wrap) close(); };
    wrap.append(img, row); document.body.appendChild(wrap);
    requestAnimationFrame(() => { wrap.style.opacity = '1'; });
    window.__tpPhoto = { size: blob.size, name: q.name };   /* (tests) */
  }
  function openChatBar(req, title, maxlen) {
    if (!document.getElementById('tp-chat-style')) {
      const st = document.createElement('style'); st.id = 'tp-chat-style';
      st.textContent = `
        #tp-chat { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: flex; justify-content: center;
          padding: 12px 16px calc(14px + env(safe-area-inset-bottom)); pointer-events: none; --ink: #1f1c19; --soft: #8a8178; --field: #fff; --line: rgba(60,50,40,.16); --page: 255,255,255;
          background: linear-gradient(rgba(var(--page),0), rgba(var(--page),.94) 38%, rgb(var(--page)));
          font-family: Archivo, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
        #tp-chat.dark { --ink: #f2f0ed; --soft: #a39c94; --field: #2a2725; --line: rgba(255,255,255,.13); --page: 27,25,22; }
        #tp-chat .bar { pointer-events: auto; position: relative; width: 100%; max-width: 640px; display: flex; align-items: flex-end; box-sizing: border-box; padding: 6px;
          background: var(--field); border: 1px solid var(--line); border-radius: 28px; box-shadow: 0 1px 0 var(--line), 0 4px 16px rgba(0,0,0,.06); cursor: text; transition: border-color .15s; }
        #tp-chat .bar:focus-within { border-color: rgba(10,132,255,.65); }
        #tp-chat textarea { flex: 1; min-width: 0; resize: none; box-sizing: border-box; margin: 0; height: 44px; min-height: 44px; max-height: 146px; overflow-y: hidden; border: 0; border-radius: 0;
          padding: 10px 8px 10px 16px; font-family: inherit; font-size: 17px; line-height: 24px; outline: none; background: transparent; color: var(--ink); -webkit-appearance: none; appearance: none; }
        #tp-chat textarea::placeholder { color: var(--soft); opacity: 1; }
        #tp-chat .left { flex: none; align-self: center; padding: 0 8px; font-size: 13px; color: var(--soft); font-variant-numeric: tabular-nums; }
        #tp-chat .left:empty { display: none; }
        #tp-chat .left.low { color: #d3352f; }
        #tp-chat button { flex: none; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; padding: 0; border-radius: 22px; border: 0; background: #0a84ff; color: #fff;
          cursor: pointer; transition: background .15s, color .15s, transform .1s; }
        #tp-chat button svg { display: block; width: 22px; height: 22px; }
        #tp-chat button:disabled { background: transparent; color: var(--soft); cursor: default; }
        #tp-chat button:not(:disabled):active { transform: scale(.93); }
        #tp-chat button:focus-visible { outline: 2px solid #0a84ff; outline-offset: 2px; }`;
      document.head.appendChild(st);
    }
    const wrap = document.createElement('div'); wrap.id = 'tp-chat';
    try { if (ex && ex.tp_theme_dark && ex.tp_theme_dark()) wrap.className = 'dark'; } catch (e) {}   /* (the game's own dark mode) */
    const bar = document.createElement('div'); bar.className = 'bar';
    const field = document.createElement('textarea'); field.rows = 1; field.placeholder = title || 'Message'; if (maxlen > 0) field.maxLength = maxlen;
    field.setAttribute('enterkeyhint', 'send'); field.spellcheck = true;
    const send = document.createElement('button'); send.type = 'button'; send.setAttribute('aria-label', 'Send');
    send.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5.5M6 11.2l6-6 6 6"/></svg>';
    const left = document.createElement('div'); left.className = 'left';   /* (near the limit: how many letters are left) */
    bar.addEventListener('pointerdown', e => { if (e.target === bar || e.target === left) { e.preventDefault(); field.focus(); } });
    bar.append(field, left, send); wrap.appendChild(bar); document.body.appendChild(wrap);
    let tall = 0;
    const place = () => {   /* (in line with the conversation above it; the game keeps its last message clear of it) */
      if (closed || !ex || !ex.tp_dm_col) return;
      const x = ex.tp_dm_col(0), w = ex.tp_dm_col(1), over = window.innerWidth < 700 ? 6 : 0;
      if (w > 100) { bar.style.maxWidth = 'none'; bar.style.position = 'absolute'; bar.style.left = (x - over) + 'px'; bar.style.width = (w + 2 * over) + 'px'; bar.style.bottom = getComputedStyle(wrap).paddingBottom; }
      const h = Math.round(bar.getBoundingClientRect().height + parseFloat(getComputedStyle(wrap).paddingBottom) + 12);
      wrap.style.height = h + 'px'; wrap.style.boxSizing = 'border-box';
      if (h !== tall) { tall = h; ex.tp_dm_bar_h(h); }
    };
    const onSize = () => { place(); setTimeout(place, 120); setTimeout(place, 500); };
    window.addEventListener('resize', onSize);
    let closed = false, lastTyped = 0;
    const grow = () => { field.style.height = '44px'; const h = Math.min(146, Math.max(44, field.scrollHeight)); field.style.height = h + 'px'; field.style.overflowY = field.scrollHeight > 146 ? 'auto' : 'hidden';
      send.disabled = !field.value.trim(); const n = maxlen > 0 ? maxlen - field.value.length : 999; left.textContent = n <= 80 ? n : ''; left.classList.toggle('low', n <= 20); place(); };
    const go = () => {
      const t = field.value.trim(); if (!t || !ex) return;
      const b = te.encode(t), p = ex.tp_net_buf(b.length + 1); views(); if (p) u8.set(b, p);
      ex.tp_text_done(req, 1, p ? b.length : 0);
      field.value = ''; grow(); try { field.focus(); } catch (e) {}
    };
    field.addEventListener('input', () => { grow(); const n = Date.now(); if (field.value && n - lastTyped > 1500 && ex && ex.tp_text_typing) { lastTyped = n; ex.tp_text_typing(req); } });
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    send.addEventListener('click', go);
    grow();
    const me = { cancel: () => { if (closed) return; closed = true; window.removeEventListener('resize', onSize); if (textBox === me) textBox = null; wrap.remove(); } };
    textBox = me; onSize();
  }
  function openTextBox(req, kind, title, initial, maxlen) {
    if (textBox) textBox.cancel();
    if (kind === -1) return;              /* 5.0: just close whatever's open (Messages' bar) */
    if (kind === 4) { openChatBar(req, title, maxlen); return; }
    tbStyle();
    const wrap = document.createElement('div'); wrap.id = 'tp-tb';
    const card = document.createElement('div'); card.className = 'card';
    const h = document.createElement('h3'); h.textContent = title;
    const field = document.createElement(kind === 3 ? 'textarea' : 'input');
    field.value = initial || ''; if (maxlen > 0) field.maxLength = maxlen;
    field.autocomplete = 'off'; field.spellcheck = kind === 0 || kind === 3;
    if (kind === 1) { field.className = 'code'; field.autocapitalize = 'characters'; field.inputMode = 'text'; }
    if (kind === 2) { field.className = 'pin'; field.type = 'password'; field.inputMode = 'numeric'; field.autocomplete = 'one-time-code'; }
    const count = document.createElement('div'); count.className = 'count';
    const upd = () => {
      if (kind === 1) { const v = field.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v !== field.value) field.value = v; }
      if (kind === 2) { const v = field.value.replace(/[^0-9]/g, ''); if (v !== field.value) field.value = v; }
      count.textContent = kind === 3 && maxlen > 0 ? field.value.length + ' / ' + maxlen : '';
    };
    field.addEventListener('input', upd); upd();
    const row = document.createElement('div'); row.className = 'row';
    const no = document.createElement('button'); no.className = 'no'; no.textContent = W('cancel');
    const ok = document.createElement('button'); ok.className = 'ok'; ok.textContent = W('ok');
    row.append(no, ok); card.append(h, field, count, row); wrap.appendChild(card);
    let done = false;
    const finish = text => {
      if (done) return;   /* this box only: a fading box never answers for the next one */
      done = true; if (textBox === me) textBox = null;
      wrap.id = ''; wrap.style.pointerEvents = 'none'; wrap.classList.remove('on'); setTimeout(() => wrap.remove(), 180);
      if (!ex) return;
      if (text == null) { ex.tp_text_done(req, 0, 0); return; }
      const b = te.encode(text), p = ex.tp_net_buf(b.length + 1); views(); if (p) u8.set(b, p);
      ex.tp_text_done(req, 1, p ? b.length : 0);
    };
    const me = { cancel: () => finish(null) }; textBox = me;
    no.onclick = () => finish(null);
    ok.onclick = () => finish(field.value.trim());
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap) finish(null); });
    field.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); finish(null); }
      else if (e.key === 'Enter' && (kind !== 3 || e.metaKey || e.ctrlKey)) { e.preventDefault(); finish(field.value.trim()); }
    });
    document.body.appendChild(wrap);
    void wrap.offsetWidth; wrap.classList.add('on');   /* (at once, not on the next frame) */
    try { field.focus(); } catch (e) {}
  }

  /* 4.3: a TV (LG webOS, Samsung Tizen, and the like) or a PlayStation's browser */
  const TV = /Web0S|webOS|Tizen|SMART-TV|SmartTV|NetCast|HbbTV|BRAVIA|VIDAA|PlayStation|AFT[A-Z]|CrKey|Android TV|GoogleTV/i.test(navigator.userAgent || '');
  /* 4.3: a key, as the game knows it. Older TV browsers (LG webOS, Samsung Tizen) and the PlayStation's leave e.key
     empty or "Unidentified", or call OK something else ("Accept", "Select"): the key's code says what it is */
  const KEYMAP = { Escape: 27, Esc: 27, ArrowLeft: 37, Left: 37, ArrowUp: 38, Up: 38, ArrowRight: 39, Right: 39, ArrowDown: 40, Down: 40,
                   Enter: 13, Accept: 13, Select: 13, OK: 13, Ok: 13 };
  function keyOf(e) {
    if (e.key && KEYMAP[e.key]) return KEYMAP[e.key];
    if (e.key && e.key.length === 1) return e.key.charCodeAt(0);
    const c = e.keyCode || e.which || 0;
    if (c === 13 || c === 27 || (c >= 37 && c <= 40)) return c;
    if (c === 29443 || c === 65376) return 13;   /* (some Samsung and other TV remotes' OK) */
    return 0;
  }
  /* 4.0: game controllers (the Gamepad API): the first one connected, every frame, into the game */
  let padWas = false;
  function pollPads() {
    if (!ex || !ex.tp_pad || !navigator.getGamepads) return;
    let gp = null;
    try { for (const g of navigator.getGamepads()) if (g && g.connected) { gp = g; break; } } catch (e) { return; }
    if (!gp) { if (padWas) { ex.tp_pad(0, 0, 0, 0, 0); padWas = false; } return; }
    const P = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const a = gp.axes || [];
    /* 4.3: PlayStation controllers (DualShock 4, DualSense). With the standard layout (Chrome, Safari, Edge) Cross is
       button 0, Circle 1, Square 2, Triangle 3, Share/Create 8, Options 9, the PS button 16, the touchpad 17. Without it
       (Firefox, some older browsers) they come in as Square 0, Cross 1, Circle 2, Triangle 3, Share 8, Options 9, PS 12,
       touchpad 13, the right stick on axes 2 and 5, and the d-pad as a hat on axis 9 */
    const sony = /054c|sony|dualshock|dualsense|wireless controller|playstation/i.test(gp.id || '');
    let B = P, rx = a[2] || 0, ry = a[3] || 0, hat = -1;
    if (gp.mapping !== 'standard' && sony) {
      const M = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];
      B = i => M[i] >= 0 && P(M[i]);
      ry = a[5] || 0;
      if (a.length > 9 && a[9] >= -1.01 && a[9] <= 1.01) hat = Math.round((a[9] + 1) * 3.5);   /* 0 up, 1 up-right, ... 7 up-left */
    }
    let b = 0;
    if (B(0) || B(17)) b |= 1; if (B(1)) b |= 2; if (B(2)) b |= 4; if (B(3)) b |= 8; if (B(4)) b |= 16; if (B(5)) b |= 32;   /* (the touchpad: as Cross) */
    if (B(8)) b |= 64; if (B(9) || B(16)) b |= 128;   /* (the PS button: as Options, pause) */
    if (B(12) || hat === 7 || hat === 0 || hat === 1) b |= 256; if (B(13) || hat === 3 || hat === 4 || hat === 5) b |= 512;
    if (B(14) || hat === 5 || hat === 6 || hat === 7) b |= 1024; if (B(15) || hat === 1 || hat === 2 || hat === 3) b |= 2048;
    ex.tp_pad(a[0] || 0, a[1] || 0, rx, ry, b); padWas = true;
  }
  let cursorKind = -1;
  /* Tater Corner (5.0, build 87): drawn on 432 to 540 lines, like film, so its pictures needn't be 2048 and 4096: smaller ones look
     the same there, and take a third of the graphics memory (it was 800 MB: more than a phone has to give) */
  function tcFit(n, im) {
    if (!/^tc_/.test(n)) return im;
    const mask = /_m\.jpg$/.test(n), hi = quality >= 2, keep = /^tc_(notes|signs|pcolor)/.test(n);
    const max = mask ? (/woods|world/.test(n) ? 1024 : 512) : keep ? 2048 : /^tc_x/.test(n) ? (hi ? 1024 : 512) : hi && /^tc_(life|prep|plight|shell|lanelight)/.test(n) ? 2048 : 1024;
    const w = im.naturalWidth, h = im.naturalHeight, k = max / Math.max(w, h); if (!(k < 1)) return im;
    try { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; } catch (e) { return im; }
  }
  const envImports = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, atan2: Math.atan2, exp: Math.exp, pow: Math.pow, acos: Math.acos, log: Math.log,
    logmsg: p => console.log('[TaterPeeler]', str(p)),
    plat_file: (np, sp) => {
      const n = str(np); let f = filePtrs[n];
      if (!f && files[n] && /^(lang_|font_|credits|changelog|candle|disco|turkey|potato_l1|tc_|tv_|sn_)/.test(n)) {   /* arrived since: copy it in */
        const d = files[n]; const p = ex.tp_malloc(d.length); views(); u8.set(d, p);
        f = filePtrs[n] = { ptr: p, size: d.length };
      }
      views();
      if (!f) { if (/^(lang_|font_|candle|disco|turkey|credits_roll|changelog|potato_l1|tc_|tv_|sn_)/.test(n)) lazyFile(n); if (sp) i32[sp >> 2] = 0; return 0; }
      if (sp) i32[sp >> 2] = f.size;
      return f.ptr;
    },
    plat_texture: (np, wp, hp, flags) => {
      const n = str(np); let im = images[n];
      if (!im && SHARP[n] && images[SHARP[n]]) im = images[SHARP[n]];   /* the sharp one isn't here yet: start on the 1024 */
      if (!im) { if (/^(kitchen_|counter_|potato_mix|font_atlas_|ad\.jpg|leaf|balloon|ta_|tc_|tv_|sn_|fry_tut|share_|map_)/.test(n)) lazyImage(n); return 0; }
      const t = gl.createTexture();
      if (SHARP[n] && !images[n]) sharpWait.push([n, t, flags]);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      const fmt = (flags & 2) ? gl.LUMINANCE : (flags & 8) ? gl.RGBA : gl.RGB;   /* 8: keep its transparency (the leaf) */
      gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, tcFit(n, im));
      const mip = !(flags & 4) && ((flags & 1) || (flags & 2));
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const clamp = (flags & 2) || (flags & 4);   /* 4: a picture of any size (the ad): clamped, so WebGL 1 can draw it */
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      if (extAniso && !(flags & 2)) gl.texParameterf(gl.TEXTURE_2D, extAniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(extAniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      views();
      if (wp) i32[wp >> 2] = im.naturalWidth; if (hp) i32[hp >> 2] = im.naturalHeight;
      return add(objs.tex, t);
    },
    plat_user_photo: (wp, hp) => {
      photoFromStore();
      if (!photoImg) return 0;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photoImg);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      views();
      if (wp) i32[wp >> 2] = photoImg.naturalWidth; if (hp) i32[hp >> 2] = photoImg.naturalHeight;
      return add(objs.tex, t);
    },
    plat_potato_photo: (wp, hp) => {   /* "your own potato": kept like the background photo, under its own key */
      if (!potatoImg && !potatoTried) {
        potatoTried = true;
        let d = null; try { d = localStorage.getItem(POTATO_KEY); } catch (e) {}
        if (d) { const im = new Image(); im.onload = () => { potatoImg = im; }; im.src = d; }
      }
      if (!potatoImg) return 0;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, potatoImg);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      views();
      if (wp) i32[wp >> 2] = potatoImg.naturalWidth; if (hp) i32[hp >> 2] = potatoImg.naturalHeight;
      return add(objs.tex, t);
    },
    plat_pick_potato_photo: () => pickFile(f => shrinkPhoto(f, 1024, 0.85, (c, d) => {
        try { localStorage.setItem(POTATO_KEY, d); } catch (e) { console.warn('[TaterPeeler] potato photo could not be kept for next time'); }
        const im2 = new Image();
        im2.onload = () => { potatoImg = im2; potatoTried = true; ex.tp_potato_photo_ready(1); };
        im2.onerror = () => ex.tp_potato_photo_ready(-1);
        im2.src = d;
      }, () => ex.tp_potato_photo_ready(-1)), () => ex.tp_potato_photo_ready(0)),
    plat_pick_photo: () => pickFile(f => shrinkPhoto(f, 1024, 0.85, (c, d) => {   /* at most 1024 px: plenty behind the board, small enough to keep */
        try { localStorage.setItem(PHOTO_KEY, d); } catch (e) { console.warn('[TaterPeeler] photo could not be kept for next time'); }
        const im2 = new Image();
        im2.onload = () => { photoImg = im2; photoTried = true; ex.tp_photo_ready(1); };
        im2.onerror = () => ex.tp_photo_ready(-1);
        im2.src = d;
      }, () => ex.tp_photo_ready(-1)), () => ex.tp_photo_ready(0)),
    /* ---- online (2.0) ---- */
    plat_http: (req, up, kp, bp) => {
      const url = str(up), key = str(kp), body = str(bp);
      if (key && url.indexOf('/rest/v1/rpc/') > 0) { rpcBase = url.slice(0, url.indexOf('/rest/v1/rpc/') + 13); rpcKey = key; }   /* (for a crash report) */
      const deliver = (status, text) => {
        if (!ex) return;
        const b = te.encode(text || ''), p = ex.tp_net_buf(b.length + 1);
        views(); if (p) u8.set(b, p);
        ex.tp_net_done(req, status, p ? b.length : 0);
      };
      (bp && kp ? fetch(url, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body, cache: 'no-store' })
          : bp ? fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, cache: 'no-store', redirect: 'follow' })   /* no key: the backup route (a relay), sent so it needs no CORS preflight */
          : fetch(url, { cache: 'no-store' }))   /* no body: a plain GET (events.txt) */
        .then(r => r.text().then(t => deliver(r.status, t)))
        .catch(() => deliver(0, ''));
    },
    plat_locale: (op, cap) => {
      const b = te.encode(navigator.language || ''); views();
      const n = Math.min(b.length, cap - 1); u8.set(b.subarray(0, n), op); u8[op + n] = 0;
    },
    plat_utc_offset: () => -new Date().getTimezoneOffset(),
    plat_unix: () => Date.now() / 1000,
    plat_today: () => { const m = /[?&]today=(\d{8})/.exec(location.search); if (m) return +m[1]; const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
    plat_old_web: () => /[?&]oldweb=1/.test(location.search) ? 1 : 0,   /* only old iPads say yes; ?oldweb=1 shows it here */
    plat_random: () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return (Math.random() * 4294967296) >>> 0; } },
    plat_text_input: (req, kind, tp, ip, maxlen) => openTextBox(req, kind, str(tp), str(ip), maxlen),
    plat_image: (kp, dp, wp, hp) => {
      const key = str(kp); let e = netImages[key];
      if (!e) {   /* first ask: start decoding */
        e = netImages[key] = { img: new Image(), ready: false, tex: 0 };
        e.img.onload = () => { e.ready = true; }; e.img.onerror = () => { e.failed = true; };
        e.img.src = str(dp);
      }
      if (!e.ready) return 0;
      if (!e.tex) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, e.img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        e.tex = add(objs.tex, t);
      }
      views();
      if (wp) i32[wp >> 2] = e.img.naturalWidth; if (hp) i32[hp >> 2] = e.img.naturalHeight;
      return e.tex;
    },
    plat_pick_image: req => pickFile(f => shrinkPhoto(f, req >= 1000000 ? 320 : 900, 0.82, (c, d) => {   /* the admin's popup photo (or, 4.0, a small portfolio photo), as a data: URL */
        if (req >= 1000000) { if (d.length > 88000) d = c.toDataURL('image/jpeg', 0.6); if (d.length > 88000) d = c.toDataURL('image/jpeg', 0.4); }
        else if (d.length > 560000) d = c.toDataURL('image/jpeg', 0.6);
        const b = te.encode(d), p = ex.tp_net_buf(b.length + 1); views(); if (p) u8.set(b, p);
        ex.tp_image_picked(req, p ? 1 : 0, p ? b.length : 0);
      }, () => ex.tp_image_picked(req, 0, 0)), () => ex.tp_image_picked(req, 0, 0)),
    /* 4.2: TaterTV's own programs (Admin's TV tab): choose a video, then send it straight into the server's storage */
    plat_pick_video: req => pickFile(f => {
        tvPicked = f;
        const ext = /webm$/i.test(f.type) || /\.webm$/i.test(f.name) ? 1 : /quicktime/i.test(f.type) || /\.mov$/i.test(f.name) ? 2 : 0;
        const answer = secs => {
          const b = te.encode((f.name || 'video').slice(0, 120)), p = ex.tp_net_buf(b.length + 1); views(); if (p) u8.set(b, p);
          ex.tp_video_picked(req, 1, f.size, secs, ext, p ? b.length : 0);
        };
        const v = document.createElement('video'), u = URL.createObjectURL(f);   /* how long it is (0 if the browser can't tell) */
        let told = false; const tell = s => { if (told) return; told = true; URL.revokeObjectURL(u); answer(s); };
        v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = () => tell(isFinite(v.duration) ? Math.round(v.duration) : 0);
        v.onerror = () => tell(0); setTimeout(() => tell(0), 4000);
        v.src = u;
      }, () => ex.tp_video_picked(req, 0, 0, 0, 0, 0), true),
    plat_tv_storage: (req, cmd, up, kp) => {
      const url = str(up), key = str(kp);
      if (!/^https:\/\//.test(url)) { if (req >= 0) ex.tp_tv_stored(req, 0); return; }
      const x = new XMLHttpRequest();
      x.open(cmd === 0 ? 'POST' : 'DELETE', url);
      x.setRequestHeader('apikey', key); x.setRequestHeader('Authorization', 'Bearer ' + key);
      if (cmd === 0) {
        const f = tvPicked; if (!f) { ex.tp_tv_stored(req, 0); return; }
        x.setRequestHeader('Content-Type', f.type || (/\.webm$/i.test(f.name) ? 'video/webm' : /\.mov$/i.test(f.name) ? 'video/quicktime' : 'video/mp4'));
        x.setRequestHeader('x-upsert', 'false'); x.setRequestHeader('cache-control', 'max-age=31536000');
        x.upload.onprogress = e => { if (e.lengthComputable && ex) ex.tp_tv_progress(req, Math.floor(1000 * e.loaded / e.total)); };
        x.onload = () => { if (x.status >= 200 && x.status < 300) tvPicked = null; if (ex) ex.tp_tv_stored(req, x.status); };
        x.onerror = () => { if (ex) ex.tp_tv_stored(req, 0); };
        x.send(f);
      } else { x.onload = x.onerror = () => {}; x.send(); }
    },
    plat_open_url: p => { const u = str(p); if (/^https:\/\//.test(u)) window.open(u, '_blank', 'noopener'); },
    plat_copy_text: p => {   /* 4.0: Share: the link onto the clipboard */
      const t = str(p);
      const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); };
      try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).catch(old); else old(); } catch (e) { old(); }
    },
    /* 4.0: a little text kept apart from the save (before linking to someone else's account) */
    plat_keep: (kp, vp) => { try { const k = 'taterpeeler.keep.' + str(kp), v = str(vp); if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} },
    plat_kept: kp => {
      let v = null; try { v = localStorage.getItem('taterpeeler.keep.' + str(kp)); } catch (e) {}
      if (!v) return 0;
      const b = te.encode(v), p = ex.tp_net_buf(b.length + 1); views(); if (!p) return 0;
      u8.set(b, p); u8[p + b.length] = 0; return p;
    },
    /* 4.0: TaterTV's videos: a <video> each, its picture copied into a texture when it moves on */
    plat_video_open: p => {
      try {
        const v = vidPlayer(), url = str(p);
        v.muted = false; v.src = url;
        const o = { v, url, tex: 0, t: -1, needSound: false, want: true, stuck: 0 }, id = tvVids.length; tvVids.push(o);
        /* (the browser won't play it with sound yet: it plays without, and its sound comes on with the next tap) */
        vidPlay(o).catch(() => { if (tvVids[id] !== o || !o.want) return; v.muted = true; o.needSound = true; vidPlay(o).catch(() => {}); });
        return id;
      } catch (e) { return -1; }
    },
    plat_video_muted: id => { const o = tvVids[id]; return o && o.needSound ? 1 : 0; },
    /* 1.0.2: a video's thumbnail: its picture a second in (made once, two at a time); 0 until it's ready */
    plat_video_thumb: (p, wp, hp) => {
      const url = str(p); let t = tvThumbs[url];
      if (!t) {
        if (/^data\/videos\//.test(url)) {   /* 5.0 (build 88): the game's own come with their pictures */
          t = tvThumbs[url] = { tex: 0, w: 0, h: 0 }; const im = new Image();
          im.onload = () => { try {
            const g = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, g);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); t.tex = add(objs.tex, g); t.w = im.naturalWidth; t.h = im.naturalHeight; } catch (e) {} };
          im.src = url.replace(/\.mp4$/, '.jpg'); return 0;
        }
        if (thumbBusy >= 2) return 0;
        t = tvThumbs[url] = { tex: 0, w: 0, h: 0 }; thumbBusy++;
        const v = vidEl(); v.muted = true;
        let done = false; setTimeout(() => { if (!done) { done = true; thumbBusy--; v.removeAttribute('src'); v.remove(); } }, 15000);   /* (never came: let the next one have its turn) */
        const grab = () => {
          if (done || v.readyState < 2 || !v.videoWidth) return;
          done = true; thumbBusy--;
          try {
            const g = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, g);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
            t.tex = add(objs.tex, g); t.w = v.videoWidth; t.h = v.videoHeight;
          } catch (e) {}
          v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) {} v.remove();
        };
        v.addEventListener('loadedmetadata', () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch (e) {} });
        v.addEventListener('seeked', grab);
        v.addEventListener('error', () => { if (!done) { done = true; thumbBusy--; t.tex = -1; } });
        setTimeout(() => { if (!done) { const pr = v.play(); if (pr) pr.then(() => setTimeout(() => { v.pause(); grab(); }, 250)).catch(() => {}); } }, 700);   /* (a browser that won't seek a video it hasn't played: an iPad) */
        v.src = url;
        return 0;
      }
      if (t.tex <= 0) return 0;
      views(); if (wp) i32[wp >> 2] = t.w; if (hp) i32[hp >> 2] = t.h;
      return t.tex;
    },
    plat_video_ctl: (id, cmd, val) => {
      const o = tvVids[id]; if (!o) return;
      const v = o.v;
      if (cmd === 0) { o.want = true; vidPlay(o).catch(() => {}); }
      else if (cmd === 1) { o.want = false; v.pause(); }
      else if (cmd === 2) { try { v.currentTime = val; } catch (e) {} }
      else if (cmd === 3) v.volume = Math.max(0, Math.min(1, val));
      else if (cmd === 4) { o.want = false; if (o.blob) URL.revokeObjectURL(o.blob); v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) {} v.muted = false; v.tpBusy = false; if (o.tex) { gl.deleteTexture(objs.tex[o.tex]); objs.tex[o.tex] = null; } tvVids[id] = null; }
    },
    plat_video_info: (id, what) => {
      const o = tvVids[id]; if (!o) return 0;
      const v = o.v;
      return what === 0 ? v.currentTime : what === 1 ? (isFinite(v.duration) ? v.duration : 0) : what === 2 ? (v.paused ? 0 : 1) : what === 3 ? (v.ended ? 1 : 0) : (v.readyState >= 2 ? 1 : 0);
    },
    plat_video_frame: (id, wp, hp) => {
      const o = tvVids[id]; if (!o || o.v.readyState < 2 || !o.v.videoWidth) return 0;
      if (!o.tex) {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        o.tex = add(objs.tex, t); o.t = -1;
      }
      if (o.v.currentTime !== o.t) {
        gl.bindTexture(gl.TEXTURE_2D, objs.tex[o.tex]);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o.v); o.t = o.v.currentTime; } catch (e) {}
      }
      views(); if (wp) i32[wp >> 2] = o.v.videoWidth; if (hp) i32[hp >> 2] = o.v.videoHeight;
      return o.tex;
    },
    plat_photo: (fp, lp) => { photoReq = { name: str(fp), labels: str(lp).split('|') }; },   /* 5.0: photo mode (taken once this frame is drawn) */
    plat_save_image: (np, sp) => {   /* 4.0: Share: the QR code, downloaded */
      const a = document.createElement('a'); a.href = 'data/' + str(np); a.download = str(sp);
      document.body.appendChild(a); a.click(); a.remove();
    },
    plat_audio_mode: mix => {   /* Safari 16.4+: "ambient" lets YouTube or Music keep playing alongside the game */
      try { if (navigator.audioSession) navigator.audioSession.type = mix ? 'ambient' : 'auto'; } catch (e) {}
    },
    plat_other_audio: () => 0,
    plat_save: p => { const s = str(p); writeSave(s); document.documentElement.classList.toggle('dark', /dark=1/.test(s)); },
    plat_sound: (id, vol, rate) => {
      if (!actx || !buffers[id] || actx.state !== 'running') return;
      const src = actx.createBufferSource(); src.buffer = buffers[id]; src.playbackRate.value = rate;
      const g = actx.createGain(); g.gain.value = vol; src.connect(g); g.connect(master); src.start();
    },
    plat_loop: (id, vol, rate) => {   /* a looping sound (the fryer); faded rather than cut */
      if (!actx || !buffers[id] || actx.state !== 'running') return;
      let L = loops[id];
      const now = actx.currentTime;
      if (vol <= 0.001) {
        if (L && !L.stopped && !L.stopAt) {
          L.g.gain.setTargetAtTime(0, now, 0.08); L.stopAt = now + 0.6;
          setTimeout(() => { if (L.stopAt && actx.currentTime >= L.stopAt - 0.05) { try { L.src.stop(); } catch (e) {} L.stopped = true; } }, 700);
        }
        return;
      }
      if (!L || L.stopped) {
        const src = actx.createBufferSource(); src.buffer = buffers[id]; src.loop = true;
        const g = actx.createGain(); g.gain.value = 0; src.connect(g); g.connect(master);
        src.start(0, Math.random() * buffers[id].duration);
        L = loops[id] = { src, g, stopped: false, stopAt: 0 };
      }
      L.stopAt = 0;
      L.g.gain.setTargetAtTime(vol, now, 0.05);
      L.src.playbackRate.value = rate;
    },
    plat_download: () => { if (window.TP_DOWNLOAD_PAGE) location.href = window.TP_DOWNLOAD_PAGE; },
    plat_music_volume: v => { musicBase = Math.max(0, Math.min(1, v * 1.1)); musicVolNow(); },
    plat_frame_rate: fps => { minFrameMs = fps >= 60 ? 0 : 1000 / fps - 4; },
    plat_push_state: () => window.TP_PUSH ? window.TP_PUSH.state() : 0,   /* (the website's push.js; the apps have none) */
    plat_push_ask: () => { if (window.TP_PUSH) window.TP_PUSH.ask(); },
    plat_music_track: t => {   /* 0 the game's music, 1 the credits' (from the start), 2 Tater Corner's arrival, 3 its own music, 4..6 its radio (4.2) */
      t = t >= 0 && t < TRACKS.length ? t : 0;
      if (t === musicTrack && t === 0) return;
      const swap = () => {
        music.pause(); musicStarted = false;
        const ready = useTrack(t);
        try { music.currentTime = 0; } catch (e) {}
        const at = musicFrom; musicFrom = -1;
        if (at > 0) {   /* (once it knows how long it is) */
          const go = () => { try { if (isFinite(music.duration) && music.duration > 0) music.currentTime = at * music.duration; } catch (e) {} };
          if (music.readyState >= 1) go(); else music.addEventListener('loadedmetadata', go, { once: true });
        }
        if (ready && musicWanted && unlocked) music.play().then(() => { musicStarted = true; }).catch(() => {});
        musicFadeTo(1, t >= 3 ? 900 : 300);
      };
      /* 4.2: Tater Corner's music and its radio fade out, then the next fades in (the one <audio> element: see above) */
      if (musicStarted && !music.paused && (t >= 3 || musicTrack >= 3)) musicFadeTo(0, 650, swap);
      else { musicFade = t >= 3 ? 0 : 1; musicVolNow(); swap(); }
    },
    plat_music_from: f => { musicFrom = f; },
    plat_buzz: ms => { try { if (navigator.vibrate && unlocked) navigator.vibrate(ms); } catch (e) {} },   /* 4.3 (Android: yes; iPhone's Safari has none) */
    plat_music_time: () => {   /* 4.3: what you're hearing right now (the time the player's at, less how long the sound takes to come out) */
      try {
        if (!musicStarted || music.paused) return -1;
        let lat = actx ? (actx.outputLatency || actx.baseLatency || 0.03) : 0.03;
        lat = Math.max(0, Math.min(0.3, lat));
        return Math.max(0, music.currentTime - lat);
      } catch (e) { return -1; }
    },
    plat_music: on => { musicWanted = !!on; if (on) { if (unlocked) music.play().then(() => { musicStarted = true; }).catch(() => {}); } else { music.pause(); musicStarted = false; } },
    plat_cursor: k => {
      if (k === cursorKind) return; cursorKind = k;
      lockWant = k === 4 && !lastTouch;   /* (a finger never captures the mouse) */   /* 5.0: Tater Corner: the mouse looks around (once you've clicked) */
      if (lockWant && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
      if (!lockWant && document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch (e) {} }
      canvas.style.cursor = k === 1 ? 'pointer' : k === 2 ? 'grabbing' : k === 3 ? 'none' : 'default';
    },
  };

  /* The canvas is sized to exactly the area the game lays itself out in. iPad Safari's 100vh is taller than the
     visible page while its toolbars show, which stretched the picture and made taps land off from where they looked. */
  let viewW = 1, viewH = 1;
/* ?rs=0.75 draws at a fraction of the screen's resolution (for slow devices); the browser scales it up */
const RS_FIXED = (() => { const v = +(new URLSearchParams(location.search).get('rs') || 0); return v >= 0.4 && v <= 1 ? v : 0; })();
  /* otherwise it adapts: if frames come too slowly the game draws at a lower resolution (the browser scales it up),
     and climbs back when there's room. The level a device settles on is remembered for next time. */
  let renderScale = RS_FIXED || (typeof perf.rs === 'number' ? Math.max(0.5, Math.min(1, perf.rs)) : (tinyScreen ? 0.75 : 1));
  let smallView = false;   /* (a Rabbit R1: it keeps the look it has) */
  const perfWin = []; let perfGood = 0, perfSince = 0;
  function perfSample(dt) {
    if (RS_FIXED || minFrameMs > 0 || dt > 250 || document.hidden) return;
    perfWin.push(dt); if (perfWin.length < 90) return;
    const m = perfWin.slice().sort((a, b) => a - b)[45]; perfWin.length = 0;
    if (++perfSince < 2) return;   /* skip the first few seconds (loading, shaders warming up) */
    if (m > 26 && renderScale > 0.5) {
      renderScale = Math.max(0.5, Math.round(renderScale * 0.85 * 100) / 100); perfGood = 0;
      perf.rs = renderScale; savePerf(); resize();
    } else if (m > 26 && renderScale <= 0.5 && quality > 0 && !smallView && perf.q !== quality - 1) {
      perf.q = quality - 1; savePerf();   /* still slow at the lowest resolution: lighter settings from the next visit */
    } else if (m < 15 && renderScale < 1) {
      if (++perfGood >= 3) { renderScale = Math.min(1, Math.round(renderScale * 1.1 * 100) / 100); perfGood = 0; perf.rs = renderScale; savePerf(); resize(); }
    } else perfGood = 0;
  }
  /* the size the game should fill. 4.2: in-app browsers (Instagram's, Facebook's, TikTok's) open the page in a sheet
     that slides up, and can report half the height at first, and then never say when it grows (no resize event):
     the visual viewport is only trusted when it isn't much smaller than the window (a keyboard that's open, while
     typing, is the one time it should be) */
  function viewSize() {
    const vv = window.visualViewport, de = document.documentElement;
    const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    let w = window.innerWidth, h = window.innerHeight;
    if (vv && vv.scale === 1 && (typing || vv.height >= h * 0.8)) { w = vv.width; h = vv.height; }
    if (!typing && de && de.clientHeight > h * 1.2) h = de.clientHeight;   /* (the page itself is taller: believe it) */
    return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
  }
  function resize() {
    const [cw, ch] = viewSize();
    viewW = cw; viewH = ch;
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    /* 5.0 (build 91): a very small screen (a Rabbit R1) never gets fewer dots than it has, or the writing turns to mush. Drawn finer
       than it is instead, while the device keeps up: that's still a fraction of a phone's picture */
    const real = window.devicePixelRatio || 1, dots = cw * ch * real * real, small = dots <= 330000 && !RS_FIXED;
    smallView = small;
    const dpr = small ? real * Math.max(1, Math.min(2, renderScale * 2, Math.sqrt(720000 / dots))) : Math.min(real, 2) * renderScale;
    const w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (ex) ex.tp_resize(w, h, w / cw);
  }

  let lockWant = false, lockAt = 0, lastTouch = false, quietUnlock = false;
  const locked = () => document.pointerLockElement === canvas;
  document.addEventListener('pointerlockchange', () => {   /* (Esc lets go of the mouse: the shift pauses) */
    if (!ex) return;
    try { if (locked()) { lockAt = performance.now(); ex.tp_look(0, 0); } else if (quietUnlock) quietUnlock = false; else if (lockWant) { ex.tp_key(27, 1); ex.tp_key(27, 0); } } catch (e) {}
  });
  /* a finger (or a pen) on the screen: let go of the mouse if it was captured, without pausing. On a touchscreen laptop
     the captured mouse took every finger for itself: you could look around but never walk */
  const finger = e => e.pointerType !== 'mouse';
  function sawPointer(e) {
    const f = finger(e); if (f === lastTouch) return; lastTouch = f;
    if (f) { lockWant = false; if (locked()) { quietUnlock = true; try { document.exitPointerLock(); } catch (_) {} } }
    else if (cursorKind === 4) lockWant = true;
  }
  let early = null, fingerAt = -1e9;
  function hookInput() {
    /* map the touch into the game's own coordinates, whatever size the browser actually shows the canvas at */
    const pos = e => {
      const r = canvas.getBoundingClientRect();
      const sx = r.width > 0 ? viewW / r.width : 1, sy = r.height > 0 ? viewH / r.height : 1;
      return [(e.clientX - r.left) * sx, (e.clientY - r.top) * sy];
    };
    const safeCancel = (pointerId, x, y, button, touch) => {
      if (!ex) return;
      const cx = Math.max(0, Math.min(viewW, x));
      const cy = Math.max(0, Math.min(viewH, y));
      try { ex.tp_pointer(5, pointerId, cx, cy, button, touch); } catch (e) {}
      try { ex.tp_pointer(3, pointerId, cx, cy, button, touch); } catch (e) {}
    };
    /* 5.0 (build 88): fingers numbered 2, 3, 4... for the game, whatever the browser calls them. Safari on an iPad gives them big
       numbers, often below zero, and below zero means "nobody" in the game: you could look around TaterCorner but never walk */
    const fingers = new Map();
    const pid = e => {
      if (e.pointerType === 'mouse') return 1;
      let k = fingers.get(e.pointerId); if (k) return k;
      const used = new Set(fingers.values()); for (k = 2; used.has(k); ) k++;
      if (e.type === 'pointerdown' || e.buttons) { if (fingers.size > 12) fingers.clear(); fingers.set(e.pointerId, k); }
      return k;
    };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); const was = locked(); sawPointer(e);
      if (finger(e)) { fingerAt = performance.now(); if (was) { early = pid(e); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} return; } }   /* (with the mouse captured, a finger's first touch is given at the mouse's old place: wait for where it really is) */
      if (lockWant && e.pointerType === 'mouse' && canvas.requestPointerLock) {
        if (locked()) { ex.tp_key(101, 1); return; }
        try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
      }
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const [x, y] = pos(e);
      if (x < -10 || x > viewW + 10 || y < -10 || y > viewH + 10) {
        safeCancel(pid(e), x, y, e.button === 2 ? 2 : 0, finger(e) ? 1 : 0);
        return;
      }
      ex.tp_pointer(0, pid(e), x, y, e.button === 2 ? 2 : 0, finger(e) ? 1 : 0);
    });
    canvas.addEventListener('pointermove', e => {
      if (locked() && !finger(e)) {   /* (the first moment, and any wild jump, are the browser's, not your hand's) */
        const mx = e.movementX || 0, my = e.movementY || 0;
        if ((mx || my) && performance.now() - lockAt > 120 && Math.abs(mx) < 400 && Math.abs(my) < 400) ex.tp_look(mx, my);
        return;
      }
      if (!finger(e) && performance.now() - fingerAt < 700) return;   /* (the mouse's echo of a finger) */
      const [x, y] = pos(e);
      const touch = finger(e) ? 1 : 0; if (touch) fingerAt = performance.now();
      if (early === pid(e)) { if (locked()) return; early = null; ex.tp_pointer(0, pid(e), x, y, 0, 1); }
      if (x < -10 || x > viewW + 10 || y < -10 || y > viewH + 10) {
        safeCancel(pid(e), x, y, e.buttons ? 0 : 0, touch);
        return;
      }
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      const list = evs && evs.length ? evs : [e];
      for (const ce of list) {
        const [cx, cy] = ce === e ? [x, y] : pos(ce);
        if (cx < -10 || cx > viewW + 10 || cy < -10 || cy > viewH + 10) {
          safeCancel(pid(e), cx, cy, 0, finger(ce) ? 1 : 0);
          return;
        }
        ex.tp_pointer(e.buttons ? 1 : 4, pid(e), cx, cy, 0, finger(ce) ? 1 : 0);
      }
    });
    const up = t => e => { const [x, y] = pos(e); if (finger(e)) fingerAt = performance.now(); if (early === pid(e)) { early = null; if (locked() || t !== 2) return; ex.tp_pointer(0, pid(e), x, y, 0, 1); } if (x < -10 || x > viewW + 10 || y < -10 || y > viewH + 10) { safeCancel(pid(e), x, y, e.button === 2 ? 2 : 0, finger(e) ? 1 : 0); return; } ex.tp_pointer(t, pid(e), x, y, e.button === 2 ? 2 : 0, finger(e) ? 1 : 0); };
    canvas.addEventListener('pointerup', e => { if (locked() && !finger(e)) { ex.tp_key(101, 0); return; } });
    canvas.addEventListener('pointerup', up(2));
    canvas.addEventListener('pointercancel', up(3));
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { fingers.delete(e.pointerId); });
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) { const [x, y] = pos(e); safeCancel(pid(e), x, y, 0, 0); } });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      ex.tp_wheel(e.deltaX * k, e.deltaY * k);
    }, { passive: false });
    window.addEventListener('keydown', e => {
      if (textBox) return;   /* typing in the text box */
      /* 4.0: TV remotes: OK is Enter; their Back button (webOS 461, Tizen 10009, others GoBack) goes back */
      if (e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 461 || e.keyCode === 10009) { e.preventDefault(); ex.tp_back(); return; }
      const k = keyOf(e);
      if (k) { ex.tp_key(k, 1); if ((k >= 37 && k <= 40) || k === 13) e.preventDefault(); }
    });
    window.addEventListener('keyup', e => {   /* 4.0: TaterCorner walks while a key is held */
      if (textBox) return;
      const k = keyOf(e);
      if (k) ex.tp_key(k, 0);
    });
    window.addEventListener('blur', () => { try { ex.tp_key(-1, 0); } catch (e) {} });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { ex.tp_background(); music.pause(); musicStarted = false; }
      else {
        if (gl.isContextLost && gl.isContextLost()) { relaunch(); return; }
        if (musicWanted && unlocked) music.play().then(() => { musicStarted = true; }).catch(() => {});
      }
    });
    /* 3.0: when a device sleeps (a watch, a phone, a TV) the browser can take the graphics away; the picture went grey
       and stayed grey. Now the game starts again where it was as soon as it's back (it saves as you play). */
    let relaunching = false;
    function relaunch() { if (relaunching) return; relaunching = true; try { ex.tp_background(); } catch (e) {} setTimeout(() => location.reload(), 150); }
    /* 5.0 (build 87): and when the browser never gives them back (graphics memory ran out), the screen stayed grey for good:
       now, still gone after a moment with the game on the screen, it starts again by itself */
    let goneT = 0;
    setInterval(() => {
      if (document.hidden || !gl.isContextLost || !gl.isContextLost()) { goneT = 0; return; }
      if (++goneT < 3) return;
      let k = []; try { k = JSON.parse(sessionStorage.getItem('tp.gone') || '[]').filter(t => Date.now() - t < 120000); } catch (e) {}
      if (k.length >= 4) return;   /* (again and again: it isn't us; leave it) */
      k.push(Date.now()); try { sessionStorage.setItem('tp.gone', JSON.stringify(k)); } catch (e) {}
      relaunch();
    }, 500);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { ex.tp_background(); } catch (e2) {} }, false);
    canvas.addEventListener('webglcontextrestored', () => relaunch(), false);
    window.addEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    /* 4.2: in-app browsers that grow without saying so: watch the page's own size, look again now and then for the
       first half a minute, and whenever it comes back or is touched */
    if (window.ResizeObserver) try { new ResizeObserver(() => resize()).observe(document.documentElement); } catch (e) {}
    const sizeOff = () => { const [w, h] = viewSize(); return w !== viewW || h !== viewH; };
    let sizeChecks = 0;
    const sizeWatch = setInterval(() => { if (sizeOff()) resize(); if (++sizeChecks > 120) clearInterval(sizeWatch); }, 250);
    window.addEventListener('pageshow', () => resize());
    window.addEventListener('focus', () => { if (sizeOff()) resize(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && sizeOff()) resize(); });
    canvas.addEventListener('touchstart', () => { if (sizeOff()) resize(); }, { passive: true });
    /* iOS reports the new size a little after it rotates */
    window.addEventListener('orientationchange', () => { resize(); setTimeout(resize, 120); setTimeout(resize, 400); });
    window.addEventListener('blur', () => {
      if (!ex) return;
      try { ex.tp_pointer(5, -1, 0, 0, 0, 0); } catch (_) {}
      try { ex.tp_pointer(3, -1, 0, 0, 0, 0); } catch (_) {}
    });
  }

  /* WebAssembly first; a plain-JavaScript build of the same core covers hosts that block it */
  /* 3.0: a crash inside the game (a WebAssembly trap) used to stop everything: the picture froze half-drawn, and online
     you were dropped from the room. Now every call into the game is caught: that frame (or tap) is skipped and the game
     carries on; the first one is sent to the owner's ideas list as a crash report, and if it keeps happening the page
     reloads (your progress is saved as you play). */
  let crashes = 0, crashRun = 0, crashSent = false, rpcBase = '', rpcKey = '';
  function crashed(name, e) {
    crashes++; crashRun++;
    console.error('[TaterPeeler] crash in ' + name + ': ' + String((e && e.stack) || e));
    if (!crashSent && rpcBase) {
      crashSent = true;
      const st = String((e && e.stack) || e).replace(/https?:\/\/[^\s)]+\//g, '').slice(0, 700);
      const text = '[crash report] 4.0 ' + (window.TP_PLATFORM || 'web') + ' in ' + name + ': ' + String(e && e.message || e).slice(0, 120) + ' | ' + st + ' | ' + navigator.userAgent.slice(0, 120);
      fetch(rpcBase + 'tp_suggest', { method: 'POST', headers: { apikey: rpcKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_device: 'crash-report', p_name: 'Crash report', p_text: text }) }).catch(() => {});
    }
    if (crashRun > 45) {   /* every frame for a while: start fresh */
      crashRun = -1e9;
      try { ex.tp_background && ex.tp_background(1); } catch (e2) {}
      setTimeout(() => location.reload(), 300);
    }
  }
  function guard(raw) {
    const g = {};
    /* 1.0.4 (TaterCorner) / 4.1: a trap skips every function's way out, so the C stack pointer stayed where the trap
       left it: each crash kept a few KB of stack for good, until a later, harmless call ran off the end (an "out of
       bounds" crash in whatever was deepest, like the admin page's JSON). Put it back after any crash */
    const SP = raw.__stack_pointer && typeof raw.__stack_pointer.value === 'number' ? raw.__stack_pointer : null;
    for (const k of Object.keys(raw)) {
      const f = raw[k];
      if (typeof f !== 'function') { g[k] = f; continue; }
      g[k] = k === 'tp_frame'
        ? function () { const sp = SP ? SP.value : 0; try { const r = f.apply(null, arguments); if (crashRun > 0) crashRun--; return r; } catch (e) { if (SP) SP.value = sp; crashed(k, e); return 0; } }
        : function () { const sp = SP ? SP.value : 0; try { return f.apply(null, arguments); } catch (e) { if (SP) SP.value = sp; crashed(k, e); return 0; } };
    }
    return g;
  }
  /* the sharp pictures: re-filled into the same textures the game already holds, between frames */
  const sharpWait = [], sharpReady = [];
  function sharpSwap() {
    const n = sharpReady.shift(), im = images[n];
    const prevUnit = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0);
    const prev = gl.getParameter(gl.TEXTURE_BINDING_2D);
    for (let i = sharpWait.length - 1; i >= 0; i--) {
      if (sharpWait[i][0] !== n) continue;
      const [, t, flags] = sharpWait[i]; sharpWait.splice(i, 1);
      if (gl.isContextLost()) continue;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      if (flags & 1) gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindTexture(gl.TEXTURE_2D, prev); gl.activeTexture(prevUnit);
  }
  function instantiate(bytes, imports) {
    const fallback = err => {
      console.warn('[TaterPeeler] WebAssembly unavailable, using the JavaScript build', err && err.message);
      return new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'taterpeeler.asm.js' + V;
        s.onload = () => { try { res(window.__tpAsmFactory(imports)); } catch (e) { rej(e); } };
        s.onerror = () => rej(new Error('taterpeeler.asm.js'));
        document.head.appendChild(s);
      });
    };
    if (!bytes || typeof WebAssembly === 'undefined' || /nowasm/.test(location.search)) return fallback(new Error('no WebAssembly'));
    try { return WebAssembly.instantiate(bytes, imports).then(r => r.instance.exports, fallback); }
    catch (e) { return fallback(e); }
  }
  const LF = langFiles(LANG);   /* the saved language comes with the rest, so the game starts in it (no harm if it fails) */
  total += LF.files.length + LF.images.length;
  Promise.all([wasmP.catch(() => null), ...FILES.map(loadBin), ...IMAGES.map(loadImg),
               ...LF.files.map(n => loadBin(n).catch(() => tick())), ...LF.images.map(n => loadImg(n).catch(() => tick()))]).then(([wasmBytes]) => {
    if (infoShown) { clearTimeout(infoTimer); infoTimer = 0; info.textContent = W('sstart'); }
    return instantiate(wasmBytes, { env: envImports, gl: glImports });
  }).then(exports => {
    ex = guard(exports); mem = ex.memory;
    for (const n of FILES.concat(LF.files)) {
      const d = files[n]; if (!d) continue;
      const p = ex.tp_malloc(d.length); views(); u8.set(d, p);
      filePtrs[n] = { ptr: p, size: d.length };
    }
    const saveP = putStr(readSave());
    resize();
    ex.tp_init(quality, (extUint ? 1 : 0) | (gl.getExtension('OES_standard_derivatives') ? 2 : 0), saveP);
    if (new URLSearchParams(location.search).get('icon')) ex.tp_set_flags(new URLSearchParams(location.search).get("dbg") ? 31 : 15);   /* staged scene used for the app icon */
    else if (window.TP_DOWNLOAD_PAGE) ex.tp_set_flags(32 | (TV ? 1024 : 0));   /* the website shows a Download button on the menu */
    else if (window.TP_PLATFORM === 'android') ex.tp_set_flags(64 | (TV ? 1024 : 0));   /* the Android app (it says so when online) */
    else if (TV) ex.tp_set_flags(1024);   /* 4.3: a TV or a PlayStation: a tap (OK, in pointer mode) peels */
    /* Android's Back button asks this: 1 = handled, 0 = close the app */
    window.tpBack = () => { if (textBox) { textBox.cancel(); return 1; } return ex.tp_back ? ex.tp_back() : 1; };
    resize();
    hookInput();
    loader.classList.add('gone');
    setTimeout(() => loader.remove(), 600);
    const frame = t => {
      requestAnimationFrame(frame);
      if (t - lastFrameT < minFrameMs) return;
      if (sharpReady.length) sharpSwap();
      perfSample(t - lastFrameT);
      lastFrameT = t; pollPads(); ex.tp_frame(t / 1000);
      if (photoReq) { const q = photoReq; photoReq = null; try { canvas.toBlob(b => { if (b) photoShow(b, q); }, 'image/png'); } catch (e) {} }   /* (right after drawing: the frame is still there) */
    };
    requestAnimationFrame(frame);
    window.__taterpeeler = { exports: ex, crashes: () => crashes };
    setTimeout(tbStyle, 1500);   /* the text box's style and font, ready before it's first needed (it opens faster) */
    /* now the sounds and the music, so they never hold up the start */
    SOUNDS.reduce((p, n) => p.then(() => loadSnd(n)), Promise.resolve());
    /* and the sharp pictures, one after another, swapped in as each arrives */
    Object.keys(SHARP).reduce((p, n) => p.then(() => imgRetry('data/' + n + V, 3).then(im => { images[n] = im; sharpReady.push(n); }).catch(() => {})), new Promise(r => setTimeout(r, 1500)));
    if (window.TP_PLATFORM !== 'android') { music.preload = 'auto'; music.load(); }
  }).catch(err => {
    console.error(err);
    loader.querySelector('.msg').textContent = 'TaterPeeler could not load its files. Reload the page to try again. If this persists try using the web app or website.';
  });
})();
