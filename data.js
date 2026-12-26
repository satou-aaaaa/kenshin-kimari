// 健康診断のきまりの問題を作る（ブラウザと node の両方で使う）。
// 中身は、労働安全衛生法（昭和47年法律第57号）と労働安全衛生規則（昭和47年労働省令第32号）の条文だけ（e-Gov法令検索。2026-12-25 に読んだ）。
// 使う条文：規則 第13条（特定業務）・第43〜45条の2・第47条・第48条・第51〜52条、法 第66条〜第66条の6、令 第22条第3項。
// 1問は、場面から健診の種類（6）を選ぶか、条文の決まり（期間・保存・言葉）の問いに答える。
// ふつう・むずかしいの種類の問題と、やさしいの「基本の3つ」は、正解したら2段目「いつ行う？」（6つ）も選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    law: ["e-Gov法令検索「労働安全衛生規則」（昭和47年労働省令第32号）", "https://laws.e-gov.go.jp/law/347M50002000032"],
    rei: ["e-Gov法令検索「労働安全衛生法施行令」（昭和47年政令第318号）第22条第3項", "https://laws.e-gov.go.jp/law/347CO0000000318"],
  };

  // 1段目の答えになる健診の種類（番号で持つ）
  const TERMS = ["雇入時健診", "定期健診", "特定業務健診", "海外派遣健診", "給食従業員の検便", "歯科医師の健診"];
  const T = Object.fromEntries(TERMS.map((t, i) => [t, i]));

  // 2段目「いつ行う？」の6つ。名前と sub に1段目の答え（健診の種類）の言葉を書かない。種類ごとに1つ
  const GROUPS = {
    g0: { name: "雇い入れるとき", sub: "例：働き始めるときに1回" },
    g1: { name: "1年以内ごとに1回", sub: "例：毎年のくり返し" },
    g2: { name: "配置替えのときと6か月以内ごと", sub: "例：くり返しは半年ごと" },
    g3: { name: "派遣の前と、戻って国内の業務に就くとき", sub: "例：行き帰りの2回" },
    g4: { name: "雇い入れと配置替えのとき", sub: "例：くり返しの決まりは無い" },
    g5: { name: "雇い入れ・配置替え・6か月以内ごと", sub: "例：始めと半年ごと" },
  };
  const GK = Object.keys(GROUPS);
  const GOF = [0, 1, 2, 3, 4, 5]; // 健診の種類の番号 → いつ行うかの番号
  const GWHY = [
    "規則第43条で、常時使用する労働者を雇い入れるときに行います。",
    "規則第44条で、常時使用する労働者に1年以内ごとに1回、定期に行います。",
    "規則第45条で、特定の業務に常時ついている労働者に、配置替えの際と6か月以内ごとに1回行います。",
    "規則第45条の2で、6か月以上の派遣の前と、戻って国内の業務に就かせるときに行います。",
    "規則第47条で、給食の業務の人に、雇い入れの際と配置替えの際に行います。",
    "規則第48条で、歯に有害な業務の人に、雇い入れ・配置替え・6か月以内ごとに行います。",
  ];
  const GSRC = Object.fromEntries(GK.map((g) => [g, g === "g5" ? ["law", "rei"] : ["law"]]));

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // 数の選び肢は「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。2026-12-25 の公開から）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { kihon: "基本の健診", shoku: "職場の健診", ugoku: "派遣・配置", fact: "条文の決まり" };

  // 健診の種類を選ぶ問題の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手 p を必ず入れる。pool：選び肢の候補（番号）
  function distract(R, a, lv, p, pool) {
    const out = [], n = lv === 0 ? 2 : 3;
    if (lv === 2 && p != null) out.push(p);
    for (const i of shuffle(R, pool.filter((x) => x !== a && !out.includes(x)))) { if (out.length >= n) break; out.push(i); }
    return out;
  }
  // 場面の言い回し（種類ごとに3つ）。使う言葉は、種類ごとに決まった手がかり（qa/run.mjs の表）だけ。場面には時期の言葉（半年・1年ごと）を入れない
  const WK = ["従業員", "社員", "スタッフ"];
  const DU = ["夜10時から朝5時までの深夜業を含む仕事", "坑内での仕事", "著しく暑い場所での仕事", "重い荷物を扱う激しい仕事", "強い騒音が出る場所での仕事"];
  const KT = ["社員食堂で調理", "工場の炊事場で給食", "事業所の食堂で調理"];
  const GS = ["塩酸", "硝酸", "硫酸", "亜硫酸", "フッ化水素", "黄りん"];
  const JB = ["事務", "営業", "販売"];
  const SCENE = [
    // 0 雇入時
    [(x) => `これから入社する常時使用の${x.W}に、会社が受けさせる健診`, (x) => `新しく採用した常時使用の${x.W}に、会社が受けさせる健診`, (x) => `入社する${x.W}（常時使用）で、${x.J}の仕事を担当する人に受けさせる健診`],
    // 1 定期
    [(x) => `勤めて${x.n}年になる${x.J}の${x.W}を含む全員に、会社が行う健診`, (x) => `すでに常時働いている${x.J}の${x.W}に、会社が行う健診`, (x) => `${x.J}の仕事をしている常時使用の${x.W}に、会社が行う健診`],
    // 2 特定業務
    [(x) => `${x.D}に常時ついている${x.W}に、その業務の人だけに行う健診`, (x) => `${x.D}に配置された${x.W}が、ほかの人とは別に受ける健診`, (x) => `${x.D}にあたる${x.W}に、ふつうの従業員とは別に行う健診`],
    // 3 海外派遣
    [(x) => `${x.m}か月間、海外の支店に派遣される${x.W}に、受けさせる健診`, (x) => `${x.m}か月間の海外勤務を終えて国内の業務に就く${x.W}に、受けさせる健診`, (x) => `${x.m}か月の海外勤務に出る${x.W}に、受けさせる健診`],
    // 4 検便
    [(x) => `${x.K}の業務をする${x.W}に、検便で行う健診`, (x) => `${x.K}の仕事をする${x.W}に、便の検査で行う健診`, (x) => `${x.K}の係の${x.W}に、検便で確かめる健診`],
    // 5 歯科
    [(x) => `${x.G}のガスが出る場所で常時働く${x.W}に、歯や歯ぐきを診るために行う健診`, (x) => `${x.G}の蒸気を発散する場所の仕事の${x.W}に、歯とその支えを診る歯科医師が行う健診`, (x) => `${x.G}の粉じんが出る場所で働く${x.W}の、歯の健診`],
  ];
  // 場面を作る。呼ぶ回数は種類によらず同じ（乱数 R を8回引く）
  function scene(R, a, fr) {
    const x = { W: WK[ri(R, 0, WK.length - 1)], D: DU[ri(R, 0, DU.length - 1)], K: KT[ri(R, 0, KT.length - 1)], G: GS[ri(R, 0, GS.length - 1)], J: JB[ri(R, 0, JB.length - 1)], n: ri(R, 2, 9), m: ri(R, 6, 24) }, s = ri(R, 0, 2);
    return { q: (fr && a === 1 && s === 0 ? (y) => `勤めて${y.n}年になる${y.J}の${y.W}に、会社が行う健診` : SCENE[a][s])(x), v: `${a}.${s}.${WK.indexOf(x.W)}${DU.indexOf(x.D)}${KT.indexOf(x.K)}${GS.indexOf(x.G)}${JB.indexOf(x.J)}${x.n}.${x.m}` };
  }
  // 健診の種類を選ぶ問題。ans：答えになる種類の候補（番号）、p：答えごとのまぎらわしい相手、pool：選び肢の候補
  function nameQ(col, ans, p, pool) {
    return (R, lv, fr) => {
      const a = ans[ri(R, 0, ans.length - 1)], sc = scene(R, a, fr), ds = distract(R, a, lv, p[a], pool);
      return { type: "act", media: MEDIA[col], q: sc.q, opts: shuffle(R, [a, ...ds]).map((i) => TERMS[i]), ans: TERMS[a], rev: false, v: `${sc.v}:${ds.join(".")}` };
    };
  }
  // 決まりの問題。pick(R)：{ q, ans, ws, v }
  function factQ(pick) {
    return (R, lv, fr) => {
      const x = pick(R, fr), ds = wrongOf(R, x.ans, x.ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: x.q, opts: shuffle(R, [x.ans, ...ds]), ans: x.ans, rev: false, ...(x.why ? { why: x.why } : {}), v: `${x.v}:${ds.map((d) => x.ws.indexOf(d)).join(".")}` };
    };
  }
  // A：健診の種類を答える問題（grp は make で付く）。F：決まりの問題
  const A = (id, lv, col, name, look, key, why, make, src = ["law"]) => ({ id, lv, a: 0, ans: null, grp: lv > 0 || id === "kihon", col, name, look, key, why, src, make });
  const F = (id, lv, name, look, key, why, make) => ({ id, lv, a: -1, ans: null, grp: false, col: "fact", name, look, key, why, src: ["law"], make });
  const NL = "規則では、";

  // 期間の決まり（規則・法の条文から）。数だけを答えにする
  const KIKAN = [
    { q: "健康診断の結果をまとめた個人票は、何年保存する？", ans: "5年", ws: ["1年", "3年", "5年", "7年", "10年"], why: NL + "個人票は、健診の結果から作って5年間保存します（第51条）。" },
    { q: "健診の結果について医師の意見を聴くのは、健診の日から何か月以内？", ans: "3か月", ws: ["1か月", "2か月", "3か月", "6か月", "12か月"], why: NL + "医師の意見は、健診が行われた日から3か月以内に聴きます（第51条の2第1項）。" },
    { q: "常時使用する労働者の定期の健診は、何年以内ごとに1回？", ans: "1年", ws: ["1年", "2年", "3年", "5年", "10年"], why: NL + "常時使用する労働者の定期の健診は、1年以内ごとに1回です（第44条）。" },
    { q: "特定の業務の人の定期の健診は、何か月以内ごとに1回？", ans: "6か月", ws: ["1か月", "3か月", "6か月", "12か月", "24か月"], why: NL + "特定の業務の人の定期の健診は、6か月以内ごとに1回です（第45条）。" },
    { q: "海外派遣の健診が要るのは、何か月以上派遣するとき？", ans: "6か月", ws: ["1か月", "3か月", "6か月", "12か月", "24か月"], why: NL + "6か月以上海外へ派遣するときに、派遣の前の健診が要ります（第45条の2）。" },
    { q: "定期の健診の結果を労働基準監督署へ報告するのは、常時何人以上の事業者？", ans: "50人", ws: ["10人", "30人", "50人", "100人", "300人"], why: NL + "定期の健診を行ったとき、常時50人以上の事業者は監督署へ報告します（第52条）。" },
  ];
  // 期間をくらべる（月に直した長さ）
  const LEN = [["個人票の保存", 60], ["定期の健診の間隔", 12], ["特定業務の健診の間隔", 6], ["医師の意見を聴く期限", 3], ["自ら受けた健診（深夜業）の意見を聴く期限", 2]];
  // 理由に出す短い言い方（選び肢の名前・期間・条文）
  const LENW = [["個人票", "5年保存", "第51条"], ["定期", "1年以内ごと", "第44条"], ["特定業務", "6か月以内ごと", "第45条"], ["意見聴取", "3か月以内", "第51条の2第1項"], ["自ら受けた健診の意見聴取", "2か月以内", "第51条の2第2項"]];

  // 2026-12-28 以降の日（と、日付の無い練習・とことん）から入れる言い直し。過去の日の問題は変えない
  const FRESH = "2026-12-28";
  // 正解の理由（健診の種類を答える問題）：その問いの答えの健診は、だれに・どんなときに行うか、を条文の番号つきで言う（2026-12-26 の遊びの見直しから）
  const ANSWHY = [
    "常時使用する労働者を雇い入れるときの健診なので、雇入時健診です（第43条）。",
    "特別な業務ではない、常時使用する労働者への毎年の健診なので、定期健診です（第44条）。",
    "深夜業・坑内・暑熱・騒音などの業務に常時ついている人への健診なので、特定業務健診です（第45条・第13条第1項第3号）。",
    "6か月以上の海外派遣の前と、戻って国内の業務に就くときの健診なので、海外派遣健診です（第45条の2）。",
    "食堂や炊事場の給食の業務の人に、検便で行う健診なので、検便です（第47条）。",
    "歯に有害なガスなどが出る場所で常時働く人に、歯科医師が行う健診なので、歯科医師の健診です（第48条・令第22条第3項）。",
  ];
  const KINDS = [
    // ---- やさしい ----
    A("kihon", 0, "kihon", "基本の3つ（雇入時・定期・特定業務）", "新入りか、ふつうの人か、特別な業務の人か。", "新しく入る人は雇入時、働いている人は定期、特別な業務は特定業務です。",
      NL + "雇い入れるときは雇入時、働いている常時使用の人には定期、特定の業務の人には特定業務の健診があります。",
      nameQ("kihon", [0, 1, 2], {}, [0, 1, 2])),
    A("haken", 0, "ugoku", "海外・食堂・定期（海外派遣・検便・定期）", "海外へ行くか、食堂か、ふつうの人か。", "海外へ派遣は海外派遣健診、食堂の人は検便、ふつうは定期です。",
      NL + "海外へ長く派遣する人は海外派遣の健診、給食の業務の人は検便、そのほか常時使用の人は定期の健診です。",
      nameQ("ugoku", [3, 4, 1], {}, [3, 4, 1])),
    A("shika", 0, "shoku", "歯・食堂・海外（歯科医師・検便・海外派遣）", "歯を診るか、食堂か、海外か。", "歯に有害な場所は歯科医師の健診、食堂は検便です。",
      NL + "歯に有害なガスなどが出る場所の人には歯科医師の健診、給食の人には検便、海外へ長く派遣する人には海外派遣の健診があります。",
      nameQ("shoku", [5, 4, 3], {}, [5, 4, 3]), ["law", "rei"]),
    // ---- ふつう ----
    A("kihon2", 1, "kihon", "働き始め・ふつう・特別・海外（雇入時・定期・特定業務・海外派遣）", "いつ、どんな人に行うかを見ます。", "入社前は雇入時、ふつうの人は定期、特別な業務は特定業務、海外は派遣の健診です。",
      NL + "雇い入れるときは雇入時、常時使用の人は定期、特定の業務の人は特定業務、海外へ長く派遣する人は海外派遣の健診です。",
      nameQ("kihon", [0, 1, 2, 3], {}, [0, 1, 2, 3, 4])),
    A("shoku2", 1, "shoku", "食堂・歯・特別・ふつう（検便・歯科医師・特定業務・定期）", "どんな職場で働くかを見ます。", "調理は検便、歯に有害な場所は歯科医師、特別な業務は特定業務です。",
      NL + "給食の業務には検便、歯に有害な物が出る場所には歯科医師の健診、特定の業務には特定業務の健診があります。",
      nameQ("shoku", [4, 5, 2, 1], {}, [0, 1, 2, 3, 4, 5]), ["law", "rei"]),
    A("ugoku2", 1, "ugoku", "派遣・食堂・歯（海外派遣・検便・歯科医師）", "海外か、食堂か、歯か。", "海外へ派遣は海外派遣、調理は検便、歯に有害なら歯科医師です。",
      NL + "海外へ長く派遣する人は海外派遣の健診、給食の業務は検便、歯に有害な場所は歯科医師の健診です。",
      nameQ("ugoku", [3, 5, 4], {}, [3, 5, 4, 0, 1, 2]), ["law", "rei"]),
    F("kikan", 1, "期間・年数・人数", "条文の数字を思い出します。", "個人票は5年保存、意見聴取は3か月以内、定期は1年以内ごとです。",
      NL + "個人票は5年保存、意見を聴くのは3か月以内、定期は1年以内ごと、特定業務は6か月以内ごと、報告は常時50人以上です。",
      factQ((R) => { const i = ri(R, 0, KIKAN.length - 1); return { ...KIKAN[i], v: `${i}` }; })),
    // ---- むずかしい ----
    A("teiki", 2, "kihon", "定期か、特定業務か（定期・特定業務・雇入時）", "どんな業務についているかで分かれます。", "ふつうの業務は定期、深夜業や坑内などの特別な業務は特定業務です。",
      NL + "常時使用の人の健診は定期、深夜業を含む業務や坑内の業務などに常時ついている人は特定業務の健診です。",
      nameQ("kihon", [1, 2, 0], { 1: 2, 2: 1, 0: 1 }, [0, 1, 2, 3, 4])),
    A("nyusha", 2, "kihon", "入る前か、働いてからか（雇入時・定期）", "これから入るのか、もう働いているのか。", "これから入る人は雇入時、もう働いている人は定期です。",
      NL + "雇い入れるときには雇入時の健診、そのあと働き続ける人には定期の健診があります。",
      nameQ("kihon", [0, 1], { 0: 1, 1: 0 }, [0, 1, 2, 3, 4])),
    A("haken2", 2, "ugoku", "海外派遣か、特別な業務か（海外派遣・特定業務・雇入時）", "海外へ行くのか、国内の特別な業務か。", "海外へ長く派遣は海外派遣、国内の特別な業務は特定業務です。",
      NL + "海外へ長く派遣する人と戻る人は海外派遣の健診、国内の特別な業務の人は特定業務の健診です。",
      nameQ("ugoku", [3, 2, 0], { 3: 2, 2: 3, 0: 1 }, [0, 1, 2, 3, 4])),
    A("kensa", 2, "shoku", "検便か、歯科医師か（検便・歯科医師・特定業務）", "便の検査か、歯を診るか。", "調理の人は検便、歯に有害な場所は歯科医師の健診です。",
      NL + "給食の業務の人は検便、歯に有害なガスなどの場所の人は歯科医師の健診を受けます。",
      nameQ("shoku", [4, 5], { 4: 5, 5: 4 }, [4, 5, 2, 3, 1]), ["law", "rei"]),
    F("joken", 2, "条文の言葉", "条文の言い回しを思い出します。", "雇入時は「雇い入れるとき」、海外派遣は「6か月以上」です。",
      NL + "雇入時は常時使用する労働者を雇い入れるとき、海外派遣は本邦外の地域に6か月以上派遣するときと書かれています。",
      factQ((R, fr) => {
        const L = [
          { q: "雇入時の健診は、常時使用する労働者を何するときに行う？", ans: "雇い入れる", ws: ["解雇する", "昇進させる", "退職させる", "異動させる"], why: NL + "常時使用する労働者を雇い入れるときに、医師による健診を行います（第43条）。" },
          { q: "定期の健診は、何による健診？", ans: "医師", ws: ["看護師", "保健師", "薬剤師", "栄養士"], why: NL + "定期の健診は、医師による健康診断です（第44条）。歯科の健診だけが歯科医師です。" },
          { q: "歯科の健診は、何による健診？", ans: "歯科医師", ws: ["医師", "看護師", "保健師", "歯科衛生士"], why: NL + "歯に有害なガスなどが出る場所の人の健診は、歯科医師が行います（第48条）。" },
          { q: "給食の業務の人の健診は、何による健診？", ans: "検便", ws: ["視力検査", "心電図", "聴力検査", "血圧の測定"], why: NL + "食堂や炊事場の給食の業務の人には、検便による健診を行います（第47条）。" },
          fr ? { q: "海外へ6か月以上派遣しようとするとき、健診はいつ行う？", ans: "派遣する前", ws: ["派遣して1年後", "帰国して1年後", "派遣して3年後", "退職したあと"], why: NL + "6か月以上派遣しようとするときは、あらかじめ（派遣の前に）健診を行います（第45条の2第1項）。" }
            : { q: "海外派遣の健診は、派遣するときの何に行う？", ans: "あらかじめ", ws: ["1年後", "帰国の1年後", "派遣の3年後", "退職のあと"], why: NL + "6か月以上派遣しようとするときは、あらかじめ健診を行います（第45条の2第1項）。" },
          { q: "給食の業務の人の検便は、雇い入れの際と何の際に行う？", ans: "配置替え", ws: ["退職", "昇給", "出張", "休職"], why: NL + "給食の業務の人の検便は、雇入れの際と配置替えの際に行います（第47条）。" },
        ], i = ri(R, 0, L.length - 1);
        return { ...L[i], v: `${i}` };
      })),
    F("nagasa", 2, "期間をくらべる", "条文の期間をくらべます。", "個人票は5年、定期は1年、特定業務は6か月、意見聴取は3か月です。",
      NL + "個人票は5年保存、定期は1年以内ごと、特定業務は6か月以内ごと、意見を聴くのは3か月以内です。",
      factQ((R) => {
        const ix = pickN(R, [0, 1, 2, 3, 4], 4).sort((a, b) => a - b), s = ri(R, 0, 1), vs = ix.map((i) => LEN[i][1]), t = s === 0 ? Math.max(...vs) : Math.min(...vs), a = LEN[ix[vs.indexOf(t)]][0];
        const w = ri(R, 0, 1); const wy = (i) => `${LENW[i][0]}の${LENW[i][1]}`, ai = ix[vs.indexOf(t)]; return { why: NL + `いちばん${s === 0 ? "長い" : "短い"}のは${wy(ai)}（${LENW[ai][2]}）。ほかは${ix.filter((i) => i !== ai).map(wy).join("・")}。`, q: s === 0 ? ["次のうち、期間がいちばん長いのは？", "次のうち、期間が最も長いのは？"][w] : ["次のうち、期間がいちばん短いのは？", "次のうち、期間が最も短いのは？"][w], ans: a, ws: ix.map((i) => LEN[i][0]).filter((x) => x !== a), v: `${ix.join("")}.${s}.${w}` };
      })),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "gou|2026-12-25:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag)), p = k.make(rng(seedOf(tag)), k.lv, !m || m[1] >= FRESH), grp = k.grp ? GK[GOF[TERMS.indexOf(p.ans)]] : null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, ...p, ...(p.type === "act" ? { why: ANSWHY[TERMS.indexOf(p.ans)] } : {}), grp, gwhy: grp ? GWHY[GK.indexOf(grp)] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 上級の種類は前の日と重ならないよう回して選ぶ（公開の日から。むずかしい6種類から3つ）。今日のむずかしい1問は上級の3種類のほかから選ぶ
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2).filter((x) => !hardWin(date).includes(x)), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardWin(date).map((id, i) => `${id}|${date}:h${i}`); }

  const KKN = { KINDS, BY, GROUPS, GOF, GWHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = KKN; else root.KKN = KKN;
})(typeof self !== "undefined" ? self : this);
