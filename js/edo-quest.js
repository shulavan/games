/* 江戸川クエスト（トップページ・検証用メニューから開きます）ver1.9.0 2027-01-02
   物語『水脈の記憶』を縦書きの小説で読みながら、3Dの街を自由に歩いて目的地を探します。
   ・章の地図は、まず目的地をドローン撮影 → スタート。ナビは方向の矢印だけ（道の線はなし）
   ・町の人（丸顔の絵文字）に話しかけてヒントを集めると、矢印が目的地に近づく
   ・人助けのミニイベント：具合の悪い人を病院へ／困った人の買い物（郵便局・コンビニ・薬局・スーパー）／🤫タダ券 → お店／銭湯で思わぬ情報
   ・双六と同じ施設アイコン。🚏バス（系統）・🚉電車に乗れる。⛴️船着場から水上バス。🚚軽トラ・🚲自転車は占いの日に自動で
   ・縮小マップ（区の形・歩ける範囲・目的地のあたり）。3Dの地図は真上からは映しません
   ・到着後の続きを読み、最後のページで次へ送ると、真ん中のウィンドウで謎解きと結果
   ・認知度・人助け・仲間・手がかりが、最後の区長選の票につながる
   進み具合は端末に保存（edogawa_quest_proto_v1）。 */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const KEY = 'edogawa_quest_proto_v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const R = 6371000, rad = d => d * Math.PI / 180;
  function dist(a, b){ const x = rad(b.lng - a.lng) * Math.cos(rad((a.lat + b.lat) / 2)), y = rad(b.lat - a.lat); return Math.sqrt(x * x + y * y) * R; }
  function bearing(a, b){ const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat)), x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng)); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; }
  function lerp(a, b, t){ return { lat:a.lat + (b.lat - a.lat) * t, lng:a.lng + (b.lng - a.lng) * t }; }
  const AREA_NAME = { north:'北（小岩・篠崎）', center:'中央・東部', south:'南（葛西・西葛西）' };
  const areaOf = p => p.lat > 35.716 ? 'north' : p.lat < 35.672 ? 'south' : 'center';

  // ---------- 場所 ----------
  const P = {
    nishikasaiSta:{ name:'西葛西駅', lat:35.66457, lng:139.85925 },
    yu:{ name:'カラオケ酔処「ゆう」', lat:35.65702, lng:139.86179 },
    gyosen:{ name:'行船公園', lat:35.67111, lng:139.85726 },
    yaoya:{ name:'ヒロシの八百屋（西葛西の商店街）', lat:35.66160, lng:139.86330 },
    tower:{ name:'タワーホール船堀', lat:35.68440, lng:139.86478 },
    boatrace:{ name:'ボートレース江戸川', lat:35.69263, lng:139.86146 },
    kingyo:{ name:'えどがわ金魚公園', lat:35.67718, lng:139.87153 },
    koiwaFlower:{ name:'小岩フラワーロード', lat:35.73127, lng:139.88153 },
    wheel:{ name:'ダイヤと花の大観覧車', lat:35.64398, lng:139.85707 },
    enzo:{ name:'ひらい圓藏亭', lat:35.70327, lng:139.84382 },
    sengen:{ name:'浅間神社（鹿骨・上篠崎）', lat:35.71416, lng:139.90183 },
    shinozakiPony:{ name:'篠崎ポニーランド', lat:35.70608, lng:139.91414 },
    asha:{ name:'アーシャのオフィス（西葛西）', lat:35.66300, lng:139.85700 },
    bunka:{ name:'江戸川区総合文化センター', lat:35.71124, lng:139.86812 },
    hq:{ name:'選対本部（西葛西の空き事務所）', lat:35.65780, lng:139.86080 },
    koiwaSta:{ name:'小岩駅', lat:35.73316, lng:139.88164 },
    funaboriSta:{ name:'船堀駅', lat:35.68383, lng:139.86400 },
    kasaiSta:{ name:'葛西駅', lat:35.663582, lng:139.873137 }
  };
  // 親方の船：江戸川〜旧江戸川（小岩の河川敷 → なぎさ）※ざっくりした水路
  const BOAT_EDOGAWA = [
    { lat:35.7322, lng:139.8935 }, { lat:35.7240, lng:139.9020 }, { lat:35.7150, lng:139.9100 }, { lat:35.7065, lng:139.9165 },
    { lat:35.6960, lng:139.9150 }, { lat:35.6860, lng:139.9080 }, { lat:35.6750, lng:139.9010 }, { lat:35.6640, lng:139.8950 },
    { lat:35.6540, lng:139.8890 }, { lat:35.6455, lng:139.8825 }, { lat:35.6420, lng:139.8760 }
  ];

  // ---------- 章 ----------
  // area：その章の目的地のエリア（謎解きの認知度が上がる） mini：ミニゲーム（練習モード）
  const CH1 = [
    { no:'第一章', title:'西葛西の夜と、消えた水脈の噂', to:P.yu, dir:'西葛西8丁目', intro:'秋の長雨が上がった夜。西葛西駅を降りて、行きつけの『ゆう』へ向かおう。',
      story:['カウンターには、区のハザードマップと、タカババ開発のピカピカのパンフレット。','パンフレットに地図はない。あるのは完成予想図が4枚だけ。アーシャのタブレットには、師匠から届いた昔の江戸川区の空中写真。','ママ「気になるなら、まずは自分の足で歩いてみることね」'],
      quiz:{ q:'予想図の背景に描かれているのは？ 建つ場所を割り出す手がかりになるものを選ぼう', a:['タワーホール船堀・観覧車・荒川の鉄橋・東西線の高架','富士山・東京タワー・海','雲・夕焼け・鳥'], ok:0, ev:'予想図の背景（計画地は昔の水路の上）', exp:'背景の建物の向きと大きさから場所を割り出すと、計画地は昔の水路の上・浸水しやすい土地に重なっていた。' },
      allies:['ヒロシ','アーシャ','ママ'] },
    { no:'第二章', title:'親水公園の記憶 ― 蓋をされた川の呼吸 ―', to:P.gyosen, dir:'行船公園', intro:'週末。親水公園をめぐろう。',
      story:['道のカーブ、周りより低い空き地、「雨水」のマンホール。昔の水路は、街にちゃんと残っている。','公園の外れに『開発調査区域　株式会社タカババ開発』の看板。','低い土地に立つと、子どものころの雨の夜――膝まで来た水と、だれかの大きな手を思い出した。'],
      quiz:{ q:'昔の水路の「名残り」でないものは？', a:['不自然にカーブした道','周りより低い空き地','新しいコンビニの看板'], ok:2, ev:'水路の名残り（調査区域は水が集まる場所）', exp:'道のカーブ・低い土地・「雨水」のマンホールが、昔の水路の名残り。調査区域は水が集まる曲がり角だった。' },
      mini:{ k:'fishing', label:'🎣 行船公園の釣り池' } },
    { no:'第三章', title:'リトルインディアの灯と、師匠からのヒント', to:P.nishikasaiSta, dir:'西葛西駅', intro:'アーシャに案内されて、西葛西駅前のインド人コミュニティへ。',
      story:['立ち退きの通知の差出人は「不動産ダイチ」「コーチ企画」「住環境管理システム」。どれも違う会社だ。','師匠『会社の名前ではなく、会社の"住所"を見てごらん』','束のいちばん下に一枚だけ、『雑貨店 YONE 様』。'],
      quiz:{ q:'3つの会社に共通していたのは？', a:['社長の名前','住所（船堀の同じビル＝タカババ開発の本社）','電話番号'], ok:1, ev:'同じ住所の3社', exp:'名前を変えて別々の会社に見せかけていた。本当の鍵は、船堀にある。' },
      allies:['アーシャ'] },
    { no:'第四章', title:'八百屋の店先と、街の体温', to:P.yaoya, dir:'西葛西の商店街', intro:'ヒロシの八百屋へ。商店街の人たちの声を聞こう（通りの人と話すほど認知度アップ）。',
      story:['「ビルの中の家賃は今の三倍。しかも『早く決めた方だけの特別価格』だとさ」','おばあちゃん「足が悪いから、高いビルだと買い物に来られなくなっちゃうわ……」'],
      quiz:{ q:'商店街の人たちが困っていることは？', a:['家賃が上がる・段差や広い通路で通えなくなる','野菜が高い','駐車場が多すぎる'], ok:0, ev:'商店街の声', exp:'集めた「街の声」は、のちの提案の材料になる。' },
      mini:{ k:'mart', label:'🛒 商店街のお手伝い（Edogawaマート）' } },
    { no:'第五章', title:'『ゆう』の作戦会議 ― タワーホールへの招待状 ―', to:P.yu, dir:'西葛西8丁目', intro:'金曜の夜、『ゆう』で作戦会議。',
      story:['チラシ『ゼロメートルから、空へ。』主催：株式会社タカババ開発　講師：社長 マツモト','ママ「誰かに喧嘩を売りに行く必要はないのよ。分からないことを聞きに行けばいいの」'],
      quiz:{ q:'説明会で最初に聞く質問は？', a:['なぜ昔の川の上ばかりを選んで建てるのか','社長の年収はいくらか','パンフレットの紙はどこで買ったか'], ok:0, ev:'説明会の質問', exp:'「昔の川」→「水の行き場」→「同じ住所」の順に聞くと、会場の空気が変わる。' } },
    { no:'第六章', title:'タワーホール船堀の説明会 ― 想定外の質疑応答 ―', to:P.tower, dir:'船堀', intro:'船堀へ。タワーホール船堀の説明会に向かおう。',
      story:['ヒロシ「なぜ、昔の川の上ばかりを選んで建てるのか！」','アーシャ「名前の違う3つの会社、住所はすべて御社の本社と同じでした」','アキラ「……わたしは、図面を引く人ではなく、この川沿いに暮らす人たちが主役であるべきだと思います」','顧問アライ「次はボートレース江戸川の前で、数字の話をしよう」'],
      quiz:{ q:'マツモトの答え「土地の取得は、それぞれのグループ会社の判断だ」に返すなら？', a:['では、なぜ住所が同じなのですか','それなら仕方ないですね','（だまって座る）'], ok:0, ev:'説明会での指摘', exp:'会場から、パラパラと、しかし確かな拍手が起きた。' },
      mini:{ k:'tower', label:'🏗 増築船堀タワー' } },
    { no:'第七章', title:'舟券の波しぶき ― ボートレース江戸川の推理戦 ―', to:P.boatrace, dir:'ボートレース江戸川', intro:'ボートレース江戸川へ。アライが「数字」を見せてくる。',
      story:['アライのグラフ『ボートレース場周辺の人通り（当社調べ）：ここ半年で大きく減少』','グラフの点は、日付が飛び飛びに十個ほどだけ。売店の壁には潮見表。'],
      quiz:{ q:'グラフの日付を潮見表と天気の記録に当てはめると？', a:['全部、晴れの週末だった','全部、台風・大雨・強い北風・レースのない日だった','全部、祝日だった'], ok:1, ev:'荒れた日だけのグラフ', exp:'都合のいい日だけを選んだ数字だった。ヒロシ「江戸川の水面をなめるなよ！」' },
      mini:{ k:'boat', label:'🚤 ボートレースに挑戦' } },
    { no:'第八章', title:'金魚のふるさと ― 黄金江戸川リュウキンの行方 ―', to:P.kingyo, dir:'金魚のふるさと', intro:'金魚のふるさとへ。養魚場のタクミが待っている。',
      story:['「親魚を相場の何倍もの値段で買いたいって連中が来るんだ。売ったら次の年の子が育てられねえ」','「売っちまったのは、跡継ぎのいない年寄りの養魚場ばかりさ」','置いていった名刺は「不動産ダイチ」。'],
      quiz:{ q:'名刺の「不動産ダイチ」は？', a:['西葛西の立ち退き通知と同じ会社（タカババ開発のグループ）','金魚の専門店','区の窓口'], ok:0, ev:'金魚の親魚の買い集め', exp:'金魚まで使って、土地を手放させようとしていた。' },
      mini:{ k:'kingyo', label:'🏮 金魚すくい' } },
    { no:'第九章', title:'小岩フラワーロードの灯火', to:P.koiwaFlower, dir:'小岩', intro:'北の小岩へ。商店街の会長で船大工の親方に会いに行こう。',
      story:['ショーン「……もしかして、アーシャ？」ヒロシ「な、なんだとー！？ 元カレ！？」','同意書の細かい字に「※新しい建物への入居は、当社が定める審査に通った店舗に限ります」','親方「俺も今からあんたたちに同行する！」――親方の船🛥️に乗れるようになった。'],
      quiz:{ q:'同意書の問題の一行は？', a:['審査に通った店舗に限る（基準は書かれていない）','建物は10階建て','工事は来年から'], ok:0, ev:'同意書の一行', exp:'小さな店や外国人の店が、新しいビルに戻れなくなる仕組みだった。' },
      unlockAfter:'boat', allies:['親方','ショーン'] },
    { no:'第十章', title:'葛西臨海の空 ― 観覧車と、色の消えた地図 ―', to:P.wheel, dir:'葛西臨海公園', boatRoute:BOAT_EDOGAWA, intro:'小岩から南の葛西臨海公園へ。🛥️ボタンで、親方の船で江戸川を下れます。',
      story:['観覧車のてっぺんから見ると、街の中に緑の帯がいくつも。親水公園や緑道――昔の川の跡だ。','ケイコが差し出したタカババ開発のパンフレット『安心の立地です』。'],
      quiz:{ q:'パンフレットの地図と区のハザードマップを比べると？', a:['凡例の色の段階が一段ずつずらされていた','まったく同じだった','パンフレットの方が詳しかった'], ok:0, ev:'色をずらしたパンフレット', exp:'浸水の深い場所が、浅く見えるようにされていた。' },
      mini:{ k:'wheel', label:'🎡 ダイヤと花の大観覧車' }, allies:['ケイコ'] },
    { no:'第十一章', title:'ひらい圓藏亭の一席 ― 笑い声が繋ぐ、区民の心 ―', to:P.enzo, dir:'平井', intro:'平井のひらい圓藏亭へ。親方のマブダチの落語家が高座に上がる。',
      story:['アキバ亭ニシやん「立派な箱ができたって、そこに暮らす人間の笑い声が消えちまったら、そりゃあただの空き箱でさぁ！」','「お後がよろしいようで――元気ーモンキーウッキッキー！」'],
      quiz:{ q:'ニシやんの持ちギャグは？', a:['元気ーモンキーウッキッキー！','ゴリラッパッパー！','パンダコパンダー！'], ok:0, ev:'言葉の力', exp:'客席がそろって「ウッキッキー！」。最終章の演説の力になる。' },
      allies:['アキバ亭ニシやん'] },
    { no:'第十二章', title:'花どころ鹿骨 ― 大幟が立つ日 ―', to:P.sengen, dir:'鹿骨・篠崎', intro:'年の瀬。鹿骨の花農家ミツキを訪ねよう。',
      story:['不動産ダイチの手紙『近く大きな道路が通る計画があります。今なら高く買い取ります』。赤い線の地図、隅に『印 K-0715』。','若い衆「大幟は人の力だけで立てる。一人でも手を離したら、立たないんだよ」'],
      quiz:{ q:'手紙の赤い線（道路の計画）の正体は？', a:['昔の水路の跡＝今の鹿骨親水緑道（区の都市計画に道路はない）','本当の道路の計画','電車の線路'], ok:0, ev:'水路の跡を道路に見せかけた地図', exp:'花農家たちは土地を売らずにまとまった。' },
      allies:['ミツキ'] },
    { no:'第十三章', title:'南北ポニーランドの抗争 ― 蹄が繋ぐ、川の記憶 ―', to:P.shinozakiPony, dir:'篠崎', intro:'篠崎ポニーランドで、北と南の利用者が言い争っている！',
      story:['北のビラ『南のなぎさばかり優遇』、南のビラ『北の篠崎のために南が削られる』。','どちらも同じ紙、同じ誤字（「崎」が「埼」）、隅には『印 K-0715』。'],
      quiz:{ q:'2枚のビラを作ったのは？', a:['不動産ダイチの手紙と同じ印刷所（タカババ開発のグループ）','北の人','南の人'], ok:0, ev:'同じ誤字・同じ番号のビラ', exp:'ヒロシ「篠崎か、なぎさか。天秤にかけること自体が間違ってるんだ！」' } },
    { no:'第十四章', title:'メトロセブンの夢', to:P.yu, dir:'西葛西8丁目', intro:'『ゆう』へ。元・区議のイワサキさんが、メトロセブンの勉強会の資料を置いていった。',
      story:['これまでに聞いた場所を地図に打つと、点は二つの群れに分かれた。昔の水路の上と、環七沿いの駅の候補の周り。','テレビ『春の江戸川区長選挙　タカババ開発のマツモト社長が立候補を表明』','ヒロシ「次の区長選挙、お前さんが出るしかねえんじゃないのか？」'],
      quiz:{ q:'環七沿いの土地を今のうちに買う理由は？', a:['将来の駅ができれば土地の値段が上がるから','景色がいいから','川が近いから'], ok:0, ev:'駅の候補を囲む土地', exp:'まだ決まってもいない駅の周りを、安く買い集めていた。' },
      allies:['イワサキ'] },
    { no:'第十五章', title:'影の仕掛け人', to:P.asha, dir:'西葛西', intro:'アーシャのオフィスに、師匠からビデオ通話。',
      story:['師匠「台風の夜に守った路地は、『ゆう』のある西葛西8丁目の路地なんだよ」','「だから私は、答えを教えなかった。この街の人が、自分で気づくことに意味があった」','アーシャは見つけた手がかりを、出どころを添えてSNSで公開。公開討論会の開催が決まった。'],
      quiz:{ q:'アーシャが手がかりを公開するときに大事にしたことは？', a:['だれでも確かめられるよう出どころを添える','おもしろく盛る','名前を伏せて噂にする'], ok:0, ev:'証拠のアルバム', exp:'同じ資料を見ながら、みんなで話し合えるように。' },
      allies:['師匠'] },
    { no:'第十六章', title:'新庁舎のまわりの未来', to:P.bunka, dir:'中央', intro:'総合文化センターの公開討論会へ。',
      story:['マツモト「駅のまわりも跡地も、民間の力で一気に高層化する」','雑貨店『YONE』を営んでいた女性「どちらが本当なんですか」','マツモト「……あのパンフレットの地図は、我が社が作ったものです」'],
      quiz:{ q:'「安心の立地」に出す証拠は？', a:['葛西臨海公園で見つけた2枚の地図','荒れた日だけのグラフ','同じ住所の3社'], ok:0, ev:'公開討論の決め手', exp:'アキラ「……わたし、区長選に出ます」' },
      mini:{ k:'hide', label:'🕵️ 区長を探せ！（新庁舎）' } },
    { no:'第十七章', title:'提灯の選対本部', to:P.hq, dir:'西葛西', intro:'梅の咲くころ。選対本部へ。',
      story:['供託金・ポスター・ビラ・選挙カー『水脈号』（ヒロシの軽トラ）。','公職選挙法のてびきに、ヒロシの目が点になる。'],
      quiz:{ q:'告示日の前に、してもよいことは？', a:['街の課題や考えを話す（政治活動）','「投票して」と頼む','一軒ずつ家を回ってお願いする'], ok:0, ev:'選挙の決まり', exp:'投票のお願いは告示日から。戸別訪問はずっと禁止。' } },
    { no:'最終章', title:'選挙戦（北の陣）', to:P.koiwaSta, dir:'小岩', camp:true, intro:'告示日。水脈号🚚で北の小岩駅へ。通りの人と話すほど、北の票が増える。', story:['親方、ショーン、篠崎ポニーランドの親子たちが、手作りの旗を振って迎えてくれた。'] },
    { no:'最終章', title:'選挙戦（中央・東部の陣）', to:P.funaboriSta, dir:'船堀', camp:true, intro:'中央・東部の陣、船堀駅へ。', story:['ミツキと大幟の若い衆が、軽トラの荷台を季節の花で飾ってくれた。'] },
    { no:'最終章', title:'選挙戦（南の陣）', to:P.kasaiSta, dir:'葛西', camp:true, intro:'南の陣、葛西駅へ。', story:['「Our Edogawa!」アーシャとショーンが並んでビラを配っている。'] },
    { no:'最終章', title:'マイク納め ― 水脈の記憶、そして新しい朝へ ―', to:P.yu, dir:'西葛西8丁目', camp:true, final:true, intro:'最終日、午後七時過ぎ。物語が始まった『ゆう』の前へ。',
      story:['アキラ「わたし自身の足で、この江戸川区の水脈と、ここに生きる人たちの笑顔を守っていきたいです」','アキバ亭ニシやん「元気ーモンキーウッキッキー！」'] }
  ];
  // ===================== 第二部『水脈（みお）の記憶 第二部 ― 七十万人の四年、そして次の川へ ―』 =====================
  // 小説は data/edogawa2.md。進み方・謎解き・選挙戦（camp）は第一部と同じしくみです
  const P2 = {
    honcho:{ name:'江戸川区役所（本庁舎）', lat:35.70690, lng:139.86830 },
    nanushi:{ name:'一之江名主屋敷', lat:35.698105, lng:139.889923 },
    sensu:{ name:'江戸扇子工房まつ井（北篠崎）', lat:35.719087, lng:139.89493 },
    zoo:{ name:'江戸川区自然動物園（行船公園）', lat:35.671264, lng:139.858203 },
    shinkawa:{ name:'新川さくら館（火の見やぐら）', lat:35.675307, lng:139.869225 },
    dogrun:{ name:'篠崎公園ドッグラン', lat:35.717683, lng:139.899958 },
    kaihin:{ name:'葛西海浜公園 西なぎさ', lat:35.637812, lng:139.856214 },
    metro:{ name:'地下鉄博物館', lat:35.663505, lng:139.874389 },
    zenyoji:{ name:'善養寺（影向の松）', lat:35.727345, lng:139.892853 },
    shobu:{ name:'小岩菖蒲園', lat:35.738345, lng:139.898329 },
    hanabi:{ name:'江戸川河川敷（花火大会）', lat:35.718589, lng:139.90155 },
    fureai:{ name:'旧中川ふれあい橋', lat:35.700705, lng:139.841186 },
    komatsu:{ name:'小松川千本桜', lat:35.698067, lng:139.854098 },
    bonsai:{ name:'春花園BONSAI美術館', lat:35.702837, lng:139.888294 }
  };
  const CH2 = [
    { no:'第一章', title:'本庁舎の迷宮と、百年の図面', to:P2.honcho, dir:'中央一丁目', intro:'区長に就任して最初の春。中央一丁目の本庁舎へ。',
      story:['新庁舎推進課のユースケ「一日でも早く、船堀へ移るべきです」','南棟の地下の書庫から、昭和三十七年の青焼きの図面。斜めに走る一本の水路と、鉛筆の書き込み『水の道、残すこと』――丸で囲んだ「ミ」の字。'],
      quiz:{ q:'図面の水路が流れていた場所は、いまの街のどこに残っていた？', a:['同じ角度で斜めに走る細い路地','区役所の屋上','荒川の堤防の上'], ok:0, ev:'昭和の図面の「水の道」', exp:'川は消えても、道の形が覚えている。' },
      allies:['ユースケ'] },
    { no:'第二章', title:'一之江名主屋敷と、迷い犬の来た日', to:P2.nanushi, dir:'春江町', intro:'初夏の日曜日。春江町の一之江名主屋敷へ。',
      story:['ユースケ「図面には、理由のない線は一本もありませんから」','屋敷林の陰から、首輪のない子犬。アキラの靴紐をくわえて離さない。――ヒロシ「豆みたいにちっこいから、マメだ！」'],
      quiz:{ q:'名主屋敷の堀を歩きながら、ユースケが気づいたことは？', a:['水の通り道を埋めたら、どこかで必ず困る','堀はただの飾り','屋敷林は日よけのためだけ'], ok:0, ev:'水の通り道を残す知恵', exp:'新田を開くことは、水を引くことでもあった。' },
      allies:['マメ'] },
    { no:'第三章', title:'江戸風鈴と江戸扇子、夏の音を繋ぐ手', to:P2.sensu, dir:'北篠崎', intro:'梅雨明けの真夏日。北篠崎の江戸扇子の工房へ。',
      story:['若い扇子職人ユーキ「綺麗だって言われるだけじゃ、工房は続けられないんです」','記念扇を三百本。扇面には白地図と、環七に沿って並ぶ赤い丸が七つ。丸の横に『未来の駅』。'],
      quiz:{ q:'記念扇の赤い丸七つは、何を表していた？', a:['まだどこにも決まっていない「未来の駅」','江戸風鈴の工房','花火の打ち上げ場所'], ok:0, ev:'赤い丸が七つの記念扇', exp:'メトロセブンの駅は、まだ一つも決まっていない。' },
      allies:['ユーキ'] },
    { no:'第四章', title:'浅間神社のぼり祭り、綱を引く手', to:P.sengen, dir:'上篠崎', intro:'七月一日。ミツキとの約束どおり、上篠崎の浅間神社へ。',
      story:['「せーのっ！」何十本もの手で、大幟が夏空へ立ち上がる。','ミツキのチラシ『この辺りに、将来「駅」ができるかもしれません』。地図も会社の名前もない。'],
      quiz:{ q:'ミツキのチラシに、選挙の前のビラと違って無かったものは？', a:['地図と印刷所の番号','電話番号','「駅」という言葉'], ok:0, ev:'地図も番号もないチラシ', exp:'あのときの失敗から、学んだ誰かがいる。' },
      allies:['ミツキ'] },
    { no:'第五章', title:'行船公園の自然動物園と、古い写真', to:P2.zoo, dir:'北葛西', intro:'秋晴れの土曜日。マメの散歩をかねて、行船公園の自然動物園へ。',
      story:['ユーキ「子どものころ、兄貴と母と、しょっちゅう来てたんです」','区の窓口に「駅予定地の近くの土地を売れと言われた」という問い合わせが増えている。'],
      quiz:{ q:'問い合わせが来た場所を地図に落とすと、点はどう並んだ？', a:['環七沿いに、北から南へ','川沿いにだけ','西葛西の駅前にだけ'], ok:0, ev:'環七沿いに並ぶ問い合わせ', exp:'まだ見えない線路の上に並べたように。' } },
    { no:'第六章', title:'新川の火の見やぐらと、塩の道', to:P2.shinkawa, dir:'船堀', intro:'年の瀬。ケイコに誘われて、新川の遊歩道へ。',
      story:['ケイコ「川は、物を運んで、人を運んで、噂も運んだの」','火の見やぐらの上で、地図付きのチラシ。赤い丸が七つ――丸の横に『区の検討資料より』。'],
      quiz:{ q:'チラシに書き加えられていた、うその言葉は？', a:['区の検討資料より','駅前再開発決定','売り切れ御免'], ok:0, ev:'「区の検討資料より」という嘘', exp:'駅の場所を決めた資料など、区のどこにもない。' },
      allies:['ケイコ'] },
    { no:'第七章', title:'篠崎公園ドッグランと、ドッグ・らんらんらん♫', to:P2.dogrun, dir:'上篠崎', intro:'二年目の春。マメを連れて、篠崎公園のドッグランへ。',
      story:['イワサキ「勉強会に妙な人が来る。駅はどこにできそうかって、そればかり聞くんだ」','飼い主「『駅ができるから今のうちに売りませんか』ってチラシ。扇子みたいに、丸が七つ描いてある地図で」'],
      quiz:{ q:'飼い主の言う「丸が七つの地図」。アキラはそれをどこで見た？', a:['北篠崎の扇子の工房（記念扇）','地下鉄博物館','区役所の書庫'], ok:0, ev:'チラシと記念扇は同じ地図', exp:'同じ地図が、扇子とチラシの両方に使われていた。' },
      mini:{ k:'dogrun', label:'🐶 ドッグ・らんらんらん♫' }, unlockDog:true, allies:['イワサキ'] },
    { no:'第八章', title:'葛西海浜公園、干潟が覚えていること', to:P2.kaihin, dir:'臨海町', intro:'二年目の夏。潮の引いた葛西海浜公園の西なぎさへ。',
      story:['師匠『噂の地図は、どこで生まれたか。紙ではなく、上から見てごらん』','空き地を真上から撮った投稿『未来の駅前、今が買いどき』。場所は、あの七つの丸と重なる。','その夜、『ゆう』にも手紙。丸の一つは『ゆう』の真上。ママ「この店はね、売れないの。売っちゃいけない理由があるのよ」'],
      quiz:{ q:'投稿の主について、写真から分かることは？', a:['一度も地上を歩いていない（写真はぜんぶ真上から）','干潟の鳥にくわしい','区役所の職員'], ok:0, ev:'真上からだけの写真', exp:'投稿のいちばん古い日付は、アキラが初めて当選した選挙の一週間後だった。' } },
    { no:'第九章', title:'ボートレース江戸川と、水面の熱狂', to:P.boatrace, dir:'東小松川', intro:'二年目の秋。大きなレースの日のボートレース江戸川へ。',
      story:['マツモト「……アライが、独立した。新しい会社を作って、また土地を集めているらしい」','「あいつは、荒れた日だけを集めた男だ。今度はきっと、都合のいい『線』だけを集めるだろう」'],
      quiz:{ q:'記念扇の注文主「ミオ・プランニング」の代表者は？', a:['アライ','マツモト','イワサキ'], ok:0, ev:'ミオ・プランニング＝アライ', exp:'都合のいい線も、きっとどこかで、現実の流れとぶつかる。' },
      mini:{ k:'boat', label:'🚤 ボートレースに挑戦' }, allies:['マツモト'] },
    { no:'第十章', title:'地下鉄博物館と、南北の夢の続き', to:P2.metro, dir:'東葛西', intro:'二年目の冬。葛西駅の高架下、地下鉄博物館へ。',
      story:['チラシ『メトロセブン、駅予定地はここだ！』――跡地のあたりが、ユースケの検討図とそっくり。','週刊誌『区の内部資料が流出か』。ユースケは自宅待機に。','夜、本庁舎の裏の路地。チラシの水路の線と、目の前の斜めの路地が、ぴたりと重なった。'],
      quiz:{ q:'チラシの地図が、区の中のデータではないと分かった決め手は？', a:['今はない水路の線が描かれていた（昭和の図面が下敷き）','色がきれいだった','区のマークがなかった'], ok:0, ev:'今はない水路が描かれたチラシ', exp:'隅には『印 K-0715』。選挙の前のビラと、同じ番号だった。' } },
    { no:'第十一章', title:'善養寺の影向の松と、小さな印刷所', to:P2.zenyoji, dir:'東小岩', intro:'三年目の春。親方に連れられて、東小岩の善養寺へ。',
      story:['タテノ「Kは小岩のK。0715は、死んだ親父がこの店を開いた日だ」','孫に聞かれた。「じいちゃん、駅、できるの？」――答えられなかった。'],
      quiz:{ q:'チラシの配布先の一覧は、何と同じ順番だった？', a:['選挙の前にタカババ開発が買い集めようとした土地の一覧','電話帳','町内会の名簿'], ok:0, ev:'昔の名簿の使い回し', exp:'タテノ「本当のことを書いた紙なら、いくらでも刷らせてくれ」' },
      allies:['タテノ'] },
    { no:'第十二章', title:'小岩菖蒲園、紫の花と水の記憶', to:P2.shobu, dir:'北小岩', intro:'三年目の初夏。江戸川の河川敷の小岩菖蒲園へ。',
      story:['ユーキの新しい扇子「江戸川の水脈扇」。昔の水路が、藍色の細い線で描かれている。','ユーキ「な、兄貴」――ヒロシと親方「……兄貴！？」'],
      quiz:{ q:'水脈扇の線のもとになった図面を見つけたのは？', a:['兄のユースケ','アライ','マツモト'], ok:0, ev:'水脈扇と兄弟', exp:'ユースケ「仕事に、家族のことは持ち込みたくなかったので」' } },
    { no:'第十三章', title:'江戸川区花火大会、五秒間の千発', to:P2.hanabi, dir:'江戸川河川敷', intro:'三年目の夏。江戸川の河川敷の花火大会へ。',
      story:['ショーン「アーシャ。ぼくと、けっ――」――ドドドドドッ、五秒間で千発。アーシャ「……今、何か言った？」','土手の上の兄弟の、少し後ろ。着物姿のママが、花火ではなく二人の背中を見つめていた。'],
      quiz:{ q:'『ゆう』が年に一度だけ出す貼り紙は？', a:['花火大会の日の臨時休業','カラオケ大会のお知らせ','閉店のお知らせ'], ok:0, ev:'年に一度の臨時休業', exp:'三人で、毎年、店を休んで見ていた花火だった。' } },
    { no:'第十四章', title:'旧中川の防災訓練と、大雨の夜', to:P2.fureai, dir:'平井', intro:'三年目の秋。平井の旧中川の防災訓練へ。',
      story:['その夜、一時間に八十ミリを超える雨。「中央一丁目、本庁舎の裏の路地で冠水！」','水は、昭和の図面の水路と、まったく同じ角度で流れていた。','土嚢で守った家のおばあさん「息子は不動産の仕事で忙しくてねえ」。靴箱の上の写真は、どこかで見た顔。'],
      quiz:{ q:'大雨の夜、水に浸かったのは？', a:['昭和の図面の水路と同じ角度の路地だけ','まわりの広い道路ぜんぶ','区役所の屋上'], ok:0, ev:'水は昔の道を覚えている', exp:'ユースケ「跡地の図面、全部引き直します」' },
      mini:{ k:'canoe', label:'🚣 カヌーの救助訓練' } },
    { no:'第十五章', title:'小松川千本桜の下で交わす約束', to:P2.komatsu, dir:'小松川', intro:'四年目の春。満開の小松川千本桜へ。',
      story:['アライ「大雨の夜、土嚢を積んでくれた区長がいたそうだな。あれは、俺のおふくろの家だ」','アライ「古い図面なら、誰も中身を確かめない。まさか、その一本の線で、足元をすくわれるとはな」','ヒロシ「アキラ、次の区長選、どうするんだ？」'],
      quiz:{ q:'アライが最後まで分からなかったことは？', a:['図面の「水の道、残すこと」を書いたのは誰か','駅の場所','花見の場所'], ok:0, ev:'アライの告白', exp:'アキラ「今度は、現場を歩いてから、地図を描いてください」' } },
    { no:'第十六章', title:'ひらい圓藏亭、「ミ」の字の噺', to:P.enzo, dir:'平井', intro:'四年目の夏。平井のひらい圓藏亭へ。ニシやんの新作落語。',
      story:['ニシやん「ミってのは、ミカンのミだ」「いや、ミスのミだ」','「ミってのはな、名前じゃねえ。この町に住む、まだ生まれてない誰かへの手紙だよ」'],
      quiz:{ q:'ニシやんに噺のネタを教えた人が言った、「ミの字の意味」を知る方法は？', a:['新堀の盆栽を見に行け','船堀のタワーに上れ','区役所の書庫を探せ'], ok:0, ev:'ミの字の噺', exp:'肝心なことを、最後まで言わない人。この街には、一人しかいない。' },
      allies:['アキバ亭ニシやん'] },
    { no:'第十七章', title:'春花園BONSAI美術館、百年の時間', to:P2.bonsai, dir:'新堀', intro:'任期満了を目前にした秋。新堀の春花園BONSAI美術館へ。',
      story:['ヨネクラ「盆栽はな、一代では完成しないんだよ」','「これは、私の師匠の字だ」'],
      quiz:{ q:'図面の「ミ」の字の、本当の意味は？', a:['水脈（みお）のミ','ミツキのミ','ミオ・プランニングのミ'], ok:0, ev:'水脈のミ', exp:'「自分がいなくなっても、水の道のほうが残ればいい」' },
      allies:['ヨネクラ'] },
    { no:'最終章', title:'二度目の選挙（北の陣）', to:P.koiwaSta, dir:'小岩', camp:true, intro:'区長選挙の告示日。ヒロシの軽トラで北の小岩駅へ。', story:['親方とショーンが、小岩の印刷所で刷った「正直な地図」を配っている。'] },
    { no:'最終章', title:'二度目の選挙（中央・東部の陣）', to:P.funaboriSta, dir:'船堀', camp:true, intro:'中央・東部の陣、船堀駅へ。', story:['対立候補ニーヅマのビラには、あの七つの赤い丸。','船堀駅前でアライがマイクを握った。「……その地図を作ったのは、俺です。丸は、全部うそです」'] },
    { no:'最終章', title:'二度目の選挙（南の陣）', to:P.kasaiSta, dir:'葛西', camp:true, intro:'南の陣、葛西駅へ。', story:['アーシャとケイコが、干潟の写真を見せながら話している。'] },
    { no:'最終章', title:'投開票の夜 ― 水脈の答え合わせ ―', to:P.hq, dir:'西葛西', camp:true, final:true, intro:'投開票の夜。西葛西の小さな事務所へ。',
      story:['アキラ「駅の場所は、まだ決まっていません。決まっていないことを、決まっていないと、正直にお伝えします」'] }
  ];
  const CUT1 = { '第一章':3, '第二章':1, '第三章':1, '第四章':1, '第五章':1, '第六章':1, '第七章':1, '第八章':2, '第九章':2, '第十章':2, '第十一章':2, '第十二章':3, '第十三章':3, '第十四章':1, '第十五章':1, '第十六章':3, '第十七章':2, '最終章':2 };
  const CUT2 = { '第一章':3, '第二章':2, '第三章':1, '第四章':2, '第五章':2, '第六章':2, '第七章':2, '第八章':2, '第九章':2, '第十章':2, '第十一章':2, '第十二章':2, '第十三章':3, '第十四章':2, '第十五章':2, '第十六章':2, '第十七章':2, '最終章':3 };
  // 第二部の挿絵（img/quest/p2-◯◯.svg）
  const CH_ART2 = { 第一章:['p2-honcho', '50% 60%'], 第二章:['p2-nanushi', '50% 45%'], 第三章:['p2-fuurin', '50% 60%'], 第四章:['ch-nobori', '50% 45%'], 第五章:['p2-zoo', '50% 70%'], 第六章:['p2-shinkawa', '50% 35%'],
    第七章:['p2-dogrun', '50% 60%'], 第八章:['p2-kaihin', '50% 45%'], 第九章:['ch-boat', '50% 18%'], 第十章:['p2-metro', '50% 40%'], 第十一章:['p2-zenyoji', '50% 45%'], 第十二章:['p2-shobu', '50% 45%'], 第十三章:['p2-hanabi', '50% 35%'],
    第十四章:['p2-rain', '50% 45%'], 第十五章:['p2-sakura', '50% 40%'], 第十六章:['ch-enzo', '50% 48%'], 第十七章:['p2-bonsai', '50% 45%'], 最終章:['ch-speech', '50% 45%'], エピローグ:['ch-yuin', '50% 35%'] };
  let CH = CH1, CUT = CUT1, PART = 1;

  // ---------- 通りの人との会話 ----------
  const PEOPLE = ['👵','👴','🧑‍🦱','👩','👨‍🍳','🧑‍💼','👩‍👧','🧒','👷','🧑‍🎓','👩‍🦳','🧔','👨‍👩‍👦','🧑‍🔧','💁‍♀️'];
  const TALK = {
    any:[
      { s:'最近、駅前に高いマンションの話が多いわね。どう思う？', c:[['まずは、ここに暮らす人の声を聞きたいです',3,'あら、話を聞いてくれる人は珍しいわね'],['便利になるならいいですね',1,'そうねえ……'],['（会釈して通りすぎる）',0,'……']] },
      { s:'大雨のとき、うちの前の道はすぐ水がたまるんだよ', c:[['昔は水路だった場所かもしれません。一緒に地図を見てみませんか',3,'へえ、そんなこと考えたこともなかった'],['大変ですね',1,'まあね'],['気のせいですよ',0,'そうかなあ……']] },
      { s:'子どもが遊べる公園が、もっとあればいいのに', c:[['親水公園や緑道、守っていきたいですね',3,'ほんとそれ！'],['区に言ってみたら？',1,'言っても変わらないのよね'],['（スマホを見る）',0,'……']] },
      { s:'外国の人も増えたけど、ちゃんと話したことはないなあ', c:[['西葛西のカレー屋さん、今度一緒に行きませんか',3,'いいね、行ってみようかな'],['そうですね',1,'うん'],['関係ないですよ',0,'そうか……']] },
      { s:'選挙なんて、だれがやっても同じでしょ？', c:[['同じにしないために、まず街を歩いて話を聞いています',3,'……ちょっと見直したよ'],['そうかもしれませんね',0,'でしょ'],['いつか分かりますよ',1,'ふうん']] },
      { s:'この商店街、昔はもっとにぎやかだったんだよ', c:[['昔の話、もっと聞かせてください',3,'おっ、聞いてくれるかい！'],['今も素敵ですよ',2,'うれしいねえ'],['時代ですね',0,'まあな']] }
    ],
    north:[
      { s:'小岩のフラワーロード、花がきれいでしょ', c:[['季節の花が迎えてくれて、歩くのが楽しいです',3,'そうでしょう！'],['ちょっと遠いですね',0,'あら'],['はい',1,'うふふ']] },
      { s:'篠崎ポニーランドに、孫を連れていくのが楽しみでね', c:[['北の篠崎も南のなぎさも、どちらも大切ですよね',3,'そうなのよ！'],['いいですね',1,'でしょう'],['馬はちょっと苦手で',0,'あらそう']] }
    ],
    center:[
      { s:'新しい庁舎が船堀にできるんだってね', c:[['だれもが集まれて、災害のときに命を守る場所になってほしいです',3,'それはいい考えだ'],['便利になりますね',1,'そうだね'],['興味ないです',0,'そうか']] },
      { s:'鹿骨の花、見たことある？ 春は鹿骨の花からはじまるんだよ', c:[['ぜひ春に見に行きたいです',3,'待ってるよ！'],['花はよく分からなくて',0,'もったいない'],['きれいですよね',2,'うん']] }
    ],
    south:[
      { s:'葛西臨海公園の観覧車、乗ったことある？', c:[['上から見ると、街が水に囲まれているのがよく分かりました',3,'そうなんだよ、それがこの街なんだ'],['高いところは苦手で',1,'あはは'],['ないです',0,'一度乗ってみなよ']] },
      { s:'西葛西には、いろんな国の人が住んでるのよ', c:[['いろんな人がいるのが、この街の良さだと思います',3,'ほんとね'],['そうなんですね',1,'ええ'],['ちょっと不安です',0,'そう……']] }
    ]
  };


  // ---------- 主人公の名前（ニックネーム。なければアキラ） ----------
  function heroName(){
    try{ const p = app.getUserProfile && app.getUserProfile(); const n = String((p && p.nickname) || '').trim(); if(n) return n.slice(0, 8); }catch(e){}
    return 'アキラ';
  }
  const nm = t => String(t == null ? '' : t).split('アキラ').join(heroName());

  // ---------- 小説（data/edogawa.md）を章ごとに ----------
  let NOVEL = null, NOVEL_P = null;
  function parseNovel(md){
    const secs = {}; let key = null;
    String(md).replace(/\r\n/g, '\n').split('\n').forEach(raw => {
      const line = raw.trim();
      const h = /^##\s+(.+)$/.exec(line);
      if(h && !/^###/.test(line)){
        const m = /^(第[一二三四五六七八九十]+章|最終章|エピローグ)/.exec(h[1]);
        key = m ? m[1] : null;
        if(key){ secs[key] = [{ tag:'h2', text:h[1].trim() }]; }
        return;
      }
      if(!key || !line || line === '---' || line === '***' || line[0] === '>' || line[0] === '|') return;
      if(line.startsWith('### ')) secs[key].push({ tag:'h3', text:line.slice(4).trim() });
      else if(/^[-*] /.test(line)) secs[key].push({ tag:'p', text:'・' + line.slice(2).trim() });
      else secs[key].push({ tag:'p', text:line, indent:!/^[「『（(【［\[“‘―…・　*]/.test(line) });
    });
    return secs;
  }
  function loadNovel(){
    if(NOVEL_P) return NOVEL_P;
    const f = PART === 2 ? 'edogawa2.md' : 'edogawa.md', urls = ['../data/' + f, 'https://shulavan.github.io/data/' + f];
    NOVEL_P = (async () => {
      for(const u of urls){
        try{
          const r = await Promise.race([ fetch(u, { cache:'no-cache' }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 8000)) ]);
          if(r && r.ok){ const t = await r.text(); const s = parseNovel(t); if(Object.keys(s).length >= 5){ NOVEL = s; return NOVEL; } }
        }catch(e){}
      }
      NOVEL = {}; return NOVEL;
    })();
    return NOVEL_P;
  }
  // 章の本文を、①地域の説明 ②出発までの書き出し ③着いてからの続き に分けます
  // CUT：書き出し（出発まで）の段落の数。目的地の名前が出てくるところまで
  function chapterParts(c){
    const key = c.camp ? '最終章' : c.no;
    const sec = NOVEL && NOVEL[key];
    if(!sec || sec.length < 3){
      return { region:null, a:[{ tag:'p', text:c.intro, indent:true }], b:c.story.map(t => ({ tag:'p', text:t, indent:!/^[「『（]/.test(t) })) };
    }
    let body = sec.slice(1), region = null;
    if(body[0] && /^【/.test(body[0].text)){
      const m = /^【([^】]+)】(.*)$/.exec(body[0].text);
      region = m ? { name:m[1], text:m[2].trim() } : { name:'', text:body[0].text };
      body = body.slice(1);
    }
    let cut = CUT[key] || 1, n = 0, i = 0;
    for(; i < body.length && n < cut; i++){ if(body[i].tag === 'p') n++; else if(body[i].tag === 'h3') break; }
    return { region, a:body.slice(0, i), b:body.slice(i) };
  }
  // 章の題を、扉のページの行に（「、」のあと・「―」の副題で改行）
  function titleLines(t){
    const out = [];
    String(t).replace(/\s*―\s*(.+?)\s*―\s*$/, (m, sub) => { t = t.slice(0, t.length - m.length); out.sub = '― ' + sub + ' ―'; return ''; });
    String(t).split(/(?<=、)/).forEach(x => { if(x.trim()) out.push(x.trim()); });
    if(out.sub) out.push(out.sub);
    return out;
  }

  // ---------- 小説の画面（扉は横書き・本文は縦書き〈ルビ・太字〉・謎解きは横書き） ----------
  const toFull = s => s.replace(/[!-~]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xFEE0)).replace(/ /g, '　');
  const RUBY = /^([一-龠々〆ヶ]+)[（(]([ぁ-んァ-ヶー・]+)[）)]/;
  function atoms(text, full){
    const out = []; let bold = false, i = 0; const s = nm(text);
    while(i < s.length){
      if(s.startsWith('**', i)){ bold = !bold; i += 2; continue; }
      const m = RUBY.exec(s.slice(i));
      if(m){ out.push({ h:'<ruby>' + esc(m[1]) + '<rt>' + esc(m[2]) + '</rt></ruby>', b:bold }); i += m[0].length; continue; }
      const cp = s.codePointAt(i), ch = String.fromCodePoint(cp);
      if(full !== false && /[-‐−－]/.test(ch) && /[0-9A-Za-z０-９Ａ-Ｚａ-ｚ]/.test(s[i - 1] || '')){ out.push({ h:'<span class="sw">－</span>', b:bold }); i += ch.length; continue; }   // 「K-0715」の「-」は縦書きで縦の線に
      out.push({ h:esc(full === false ? ch : toFull(ch)), b:bold }); i += ch.length;
    }
    return out;
  }
  const NO_HEAD = /^[、。，．,.・：；？！?!ー－〜～」』）)】〕〉》ゝゞ々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ…‥]/;
  const NO_TAIL = /^[「『（(【〔〈《]/;
  const atomCh = x => x ? String(x.h).replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '&') : '';
  function atomsHtml(a){ let h = '', b = false; a.forEach(x => { if(x.b !== b){ h += x.b ? '<strong>' : '</strong>'; b = x.b; } h += x.h; }); if(b) h += '</strong>'; return h; }
  const blockHtml = (blk, a, cont) => '<' + blk.tag + (blk.indent && !cont ? ' class="ind"' : '') + '>' + atomsHtml(a) + '</' + blk.tag + '>';
  const vText = t => atomsHtml(atoms(t));          // 縦書き用（英数字は全角）
  const hText = t => atomsHtml(atoms(t, false));   // 横書き用
  let FONT_P = null;
  const fontOk = () => { try{ return !!(document.fonts && document.fonts.check('19px "Shippori Mincho"')); }catch(e){ return false; } };
  function loadFont(){
    if(FONT_P) return FONT_P;
    try{
      if(!document.getElementById('eq-font')){ const l = document.createElement('link'); l.id = 'eq-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;700;800&display=swap'; l.onload = l.onerror = () => { l.dataset.ok = 1; }; document.head.appendChild(l); }
    }catch(e){}
    FONT_P = Promise.race([
      (async () => { try{
        const l = document.getElementById('eq-font');
        for(let i = 0; i < 60 && l && !l.dataset.ok; i++) await new Promise(r => setTimeout(r, 50));   // 文字の設定（CSS）が届くまで待ってから
        if(document.fonts){ await document.fonts.load('19px "Shippori Mincho"', '江戸川'); await document.fonts.load('bold 19px "Shippori Mincho"', '江戸川'); await document.fonts.ready; }
      }catch(e){} })(),
      new Promise(r => setTimeout(r, 2500))
    ]);
    return FONT_P;
  }
  // 縦書きのページに分けます
  // ページは2つの枠：右側（下まで全部）と、左下の赤い◯ボタンをよけた左側（ボタンの上まで）
  function nvRegions(){
    const vc = $('eq-nv-vc'), W = Math.max(160, vc.clientWidth), H = Math.max(160, vc.clientHeight);
    const go = $('eq-nv-go'), r = vc.getBoundingClientRect();
    let X = 110, cut = 120;
    try{ const g = go.getBoundingClientRect(); if(g.width){ X = Math.max(40, Math.round(g.right - r.left + 12)); cut = Math.max(0, Math.round(r.bottom - g.top + 12)); } }catch(e){}
    X = Math.min(X, W - 80);
    return [{ w:W - X, h:H, x:X }, { w:X, h:Math.max(60, H - cut), x:0 }];
  }
  let PG_PART = null;   // 本（第一部・第二部）を続けて読むとき、どちらの部の本文か
  function paginate(blocks){
    const ms = $('eq-nv-ms'), RG0 = nvRegions();
    const fits = (html, g) => { ms.style.height = g.h + 'px'; ms.innerHTML = html; return ms.scrollWidth <= g.w - 4; };
    // 2つめの枠（次頁ボタンの上）は、1つめの枠で実際に使った幅のすぐ左から始めます（ただの改行で、行間が空きすぎないように）
    let RG = RG0.map(g => Object.assign({ r:0 }, g));
    const pages = [], arts = []; let parts = [], ri = 0, cur = '', art = null;
    const flush = () => { if(cur || parts.length){ parts.push(cur); arts.push(art); pages.push(parts.map((h, i) => '<div class="rg" style="right:' + RG[i].r + 'px;width:' + RG[i].w + 'px;height:' + RG[i].h + 'px">' + h + '</div>').join('')); } parts = []; ri = 0; cur = ''; RG = RG0.map(g => Object.assign({ r:0 }, g)); };
    const nextRegion = () => {
      if(ri + 1 < RG.length){
        ms.style.height = RG[ri].h + 'px'; ms.innerHTML = cur; const used = Math.min(RG[ri].w, cur ? ms.scrollWidth : 0);
        const n = RG[ri + 1]; n.r = RG[ri].r + used; n.w = Math.max(n.w, RG[ri].r + RG[ri].w + n.w - n.r);
        parts.push(cur); cur = ''; ri++;
      } else flush();
    };
    blocks.forEach(blk => {
      if(blk.tag === 'h3'){ if(cur || parts.length) flush(); return; }   // 小見出し（###）は出さずに、ページだけ替えます
      if((blk.tag === 'h2' || blk.brk) && (cur || parts.length)) flush();   // brk：ここから次のページ
      { const tx = String(blk.text || '').replace(/\*/g, ''), aa = (PG_PART || PART) === 2 ? null : ART_AT.find(x => tx.startsWith(x.s)); if(aa){ if(cur || parts.length) flush(); art = aa.art; } }   // この文のページから絵を替える
      if(blk.art) art = blk.art;   // ここから絵を替える（エピローグなど）
      let a = atoms(blk.text), cont = false;
      if(fits(cur + blockHtml(blk, a, cont), RG[ri])){ cur += blockHtml(blk, a, cont); return; }
      while(a.length){
        let lo = 1, hi = a.length, best = 0;
        while(lo <= hi){ const mid = (lo + hi) >> 1; if(fits(cur + blockHtml(blk, a.slice(0, mid), cont), RG[ri])){ best = mid; lo = mid + 1; } else hi = mid - 1; }
        if(best === 0){ if(cur || ri > 0 || parts.length){ nextRegion(); continue; } best = 1; }
        // 禁則：次の行（枠・ページ）の先頭に「、」「。」「」」などが来ないように、前の字ごと送ります（「「」で終わらないようにも）
        if(best < a.length){
          let k = best;
          while(k > 1 && (NO_HEAD.test(atomCh(a[k])) || NO_TAIL.test(atomCh(a[k - 1])))) k--;
          if(k > 1 || !NO_HEAD.test(atomCh(a[best]))) best = k;
        }
        cur += blockHtml(blk, a.slice(0, best), cont);
        a = a.slice(best); cont = true;
        if(a.length) nextRegion();
      }
    });
    flush();
    pages.arts = arts;
    return pages;
  }
  // spec：{ title:{no,title}, region:{name,text}, blocks:[…], tail:(box)=>{}, onEnd:()=>{} }
  //   title … 扉（黒い画面・横書き） region … 地域の説明だけのページ（縦書き） blocks … 本文（縦書き）
  //   tail … 最後のページ（横書き：謎解き・結果） onEnd … 最後のページで次へ送ったとき
  let NV = null;
  // 小説のページの色は、双六のテーマ（背景色）に合わせます。画面上下（ステータスバー）の色もページに合わせます
  const NV_PAL = { black:['#14161c', '#e7e2d6', '#d6b27c'], white:['#f7f4ed', '#2b2723', '#7c5c3e'], blue:['#eef3fb', '#1e293b', '#2b5ea7'], red:['#fbf0ee', '#3a2323', '#b0392b'], yellow:['#fbf6e3', '#2e2a1f', '#98700f'], green:['#eff6ef', '#1f2b21', '#2f7a43'] };
  let THEME0 = null;
  function nvTheme(on, color){
    const m = document.querySelector('meta[name="theme-color"]');
    if(on){
      let k = 'white'; try{ k = (app.themeKeyNow && app.themeKeyNow()) || localStorage.getItem('edogawa_theme_v1') || 'white'; }catch(e){}
      const pal = NV_PAL[k] || NV_PAL.white, nv = $('eq-nv');
      nv.style.setProperty('--nv-bg', pal[0]); nv.style.setProperty('--nv-fg', pal[1]); nv.style.setProperty('--nv-ac', pal[2]);
      if(m){ if(THEME0 == null) THEME0 = m.getAttribute('content'); m.setAttribute('content', color || pal[0]); }
      document.documentElement.style.background = color || pal[0];
    } else {
      if(m && THEME0 != null){ m.setAttribute('content', THEME0); THEME0 = null; }
      document.documentElement.style.background = '';
    }
  }
  // 小説のページの上部3分の1に、章の絵（img/quest/ch-◯◯.svg）
  //   第一章は、最初の「西葛西」のページだけ駅前の絵（REGION_ART）、本文は「ゆう」の店内。第五章は「ゆう」の看板
  const CH_ART = { 第一章:['ch-yuin', '50% 35%'], 第二章:['ch-gyosen', '50% 50%'], 第三章:['ch-india', '50% 40%'], 第四章:['ch-yaoya', '50% 35%'], 第五章:['ch-yu', '50% 45%'], 第六章:['ch-tower', '50% 22%'], 第七章:['ch-boat', '50% 18%'], 第八章:['ch-kingyo', '50% 45%'], 第九章:['ch-flower', '50% 25%'], 第十章:['ch-wheel', '50% 38%'], 第十一章:['ch-enzo', '50% 48%'],
    第十二章:['ch-nobori', '50% 45%'], 第十三章:['ch-pony', '50% 40%'], 第十四章:['ch-metro7', '50% 30%'], 第十五章:['ch-hall', '50% 40%'], 第十六章:['ch-cityhall', '50% 38%'], 第十七章:['ch-altar', '50% 30%'], 最終章:['ch-speech', '50% 45%'], エピローグ:['ch-kiriko', '50% 68%'] };
  const VEND_BLOCK = { tag:'p', indent:true, brk:true, art:['ch-vending', '50% 45%'], text:'のどが渇いたので、アキラは駅前の自販機で冷たいミネラルウォーターを1本買った。この1本が、江戸川区を変えることになる。' };   // 最初から持っている水（人助けの物々交換のはじまり）
  // 章の途中で絵を替える所（この文から始まるページ以降）
  const ART_AT = [
    { s:'画面の向こうに現れたのは', art:['ch-remote', '50% 15%'] },   // 第十五章：オンラインで現れた「謎の日本人」
    { s:'翌日。満席となった', art:['ch-hall', '50% 40%'] },           // 第十六章：総合文化センターの大ホール
    { s:'壇上で、マツモトはその拍手', art:['ch-yuin', '50% 35%'] }    // 第十六章：その夜の「ゆう」
  ];
  const INTRO_ART = { 第一章:['ch-nishikasai', '50% 50%'] };   // 章の書き出し（目的地に着く前）だけ別の絵の章
  const chArt = no => {
    if(PART !== 2) return CH_ART[no] || ['ch-yu', '50% 45%'];
    const a = CH_ART2[no] || ['ch-yuin', '50% 35%'];
    return a;
  };
  const artUrl = art => 'https://shulavan.github.io/img/quest/' + art[0] + '.svg' + (/^p2-/.test(art[0]) ? '?v=draw2' : '');   // 第二部の絵は描き直したので、古いキャッシュを使わない
  const ART_C = {};
  // 絵を先に読みこんでおきます（次のページ・次の章の絵）
  function preArt(art){ if(!art) return null; const u = artUrl(art); if(ART_C[u]) return ART_C[u]; const im = new Image(); im.decoding = 'async'; im.src = u; ART_C[u] = im; return im; }
  // 絵を替えるとき：新しい絵が読みこまれるまでは、前の絵を出さずに空けておきます（一瞬ちがう絵が見えないように）
  function nvArt(art){
    if(!art) return;
    const im = $('eq-nv-art').querySelector('img'), src = artUrl(art);
    if(im.getAttribute('src') !== src){
      const c = preArt(art), ready = c && c.complete && c.naturalWidth > 0;
      im.style.opacity = ready ? '1' : '0';
      im.onload = () => { if(im.getAttribute('src') === src) im.style.opacity = '1'; };
      im.setAttribute('src', src);
      if(ready) im.style.opacity = '1';
    }
    im.style.objectPosition = art[1];
  }
  // ===================== BGM =====================
  //   3Dマップ：「江戸川ブルース」（カラオケのB面）のような、シャッフルの12小節ブルース（その場で音を作ります）
  //   小説の画面：散歩モードのBGM（sampo）をそのまま
  const QBLUES = (() => {
    let ctx = null, out = null, timer = 0, next = 0, step = 0, nb = null, lick = [];
    const BPM = 78, Q = 60 / BPM, SW = 0.64;   // 8分音符のハネ（シャッフル）
    const PROG = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];   // 12小節（A：I I I I IV IV I I V IV I V）
    const ROOT = 55;   // A1
    const hz = (base, semi) => base * Math.pow(2, semi / 12);
    const env = (g, t, a, peak, d, sus, rel) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + d); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + rel); };
    function noise(){ if(nb) return nb; nb = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate); const d = nb.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; }
    function bass(t, f, dur){ const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f / 2; lp.type = 'lowpass'; lp.frequency.value = 520; o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); env(g, t, 0.008, 0.55, dur * 0.6, 0.5, dur * 0.5); o.start(t); o2.start(t); o.stop(t + dur * 1.3); o2.stop(t + dur * 1.3); }
    function kick(t){ const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(g); g.connect(out); env(g, t, 0.003, 0.26, 0.1, 0.2, 0.08); o.start(t); o.stop(t + 0.3); }
    function hit(t, type, freq, q, peak, dur){ const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(g); g.connect(out); env(g, t, 0.002, peak, dur, 0.2, dur * 0.6); s.start(t, Math.random() * 0.5); s.stop(t + dur * 2 + 0.05); }
    function organ(t, base, semis, dur, vol){   // オルガン風のコード（7th）
      semis.forEach(sm => { const f = hz(base, sm); [1, 2].forEach((m, k) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = f * m; lp.type = 'lowpass'; lp.frequency.value = 1600; o.connect(lp); lp.connect(g); g.connect(out); env(g, t, 0.01, vol * (k ? 0.35 : 1), dur * 0.5, 0.6, dur * 0.6); o.start(t); o.stop(t + dur * 1.4); }); });
    }
    function lead(t, f, dur, bend){   // ハーモニカ／ギター風のメロディ（ビブラートと、ときどきチョーキング）
      const o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth'; bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 0.9;
      if(bend){ o.frequency.setValueAtTime(f * Math.pow(2, -1 / 12), t); o.frequency.linearRampToValueAtTime(f, t + 0.09); } else o.frequency.setValueAtTime(f, t);
      lfo.frequency.value = 5.2; lg.gain.value = f * 0.012; lfo.connect(lg); lg.connect(o.frequency);
      o.connect(bp); bp.connect(g); g.connect(out); env(g, t, 0.025, 0.16, dur * 0.7, 0.7, dur * 0.5);
      o.start(t); lfo.start(t); o.stop(t + dur * 1.4); lfo.stop(t + dur * 1.4);
    }
    const PENTA = [0, 3, 5, 6, 7, 10, 12, 15, 17];   // ブルーノート・スケール（A）
    function makeLick(){ const n = 4 + Math.floor(Math.random() * 4), out2 = []; let k = 4 + Math.floor(Math.random() * 3); for(let i = 0; i < 8; i++){ if(i < n && Math.random() < 0.8){ k = Math.max(0, Math.min(PENTA.length - 1, k + Math.floor(Math.random() * 3) - 1)); out2.push(PENTA[k]); } else out2.push(null); } return out2; }
    function sched(t, st){
      const bar = Math.floor(st / 8) % 12, e = st % 8, beat = Math.floor(e / 2), off = e % 2, ch = PROG[bar];
      const eDur = off ? Q * (1 - SW) : Q * SW;
      // ベース：ブギウギ（1・3・5・6・♭7・6・5・3）
      const BW = [0, 4, 7, 9, 10, 9, 7, 4];
      bass(t, hz(ROOT, ch + BW[e]), eDur * 0.95);
      // ドラム：1・3拍にキック、2・4拍にスネア、8分のハイハット（ハネる）
      if(!off && (beat === 0 || beat === 2)) kick(t);
      if(!off && (beat === 1 || beat === 3)) hit(t, 'bandpass', 1900, 0.8, 0.2, 0.12);
      hit(t, 'highpass', 7500, 0.7, off ? 0.05 : 0.08, 0.04);
      // オルガン：2拍目と4拍目のウラにコード
      if(off && (beat === 1 || beat === 3)) organ(t, 220, [ch, ch + 4, ch + 7, ch + 10].map(x => x > 9 ? x - 12 : x), Q * 0.55, 0.05);
      // メロディ：小節のはじめに、ときどきフレーズを作ります（9〜12小節目は多め）
      if(e === 0) lick = Math.random() < (bar >= 8 ? 0.85 : 0.45) ? makeLick() : [];
      const m = lick[e]; if(m != null) lead(t, hz(440, m), eDur * 1.6, Math.random() < 0.25);
      return eDur;
    }
    function tick(){
      if(!ctx) return;
      while(next < ctx.currentTime + 0.25){ const d = sched(next, step); next += d; step = (step + 1) % 96; }
    }
    return {
      start(c){
        if(timer) return; ctx = c; if(!ctx) return;
        try{ ctx.resume && ctx.resume(); }catch(e){}
        out = ctx.createGain(); out.gain.value = 0.0001; out.connect(ctx.destination); out.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 1.2);
        next = ctx.currentTime + 0.1; step = 0; tick(); timer = setInterval(tick, 60);
      },
      stop(){
        clearInterval(timer); timer = 0;
        if(out && ctx){ const o = out; try{ o.gain.cancelScheduledValues(ctx.currentTime); o.gain.setValueAtTime(o.gain.value, ctx.currentTime); o.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4); }catch(e){} setTimeout(() => { try{ o.disconnect(); }catch(e){} }, 600); }
        out = null;
      },
      playing:() => !!timer,
      render(c, sec){ ctx = c; nb = null; out = ctx.createGain(); out.gain.value = 0.4; out.connect(ctx.destination); next = 0.05; step = 0; while(next < sec){ const d = sched(next, step); next += d; step = (step + 1) % 96; } }   // 確認用（オフラインで書き出し）
    };
  })();
  const SND = () => { try{ return typeof sound !== 'undefined' ? sound : null; }catch(e){ return null; } };
  function bgmHook(){
    const t = SND(); if(!t || typeof t.playBGM !== 'function' || t.__eqBgm) return t;
    t.__eqBgm = true;
    const P = t.playBGM, ST = t.stopBGM;
    t.playBGM = function(k){
      // クエストを開いているあいだは、双六側から別の曲（双六の続きを読みこんだときなど）を流そうとしても、クエストの曲にします
      if(OPEN && !EQ_BGM_OUT && k !== 'quest' && k !== 'sampo'){ if(k) BGM_PREV = k; k = NV ? 'sampo' : 'quest'; }
      if(k === 'sampo' && !NV && OPEN && !EQ_BGM_OUT) k = 'quest';
      if(k === 'quest'){
        try{ ST.call(this); }catch(e){}
        this.currentBgmType = 'quest';
        if(this.isMuted){ QBLUES.stop(); return; }
        try{ this.init(); }catch(e){}
        QBLUES.start(this.ctx); return;
      }
      QBLUES.stop();
      if(k === 'sampo' && this.currentBgmType === 'sampo' && !this.isMuted && window.__EDO_SAMPO_BGM && window.__EDO_SAMPO_BGM.playing()) return;   // 流れているなら、そのまま（はじめから鳴らしなおさない）
      return P.call(this, k);
    };
    t.stopBGM = function(){ QBLUES.stop(); return ST.apply(this, arguments); };
    return t;
  }
  let BGM_PREV = null, EQ_BGM_OUT = false;
  function bgm(k){ const t = bgmHook(); if(!t) return; try{ if(t.currentBgmType !== k) t.playBGM(k); }catch(e){ console.warn('[quest bgm]', e); } }
  function openNovel(spec){
    const nv = $('eq-nv'); nv.classList.add('show'); nvTheme(true);
    const art = spec.art; nv.classList.toggle('art', !!art);
    nvArt(art); nv.classList.remove('t', 'hz', 'toc'); nv.classList.toggle('cl', !!spec.closable);   // 前の小説の「横書き」の状態を外してから、ページの大きさを測ります
    NV = { pages:[], i:0, spec };
    if(OPEN) bgm('sampo');   // 小説の画面は、散歩モードのBGM
    $('eq-nv-vc').innerHTML = ''; $('eq-nv-pg').textContent = '';
    const ref = NV;
    if(spec.seq){   // 本：表紙はすぐに出して、本文のページ分けは少しずつ（画面を止めません）
      NV.pages = []; seqBuild(true);
      loadFont().then(() => { if(NV === ref && spec.seq.some(x => x.k === 'v')) seqBuild(false); });
      return;
    }
    if(spec.title){ NV.pages = [{ k:'title' }]; NV.building = true; showPage(0); }   // 章の扉（題）は、文字の読みこみを待たずにすぐ
    loadFont().then(() => requestAnimationFrame(() => {
      if(NV !== ref) return;
      NV.pages = buildPages(spec); NV.fx = 0; NV.building = false;
      const w = NV.want; NV.want = null;
      showPage(w != null ? w : 0);
    }));
  }
  // 本のページを、区切り（表紙・目次・章）ごとに作ります。1回に約40msずつ進めて、あいだに画面の操作を受けつけます
  //   quick：本文の前の表紙・目次だけをすぐに（文字の読みこみ前）
  function seqBuild(quick){
    const ref = NV; if(!ref || !ref.spec.seq) return;
    const seq = ref.spec.seq, tok = {}; ref.tok = tok;
    const curSg = ref.pages[ref.i] && ref.pages[ref.i].sg0, curKey = ref.pages[ref.i] && ref.pages[ref.i].k === 'v' ? pgText(ref.pages[ref.i].html).slice(0, 14) : null;
    const pages = []; ref.pages = pages; ref.building = true; seq.forEach(x => { x.at = null; });
    let k = 0, shown = false;
    const place = () => {   // 見ていた所（や、目次で選んだ章）ができたら、そこを出します
      if(ref.wantSeg && ref.wantSeg.at != null){ const w = ref.wantSeg; ref.wantSeg = null; ref.want = null; shown = true; return showPage(w.at); }
      if(ref.want != null && ref.want < pages.length){ const w = ref.want; ref.want = null; shown = true; return showPage(w); }
      if(!shown){
        if(curSg){ const j = pages.findIndex(p => p.sg0 === curSg); if(j >= 0){ shown = true; return showPage(j); } }
        else if(curKey){ const j = pages.findIndex(p => p.k === 'v' && pgText(p.html).includes(curKey)); if(j >= 0){ shown = true; return showPage(j); } }
        else if(pages.length){ shown = true; return showPage(Math.min(ref.i || 0, pages.length - 1)); }
      }
      if(NV === ref) pgLabel();
    };
    const step = () => {
      if(NV !== ref || ref.tok !== tok) return;
      const t0 = performance.now();
      while(k < seq.length && (performance.now() - t0 < 40 || pages.length === 0)){
        const sg = seq[k];
        if(sg.k !== 'v'){ sg.at = pages.length; pages.push(sg.k === 'title' ? { k:'title', s:sg.s, sg0:sg } : { k:'toc', sg, sg0:sg }); k++; continue; }
        if(quick) break;
        PG_PART = sg.part; try{ sg.at = pages.length; const ps = paginate(sg.blocks); ps.forEach((h, j) => pages.push({ k:'v', html:h, art:ps.arts[j] })); }finally{ PG_PART = null; }
        k++;
      }
      if(quick || k >= seq.length) ref.building = !!quick && k < seq.length;
      if(!quick && k >= seq.length && ref.spec.cacheKey) BOOKC = { key:ref.spec.cacheKey, seq, pages };   // 次に開くときは、分けたページをそのまま使います
      place();
      if(!quick && k < seq.length) setTimeout(step, 0);
    };
    step();
  }
  function pgLabel(){ if(!NV) return; if(NV.want != null || NV.wantSeg){ $('eq-nv-pg').textContent = '読みこみ中…'; return; } const pg = NV.pages[NV.i]; $('eq-nv-pg').textContent = !pg || pg.k === 'title' ? '' : (NV.i + 1) + ' / ' + (NV.building ? '…' : NV.pages.length); }
  function buildPages(spec){
    const pages = [];
    // 本：表紙（扉）・目次・各章を続けて
    if(spec.seq){
      spec.seq.forEach(sg => {
        if(sg.k === 'title') pages.push({ k:'title', s:sg.s });
        else if(sg.k === 'toc') pages.push({ k:'toc', sg });
        else { PG_PART = sg.part; try{ sg.at = pages.length; const ps = paginate(sg.blocks); ps.forEach((h, j) => pages.push({ k:'v', html:h, art:ps.arts[j] })); }finally{ PG_PART = null; } }
      });
      return pages.length ? pages : [{ k:'v', html:'' }];
    }
    if(spec.title) pages.push({ k:'title' });
    if(spec.region) pages.push({ k:'v', html:'<h2>' + vText('【' + spec.region.name + '】') + '</h2><p class="ind">' + vText(spec.region.text) + '</p>', art:spec.regionArt });
    if(spec.blocks && spec.blocks.length){ const ps = paginate(spec.blocks); ps.forEach((h, j) => pages.push({ k:'v', html:h, art:ps.arts[j] })); }
    if(spec.tail) pages.push({ k:'h' });
    return pages.length ? pages : [{ k:'v', html:'' }];
  }
  // 文字（フォント）があとから読みこまれて字の大きさが変わったときは、ページを分け直します（いま読んでいる所はそのまま）
  const pgText = h => String(h || '').replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '');
  function rebuildNV(){
    if(!NV || !NV.pages.length) return;
    if(NV.spec.seq) return seqBuild(false);
    const cur = NV.pages[NV.i] || {}, key = cur.k === 'v' ? pgText(cur.html).slice(0, 14) : null;
    // 扉・目次・謎解きのページを見ているときは本文の枠が隠れていて、大きさを測れません（字が1〜2行ずつの小さなページになってしまう）。いったん本文の画面にして測ります
    const nv = $('eq-nv'); nv.classList.remove('t', 'hz', 'toc');
    NV.pages = buildPages(NV.spec);
    let j = NV.i;
    if(NV.spec.seq && (cur.k === 'title' || cur.k === 'toc')) j = Math.min(NV.i, NV.pages.length - 1); else if(cur.k === 'title') j = 0; else if(cur.k === 'h') j = NV.pages.length - 1;
    else if(key){ const f = NV.pages.findIndex(p => p.k === 'v' && pgText(p.html).includes(key)); if(f >= 0) j = f; }
    showPage(j);
  }
  try{ document.fonts && document.fonts.addEventListener('loadingdone', () => { if(NV && NV.pages.length && $('eq-nv').classList.contains('show')){ clearTimeout(NV.ft); NV.ft = setTimeout(() => { NV && (NV.fx = 0, rebuildNV()); }, 120); } }); }catch(e){}
  function closeNovel(){ if(NV) NV.tok = null; $('eq-nv').classList.remove('show', 't', 'hz', 'art', 'cl', 'toc'); NV = null; nvTheme(false); if(OPEN) bgm('quest'); if(RO) roClose(); }
  function showPage(i){
    if(!NV) return;
    if(NV.building && i >= NV.pages.length){ NV.want = i; $('eq-nv-pg').textContent = '読みこみ中…'; return; }
    i = Math.max(0, Math.min(NV.pages.length - 1, i)); NV.i = i;
    const pg = NV.pages[i], nv = $('eq-nv'), vc = $('eq-nv-vc'), hb = $('eq-nv-h'), tt = $('eq-nv-title');
    nv.classList.toggle('t', pg.k === 'title'); nvTheme(true, pg.k === 'title' ? ((getComputedStyle(nv).getPropertyValue('--eq-title-bg') || '').trim() || '#000') : null); nv.classList.toggle('hz', pg.k === 'h' || pg.k === 'toc'); nv.classList.toggle('toc', pg.k === 'toc');
    vc.innerHTML = ''; hb.innerHTML = ''; tt.innerHTML = '';
    if(NV.spec.art) nvArt(pg.art || NV.spec.art);
    for(let j = i + 1; j <= i + 3 && j < NV.pages.length; j++) if(NV.pages[j].art) preArt(NV.pages[j].art);   // 次のページの絵は先に
    if(pg.k === 'toc') pg.sg.items.slice(0, 3).forEach(x => { const f = x.seg && x.seg.blocks && x.seg.blocks.find(y => y.art); if(f) preArt(f.art); });
    if(pg.k === 'toc'){ tocRender(hb, pg.sg); pgLabel(); return; }
    if(pg.k === 'title'){
      const s = pg.s || NV.spec.title;
      tt.innerHTML = '<div class="bx"><div class="no">' + hText(s.no) + '</div>' + titleLines(nm(s.title)).map(x => '<div class="ln">' + hText(x) + '</div>').join('') + '</div>';
    } else if(pg.k === 'h'){ NV.spec.tail(hb); }
    else {
      vc.innerHTML = pg.html;
      // 念のため：字が枠からはみ出していたら（測ったときと字の形が変わったとき）、分け直します
      if((NV.fx || 0) < 2 && [...vc.querySelectorAll('.rg')].some(rg => rg.scrollWidth > rg.clientWidth + 2)){ NV.fx = (NV.fx || 0) + 1; return rebuildNV(); }
    }
    pgLabel();
  }
  function nvNext(){
    if(!NV || $('eq-win').classList.contains('show')) return;
    if(NV.i < NV.pages.length - 1) return showPage(NV.i + 1);
    if(NV.building) return showPage(NV.i + 1);   // 次のページをまだ作っているところ
    if(NV.spec.onLast) return NV.spec.onLast();   // 小説の画面のまま、真ん中にウィンドウ（謎解き）
    if(NV.pages[NV.i].k !== 'h' && NV.spec.onEnd){ const f = NV.spec.onEnd; closeNovel(); f(); }
  }
  const nvPrev = () => { if(NV && NV.i > 0 && !$('eq-win').classList.contains('show')) showPage(NV.i - 1); };
  // ---------- 保存 ----------
  const fresh = () => ({ ch:0, pos:null, head:0, money:3000, recog:{ north:0, center:0, south:0 }, allies:[], ev:[], talked:0, helped:0, unlocked:{}, items:{}, hint:0, seen:{}, task:null, coupon:null, coupons:[], auto:true, sento:{}, found:false, done:false, result:null, fuel:0, wara:{ i:0 } });
  let S = fresh();
  function load(){ try{ const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if(o && typeof o.ch === 'number' && o.v === 2) S = Object.assign(fresh(), o); }catch(e){} if(!S.recog7){ const r = S.recog || {}; S.recog7 = { ks:r.north || 0, ch:r.center || 0, kz:r.south || 0 }; } if(!Array.isArray(S.coupons)) S.coupons = []; if(S.coupon){ if(!S.coupons.some(c => c.name === S.coupon.name)) S.coupons.push(S.coupon); S.coupon = null; } if(S.auto == null) S.auto = true; if(!S.items) S.items = {}; setPart(S.part || 1); try{ rmaxUp(); }catch(e){} }
  // 第一部・第二部の切りかえ（章・小説・絵）
  function setPart(n){ n = n === 2 ? 2 : 1; if(PART !== n){ NOVEL = null; NOVEL_P = null; } PART = n; CH = n === 2 ? CH2 : CH1; CUT = n === 2 ? CUT2 : CUT1; }
  function save(){ try{ rmaxUp(); }catch(e){} try{ S.v = 2; localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} try{ const q = qStatus(); localStorage.setItem('edogawa_quest_lobby_v1', JSON.stringify(q || null)); }catch(e){} }   // トップページのカード（第◯章・認知）を、読みこみの最初から出すための控え

  // ---------- 町の人（丸顔） ----------
  const FACES_ALL = '😀😃😄😁😆😅😂🤣😭🥹🥺😗😙😚😘🥰😍🤩😉🥲🙂🙃🫠😋😛😝😜🤪🫪😳🙄😊☺️😌🙂‍↕️🙂‍↔️😏😬😑😐😶😶‍🌫️🫥🤐🤫🫡🤔🫢🤭🥱🤗🫣😱🤨🧐😮‍💨😤😠😡🤬😔😞😓😟😥😢☹️🙁🫤😕😰😨😧😦😮😯😲😖😣😩😫😵😵‍💫🫨🤯🥴🥵🥶🤢🤮🫩😴😪🤤🤧🤒🤕😷🤥🤑😇🤠🥳🤓😎🥸';
  const FACES = (() => { try{ return [...new Intl.Segmenter('ja', { granularity:'grapheme' }).segment(FACES_ALL)].map(x => x.segment); }catch(e){ return Array.from(FACES_ALL); } })();
  const SICK = new Set(['😵','😵‍💫','🤢','🤮','🤒','🤕','😷','🥵','🥶','🥴','🫩','🤧']);
  const TROUBLE = new Set(['😮‍💨','😥','😓','😰','😟','😔','😞','😣','😖','😩','😫','😢','🥺','🥹','😧','😦']);
  const SECRET = new Set(['🤫','🤭','🫢','😏','🤑','🤐']);
  // 用事（買ってきてほしいもの）：お店の種類 → 品物
  const ERRANDS = [
    { shop:'🏣', what:'ハガキ', price:85, line:'急ぎでハガキを出さなきゃいけないのに、足が痛くて郵便局まで行けなくて……' },
    { shop:'🏪', what:'ボールペン', price:120, line:'役所の書類を書くのに、ボールペンを忘れちゃったのよ。コンビニで買ってきてもらえない？' },
    { shop:'🏪', what:'乾電池', price:300, line:'孫のおもちゃの電池が切れちゃって、泣きやまないんだ。コンビニで乾電池を……' },
    { shop:'💊', what:'マスク', price:400, line:'風邪気味の家族にマスクを買って帰りたいんだけど、子どもから目が離せなくて……' },
    { shop:'🛒', what:'牛乳', price:230, line:'今夜のシチューの牛乳を買い忘れちゃって。スーパーまで、お願いできる？' }
  ];
  const KIND_NAME = { '🏣':'郵便局', '🏪':'コンビニ', '💊':'薬局', '🛒':'スーパー' };   // お使いは、この種類のお店ならどこで買ってもよい
  const RIDE = { bus:210, train:180, boat:300 };   // ゲームの中の運賃（実際の運賃とはちがいます）
  // 電車：江戸川区の中の駅（同じ線どうしで乗れます）
  const LINES = [
    { name:'東京メトロ東西線', st:['西葛西駅', '葛西駅'] },
    { name:'都営新宿線', st:['東大島駅', '船堀駅', '一之江駅', '瑞江駅', '篠崎駅'] },
    { name:'JR総武線', st:['平井駅', '新小岩駅', '小岩駅'] },
    { name:'京成本線', st:['江戸川駅', '京成小岩駅'] }
  ];

  // ---------- 画面 ----------
  let MAP = null, ME = null, GOAL = null, OPEN = false, BUSY = false, HOLD = null, TICK = 0, NEAR = null, MARKS = [], BUILT_AT = null, PEOPLE_NOW = [], POI_NOW = [], RIDING = false;
  function css(){
    if($('edo-quest-css')) return;
    const st = document.createElement('style'); st.id = 'edo-quest-css';
    st.textContent = `
#edo-quest{position:fixed;inset:0;z-index:2147482000;background:#0b1530;display:none;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;touch-action:none}
#edo-quest.show{display:block}
#eq-map{position:absolute;inset:0;z-index:0}
#eq-map.nomap{background:linear-gradient(#0b1530,#1e3a8a 60%,#e2e8f0)}
.eq-credit{position:absolute;top:8px;left:14px;z-index:4;font-size:9px;font-weight:700;color:#0f172a;text-shadow:0 0 3px #fff,0 0 2px #fff;white-space:nowrap;pointer-events:none}
#edo-quest .eq-clock{position:absolute;z-index:4}
.eq-here{position:absolute;top:17px;right:12px;max-width:calc(100vw - 196px);z-index:4;background:rgba(2,6,23,.9);color:#fff;border-radius:8px;padding:4px 12px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.eq-here b{color:#fbbf24;margin-right:2px}
.eq-top{position:absolute;left:12px;right:12px;top:64px;display:flex;gap:8px;align-items:flex-start;pointer-events:none;z-index:3}
.eq-tt{flex:1;min-width:0;height:var(--hh,40px);box-sizing:border-box;background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.4);border-radius:12px;padding:2px 10px;pointer-events:auto;display:flex;align-items:center;line-height:1.18;overflow:hidden}
.eq-tt b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:900}
.eq-tb{flex:none;pointer-events:auto;width:44px;height:var(--hh,40px);border-radius:10px;border:0;background:rgba(15,23,42,.9);color:#fbbf24;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0}
.eq-tb.off{opacity:.55}

.eq-x{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.4);background:rgba(15,23,42,.82);color:#fff;font-size:20px}
.eq-nav{position:absolute;left:10px;top:calc(env(safe-area-inset-top,0px) + 64px);display:flex;align-items:center;gap:8px;z-index:3;pointer-events:none}
.eq-arrow{width:62px;height:62px;border-radius:50%;background:rgba(15,122,58,.92);border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.eq-arrow i{font-style:normal;font-size:34px;line-height:1;transition:transform .15s;display:block;color:#fff}
.eq-arrow.task{background:rgba(234,88,12,.95);width:48px;height:48px}.eq-arrow.task i{font-size:26px}
.eq-navt{background:rgba(15,23,42,.82);border-radius:10px;padding:5px 9px;font-size:12px;font-weight:700;max-width:190px;line-height:1.45;text-align:right}
.eq-navt b{color:#fde68a}
.eq-mini{position:absolute;right:11px;top:calc(env(safe-area-inset-top,0px) + 106px);width:129px;aspect-ratio:832/1267;border-radius:14px;background:#0f172af0;border:1px solid rgba(56,189,248,.45);box-shadow:0 14px 36px #0006;z-index:3;overflow:hidden;transition:width .2s}
.eq-mini.big{left:auto!important;right:11px!important;width:min(66vw,calc((100vh - 150px) * 832 / 1267),420px)!important;z-index:7}
.eq-mini canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.eq-mini img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;max-width:none}.eq-mini.noimg img{display:none}
.eq-mini .zl{position:absolute;left:5px;bottom:4px;z-index:2;font-size:9.5px;font-weight:900;color:#0f172a;background:rgba(255,255,255,.85);border-radius:6px;padding:1px 5px;pointer-events:none}
.eq-hud{position:absolute;left:10px;right:130px;top:calc(env(safe-area-inset-top,0px) + 134px);display:flex;gap:5px;flex-wrap:wrap;pointer-events:none;z-index:3}
.eq-hud span{background:rgba(15,23,42,.75);border:1px solid rgba(148,163,184,.4);border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:700}
.eq-hud b{color:#fde68a}
.eq-tasks{position:absolute;left:124px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);display:none;flex-direction:column;justify-content:flex-end;gap:6px;z-index:3;pointer-events:none}
.eq-tasks.show{display:flex}
.eq-ti{display:flex;align-items:center;gap:8px;background:rgba(234,88,12,.93);border:2px solid #fff;border-radius:12px;padding:5px 9px 5px 6px;cursor:pointer;pointer-events:auto;box-shadow:0 3px 10px rgba(0,0,0,.35)}
.eq-ti.wara{background:rgba(124,58,237,.93)}.eq-ti.cp{background:rgba(22,101,52,.93)}
.eq-ti .ar{flex:none;width:36px;text-align:center}.eq-ti .ar i{display:block;font-style:normal;font-size:22px;line-height:1;color:#fff;transition:transform .15s}.eq-ti .ar small{display:block;font-size:10.5px;font-weight:900;margin-top:2px;white-space:nowrap}
.eq-ti .x{margin-left:auto;flex:none;font-size:11px;opacity:.85;padding-left:4px}.eq-ti .tx{font-size:12.5px;font-weight:800;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.eq-item{position:absolute;left:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 140px);width:96px;height:40px;border-radius:14px;border:0;font-size:13.5px;font-weight:900;color:#fff;background:#2563eb;box-shadow:0 3px 0 #1e40af;white-space:nowrap;z-index:6}
.eq-go .v{position:absolute;top:-19px;left:50%;transform:translateX(-50%);width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid #dc2626;font-size:19px;display:flex;align-items:center;justify-content:center;letter-spacing:0;line-height:1}
.eq-go.ride{background:radial-gradient(circle at 35% 30%,#cbd5e1,#94a3b8 60%,#64748b);box-shadow:0 3px 0 #475569;font-size:46px;letter-spacing:0;opacity:.85}
.eq-near{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 248px);display:none;z-index:4;background:#fff;color:#0f172a;border:0;border-radius:999px;padding:10px 16px;font-size:15px;font-weight:900;box-shadow:0 6px 18px rgba(0,0,0,.4);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}
.eq-near.show{display:block}
.eq-near.hot{background:#dc2626;color:#fff;border:3px solid #fff;box-shadow:0 6px 18px rgba(127,29,29,.55),0 0 0 3px rgba(220,38,38,.35);padding:12px 20px;font-size:16px}
.eq-near.talk{background:#f97316;color:#fff;border:3px solid #fff;box-shadow:0 6px 18px rgba(154,52,18,.5);padding:12px 20px;font-size:16px}


.eq-go{position:absolute;left:50%;margin-left:-38px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);width:76px;height:76px;border-radius:50%;border:4px solid #fff;background:radial-gradient(circle at 35% 30%,#f87171,#dc2626 60%,#991b1b);color:#fff;font-size:19px;font-weight:900;letter-spacing:.06em;box-shadow:0 8px 22px rgba(127,29,29,.55),0 3px 0 #7f1d1d;z-index:6;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif}
.eq-go.on{transform:scale(.94);box-shadow:0 3px 10px rgba(127,29,29,.55)}
.eq-swipe{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 302px);z-index:3;background:rgba(15,23,42,.72);color:#fff;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:800;pointer-events:none;white-space:nowrap;transition:opacity .6s}
.eq-swipe.off{opacity:0}
#eq-smoke{position:absolute;inset:0;z-index:7;display:none;align-items:center;justify-content:center;background:rgba(10,14,24,.58);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);color:#fff;font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;text-align:left}
#eq-smoke.show{display:flex}
#eq-smoke .w{max-width:88%;word-break:keep-all;overflow-wrap:anywhere;line-height:1.45}
#eq-smoke .s{font-size:15px;font-weight:700;margin-top:.2em;opacity:.9;text-shadow:0 2px 8px rgba(0,0,0,.6)}
#eq-smoke .a{font-size:26px;font-weight:800;letter-spacing:.06em;text-shadow:0 2px 10px rgba(0,0,0,.6)}#eq-smoke .b{font-size:26px;font-weight:800;letter-spacing:.06em;padding-left:2em;margin-top:.3em;text-shadow:0 2px 10px rgba(0,0,0,.6)}
#eq-smoke .c{font-size:13px;margin-top:1.2em;opacity:.85;font-family:-apple-system,BlinkMacSystemFont,sans-serif}
#eq-drone{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 70px);z-index:6;display:none;text-align:center;pointer-events:none}
#eq-drone.show{display:block}
#eq-drone span{display:inline-block;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:7px 14px;font-size:14px;font-weight:800}
#eq-drone .rec{color:#f87171;margin-right:6px}
.eq-me{width:50px;height:50px;border-radius:50%;border:4px solid #fff;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:28px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.eq-me img{width:100%;height:100%;object-fit:cover}
.eq-goal{display:flex;flex-direction:column;align-items:center}.eq-goal i{font-style:normal;font-size:34px}.eq-goal b{background:#fff;color:#0f172a;border-radius:8px;padding:2px 8px;font-size:12px;white-space:nowrap}
.eq-turn{position:absolute;top:47%;z-index:5;width:70px;height:70px;border-radius:50%;border:3px solid #fff;background:rgba(15,122,58,.92);font-size:34px;line-height:1;display:none;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.45);padding:0;color:#fff}
.eq-turn.show{display:flex;animation:eqpop .25s ease}.eq-turn.l{left:12px}.eq-turn.r{right:12px}
.eq-turn small{font-size:10px;font-weight:900;margin-top:2px;white-space:nowrap}
@keyframes eqpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
.eq-droning .eq-pp,.eq-droning .eq-poi,.eq-droning .eq-me,.eq-droning .eq-mew,.eq-droning .eq-turn,.eq-droning .eq-near{display:none!important}
.eq-pp .in,.eq-pw .eq-poi{transform:scale(var(--s,1));transform-origin:50% 100%;transition:transform .15s}
.eq-pp .in{display:inline-block}.eq-pp .dm{position:absolute;left:50%;top:-30px;transform:translateX(-50%);font-size:10.5px;font-weight:900;color:#fff;background:#ea580c;border-radius:999px;padding:1px 6px;white-space:nowrap}
.eq-req{display:flex;flex-direction:column;align-items:center;cursor:pointer;z-index:2;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.eq-req .fc{font-size:64px;line-height:1}
.eq-req .bb{position:relative;background:#fff;color:#0f172a;border:3px solid #ea580c;border-radius:14px;padding:4px 10px;font-size:15px;font-weight:900;white-space:nowrap;margin-bottom:6px}
.eq-req .bb b{color:#ea580c;font-size:12px}
.eq-req .bb:after{content:"";position:absolute;left:50%;bottom:-11px;transform:translateX(-50%);border:8px solid transparent;border-top-color:#ea580c}
.eq-droning .eq-req,.eq-droning .eq-tasks{display:none!important}
.eq-hud .br{flex-basis:100%;height:0}
.eq-nav,.eq-hud{display:none!important}
.eq-foot{position:absolute;left:0;right:0;bottom:0;height:calc(env(safe-area-inset-bottom,0px) + 236px);z-index:5;pointer-events:none}
.eq-foot>*{pointer-events:auto}
.eq-my{position:absolute;left:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 154px);width:calc(50% - 56px);max-width:150px;height:64px;border-radius:16px;border:1px solid rgba(148,163,184,.35);background:rgba(2,6,23,.92);color:#fff;display:flex;align-items:center;gap:7px;padding:0 8px;text-align:left;box-shadow:0 6px 16px rgba(0,0,0,.45)}
.eq-my .av{flex:none;width:38px;height:38px;border-radius:50%;border:2.5px solid #10b981;display:flex;align-items:center;justify-content:center;font-size:21px;overflow:hidden;background:#0f172a}
.eq-my .av img{width:100%;height:100%;object-fit:cover}
.eq-my .pt{position:absolute;left:27px;top:2px;font-size:17px;line-height:1}
.eq-my .tx{display:flex;flex-direction:column;min-width:0;line-height:1.2}
.eq-my small{color:#34d399;font-size:10px;font-weight:900}.eq-my b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.eq-my em{font-style:normal;color:#fbbf24;font-weight:900;font-size:13px;white-space:nowrap}
.eq-rb{position:absolute;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 154px);width:calc(50% - 56px);max-width:150px;display:flex;flex-direction:column;gap:6px}
.eq-rb button{height:29px;border-radius:999px;border:0;color:#fff;font-size:13px;font-weight:900;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,.35);position:relative}
.eq-rb .b1{background:linear-gradient(90deg,#9333ea,#c026d3)}.eq-rb .b2{background:linear-gradient(90deg,#f59e0b,#f97316)}.eq-rb .b2.off{background:linear-gradient(90deg,#64748b,#475569);color:#e2e8f0}.eq-rb .b2.run{animation:eqpop 1s ease infinite alternate}
.eq-rb .b1 i{font-style:normal;background:#fde047;color:#0f172a;border-radius:999px;padding:0 7px;margin-left:6px;font-size:11.5px}
.eq-rb .b1 i:empty{display:none}
.eq-cards{position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 48px);height:98px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.eq-card{position:relative;background:rgba(2,6,23,.92);border:1px solid rgba(148,163,184,.3);border-top:4px solid var(--c);border-radius:14px;padding:5px 6px 4px;color:#fff;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;box-shadow:0 4px 12px rgba(0,0,0,.4)}
.eq-card .hd{display:flex;align-items:center;justify-content:space-between;height:26px}
.eq-card .ic{font-size:21px;line-height:1}.eq-card .ar{font-style:normal;font-size:19px;line-height:1;color:var(--c);transition:transform .15s;display:inline-block}
.eq-card .ds{font-size:12.5px;font-weight:900;color:var(--c);text-align:right;margin-top:1px}
.eq-card .tx{font-size:11px;font-weight:800;line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin-top:1px}
.eq-card.off{opacity:.45}.eq-card.off .ds{color:#94a3b8}
.eq-card .lb{position:absolute;right:5px;top:30px;font-size:9px;color:#94a3b8;font-weight:800}
.eq-r3{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);height:32px;display:flex;justify-content:space-between;gap:8px}
.eq-back{border:0;border-radius:12px;background:rgba(2,6,23,.92);color:#fbbf24;font-weight:900;font-size:13px;padding:0 12px;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,.35)}
.eq-dest{cursor:pointer;flex:0 1 auto;min-width:0;background:rgba(2,6,23,.92);border-radius:10px;padding:0 10px;display:flex;align-items:center;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 3px 8px rgba(0,0,0,.35)}
.eq-dest b{color:#fbbf24;margin-right:4px}
.eq-droning .eq-cards{visibility:hidden}
#eq-nv-go{left:18px;margin-left:0;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);width:96px;height:96px;font-size:19px}   /* 小説の「次頁」は、これまでどおり左下 */
.eq-mew{position:relative;width:58px;height:58px}.eq-mew .eq-me{position:relative;z-index:1;box-sizing:border-box;width:58px;height:58px}
.eq-mew .edo-map-pet{position:absolute;left:-36px;top:30px;width:34px;height:34px;text-align:center;z-index:2}
.eq-snack{position:fixed;left:50%;top:118px;transform:translateX(-50%);z-index:30;background:rgba(15,23,42,.96);border:1px solid rgba(245,158,11,.55);color:#fff;border-radius:14px;padding:9px 16px;width:min(560px,92vw);box-sizing:border-box;box-shadow:0 12px 30px rgba(0,0,0,.4);font-size:13px;line-height:1.35;opacity:0;pointer-events:none;transition:opacity .25s}.eq-snack.show{opacity:1}.eq-snack .ic{font-size:18px;margin-right:6px;vertical-align:-2px}
.eq-petget{display:flex;justify-content:center;align-items:flex-end;gap:6px;margin:4px 0 6px;line-height:1}
.eq-petget .p{font-size:54px}.eq-petget .g{font-size:40px;animation:eqpetg .5s ease-out}
@keyframes eqpetg{from{transform:translateY(-20px) scale(.3);opacity:0}to{transform:none;opacity:1}}
.eq-petx{text-align:center;font-size:17px}
.eq-acc{border:2px solid #e879f9;border-radius:18px;background:#0b1224;padding:6px 8px;max-height:62vh;overflow:auto}
.eq-acc h4{margin:10px 4px 4px;color:#f0abfc;font-size:13px;font-weight:900}
.eq-acc .it{border-top:1px solid rgba(148,163,184,.25)}
.eq-acc .it>button{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;color:#fff;padding:8px 4px;text-align:left}
.eq-acc .it .e{font-size:26px;width:34px;text-align:center}.eq-acc .it .n{font-size:15px;font-weight:900;flex:1}.eq-acc .it .n b{color:#fde047;margin-left:8px}.eq-acc .it .v{color:#94a3b8;font-size:12px}
.eq-acc .it .d{display:none;color:#cbd5e1;font-size:12.5px;line-height:1.6;padding:0 6px 10px 48px}.eq-acc .it.op .d{display:block}
.eq-mp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
.eq-mp .wl{overflow:auto;border:1px solid #e2e8f0;border-radius:12px;padding:4px 6px;background:#f8fafc}
.eq-mp .wl p{margin:0;padding:5px 2px;border-bottom:1px dashed #e2e8f0;font-size:12px;line-height:1.35}
.eq-mp .wl p:first-child{font-weight:900;color:#7c3aed}.eq-mp .wl small{display:block;color:#64748b;font-size:10.5px}
.eq-mp .ar7{position:relative}.eq-mp .ar7 img{width:100%;display:block}
.eq-mp .ar7 i{position:absolute;transform:translate(-50%,-50%);font-style:normal;background:rgba(255,255,255,.95);color:#0f172a;border:2px solid #0f172a;border-radius:999px;padding:0 6px;font-size:12px;font-weight:900;white-space:nowrap}
.eq-mp .ar7 .tot{position:absolute;right:0;bottom:4%;text-align:center;line-height:1.1;font-weight:900;font-size:13px;color:#b45309}.eq-mp .ar7 .tot b{display:block;font-size:24px;color:#0f172a}
.eq-ftb{margin-left:8px;border:1px solid #fcd34d;background:#fffbeb;color:#b45309;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:900;vertical-align:middle}
.eq-mp .st{display:flex;gap:6px;margin-bottom:5px;font-size:12px;font-weight:900}.eq-mp .st span{background:#f1f5f9;border-radius:999px;padding:2px 8px}
.eq-bx{position:relative}
.eq-fade{position:absolute;inset:0;z-index:15;background:rgba(2,6,23,.92);display:flex;align-items:center;justify-content:center;color:#fff;font-size:18px;font-weight:900;opacity:0;pointer-events:none;transition:opacity .45s}
.eq-fade.show{opacity:1;pointer-events:auto}
.eq-mps{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0 8px;padding:8px 12px;border-radius:14px;background:rgba(148,163,184,.15)}
.eq-mps .m{display:flex;flex-direction:column;line-height:1.25;min-width:0}.eq-mps .m small{font-size:12px;font-weight:800;opacity:.8}.eq-mps .m b{font-size:clamp(16px,5vw,21px);font-weight:900;white-space:nowrap}
.eq-mps .s{display:grid;grid-template-columns:auto auto;gap:2px 14px;font-size:13px;white-space:nowrap}.eq-mps .s b{font-weight:900}
.eq-row2{display:flex;gap:8px;align-items:stretch}.eq-bx .eq-row2 .btn{flex:1 1 0;width:auto;min-width:0;margin-left:0;margin-right:0;padding-left:6px;padding-right:6px}
.eq-mgoff{visibility:hidden!important;pointer-events:none!important}
.eq-mpf{position:sticky;bottom:-16px;display:flex;gap:8px;margin:12px -16px -16px;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #e2e8f0;z-index:2}
.eq-mpf button{flex:1;height:44px;border-radius:12px;border:0;font-size:15px;font-weight:900;color:#fff;background:linear-gradient(#f43f5e,#be123c)}.eq-mpf button+button{background:linear-gradient(#f59e0b,#b45309)}
.eq-cxl{position:fixed;z-index:20;width:200px;height:44px;border-radius:999px;border:3px solid #fff;background:#dc2626;color:#fff;font-size:14px;font-weight:900;box-shadow:0 6px 18px rgba(0,0,0,.45);display:none}
.eq-cxl.show{display:block;animation:eqpop .2s ease}
.eq-mx{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:17px;z-index:3}
.eq-chs button{display:block;width:100%;text-align:left;border:1px solid #e2e8f0;background:#fff;border-radius:10px;padding:7px 10px;margin-top:5px;font-size:13px;color:#0f172a}
.eq-chs button.now{border:2px solid #16a34a;background:#f0fdf4;font-weight:900}.eq-chs button small{display:block;color:#64748b;font-size:11px}
.eq-wara{z-index:4!important}.eq-wara.sub{z-index:3!important}.eq-wara .fc{font-size:52px}.eq-wara .bb{border-color:#7c3aed}.eq-wara .bb b{color:#7c3aed}.eq-wara .bb:after{border-top-color:#7c3aed}.eq-wara.sub .bb{font-size:13px;opacity:.92}.eq-wara.sub .fc{font-size:42px}
.eq-pp{font-size:30px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55));cursor:pointer}.eq-pp.done{opacity:.5;filter:grayscale(.6)}
.eq-poi{width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.92);border:2px solid #475569;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 2px 6px rgba(0,0,0,.35);cursor:pointer}
.eq-poi.hot{border-color:#ea580c;box-shadow:0 0 0 3px rgba(234,88,12,.5)}
.eq-md{position:absolute;inset:0;background:rgba(2,6,23,.55);display:none;align-items:center;justify-content:center;padding:10px;z-index:8}
.eq-md.show{display:flex}
.eq-btns{display:flex;gap:8px;margin-top:12px}
#eq-bx .eq-infob{display:block;width:100%;margin-top:10px;padding:9px 8px;border-radius:12px;border:1.5px solid #cbd5e1;background:#f8fafc;color:#1e3a8a;font-weight:800;font-size:13px;cursor:pointer}
.eq-btns>button.lt{text-align:left!important;justify-content:flex-start!important}
.eq-btns>button{flex:1 1 0;min-width:0;margin-top:0!important;min-height:54px;line-height:1.3;padding:8px 6px!important;font-size:14.5px!important;text-align:center!important;display:flex!important;align-items:center;justify-content:center}
.eq-scene{position:relative;width:calc(100% + 32px);margin:-16px -16px 10px;aspect-ratio:1/1;overflow:hidden;border-radius:18px 18px 0 0;background:#cbd5e1}
.eq-scene img{position:absolute;inset:0;width:100%;height:100%;display:block}
.eq-scene .whob{position:absolute;bottom:-2px;font-size:min(34vw,150px);width:1.25em;height:1.62em;line-height:1;transform:translateX(-50%);filter:drop-shadow(0 10px 10px rgba(0,0,0,.45));animation:eqwho .45s cubic-bezier(.2,1.4,.4,1)}.eq-scene .whob svg{position:absolute;left:0;bottom:0;width:100%;height:.875em;display:block}.eq-scene .whob .fc{position:absolute;left:50%;bottom:.62em;transform:translateX(-50%);font-size:.86em;line-height:1}
.eq-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px}.eq-chips span{padding:3px 10px;border-radius:999px;background:rgba(148,163,184,.25);font-weight:800}
.eq-scene .who{position:absolute;bottom:4%;font-size:min(34vw,150px);line-height:1;transform:translateX(-50%);filter:drop-shadow(0 10px 10px rgba(0,0,0,.45));animation:eqwho .45s cubic-bezier(.2,1.4,.4,1)}
.eq-scene .sh{position:absolute;bottom:3%;width:26%;height:5%;border-radius:50%;background:rgba(0,0,0,.35);transform:translateX(-50%)}
@keyframes eqwho{from{transform:translateX(-50%) translateY(40%) scale(.4);opacity:0}to{transform:translateX(-50%) translateY(0) scale(1);opacity:1}}
.eq-bx.scene .say i{display:none}.eq-bx.scene{max-width:430px;max-height:94vh}
.eq-bx .lead{font-size:16px;font-weight:900;text-align:center;margin:6px 0 2px;line-height:1.6}
#eq-flash{position:absolute;inset:0;z-index:9;background:#fff;opacity:0;pointer-events:none}
#eq-flash.on{animation:eqflash .5s ease}
@keyframes eqflash{0%{opacity:0}15%{opacity:.95}35%{opacity:.1}50%{opacity:.85}100%{opacity:0}}
.eq-bx{width:100%;max-width:520px;max-height:88vh;overflow:auto;background:#fff;color:#0f172a;border-radius:18px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.eq-bx h3{margin:0 0 6px;font-size:17px}.eq-bx .sub{color:#b45309;font-size:12px;font-weight:800}
.eq-bx p{margin:8px 0;line-height:1.7;font-size:14.5px}
.eq-bx .say{display:flex;gap:10px;align-items:flex-start}.eq-bx .say i{font-style:normal;font-size:44px;line-height:1}
.eq-bx .opt{display:block;width:100%;text-align:left;margin-top:8px;padding:11px 12px;border-radius:12px;border:2px solid #cbd5e1;background:#f8fafc;font-size:14.5px;font-weight:700;color:#0f172a}
.eq-bx .btn{display:block;width:100%;margin-top:10px;padding:12px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:900}
.eq-bx .btn.sec{background:#e2e8f0;color:#0f172a}.eq-bx .btn:disabled{opacity:.45}
.eq-bx .bar{height:12px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin:4px 0 10px}.eq-bx .bar i{display:block;height:100%;background:#f59e0b}
/* 縦書きの小説 */
#eq-nv{position:absolute;inset:0;z-index:9;display:none;background:var(--nv-bg,#f7f4ed);color:var(--nv-fg,#2b2723);font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS PMincho",serif}
#eq-nv.show{display:block}
#eq-nv .nv-sheet{position:absolute;left:18px;right:18px;top:calc(env(safe-area-inset-top,0px) + 30px);bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}
#eq-nv-vc .rg{position:absolute;top:0;overflow:hidden}
#eq-nv-art{position:absolute;left:0;right:0;top:0;height:34%;display:none;overflow:hidden;z-index:1;pointer-events:none}
#eq-nv-art img{width:100%;height:100%;object-fit:cover;display:block;transition:opacity .12s}
#eq-nv-art:after{content:"";position:absolute;left:0;right:0;bottom:0;height:22%;background:linear-gradient(rgba(0,0,0,0),var(--nv-bg,#f7f4ed))}
#eq-nv.art #eq-nv-art{display:block}#eq-nv.art.t #eq-nv-art{display:none}
#eq-nv.art .nv-sheet{top:calc(34% + 10px)}
#eq-nv-vc,#eq-nv-ms{writing-mode:vertical-rl;-webkit-writing-mode:vertical-rl;text-orientation:upright;font-size:19px;line-height:1.9;letter-spacing:.04em;word-break:break-word;overflow-wrap:break-word}
#eq-nv-vc{width:100%;height:100%;overflow:hidden;position:relative;z-index:3;pointer-events:none}
#eq-nv-ms{position:fixed;left:-99999px;top:0;visibility:hidden;width:auto}
#eq-nv h2{font-size:1.18em;font-weight:700;margin:0 0 0 .9em;border-right:2px solid var(--nv-ac,#7c5c3e);padding-right:.35em;color:var(--nv-ac,#7c5c3e)}
#eq-nv h3{font-size:1.05em;font-weight:700;margin:0 0 0 .6em;color:var(--nv-ac,#7c5c3e)}
#eq-nv p{margin:0}#eq-nv p.ind{text-indent:1em}
#eq-nv rt{font-size:.4em;line-height:1;letter-spacing:0}
#eq-nv .sw{display:inline-block;transform:rotate(90deg)}
#eq-nv strong{font-weight:700}
#eq-nv-title{display:none;position:absolute;inset:0;z-index:3;align-items:center;justify-content:center;background:var(--eq-title-bg,#000);color:var(--eq-title-fg,#fff);font-weight:800;pointer-events:none;writing-mode:horizontal-tb}
#eq-nv-title .bx{text-align:left;max-width:88%}
#eq-nv.t #eq-nv-title{display:flex}
#eq-nv-title .no{font-size:30px;letter-spacing:.2em;margin-bottom:.9em}
#eq-nv-title .ln{font-size:24px;letter-spacing:.08em;line-height:1.8;padding-left:2em}
#eq-nv.t{background:var(--eq-title-bg,#000)}#eq-nv.t #eq-nv-pg{display:none}
#eq-nv-h{display:none;position:absolute;left:18px;right:18px;top:calc(env(safe-area-inset-top,0px) + 34px);bottom:calc(env(safe-area-inset-bottom,0px) + 160px);overflow:auto;z-index:4;writing-mode:horizontal-tb;font-size:17px;line-height:1.85}
#eq-nv.hz #eq-nv-h{display:block}
#eq-nv.toc #eq-nv-art{display:none!important}#eq-nv.toc #eq-nv-h{bottom:calc(env(safe-area-inset-bottom,0px) + 130px)}
#eq-nv-h .eq-toc{padding-bottom:10px}#eq-nv-h .eq-toc-h{font-size:13px;font-weight:800;opacity:.75;margin-bottom:2px}#eq-nv-h .eq-toc-t{font-size:22px;font-weight:900;letter-spacing:.3em;margin-bottom:10px}#eq-nv-h .eq-toc button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid rgba(127,127,127,.3);background:none;color:inherit;font:inherit;font-size:15px;font-weight:800;line-height:1.4;padding:8px 2px;cursor:pointer}#eq-nv-h .eq-toc button small{display:block;font-size:12px;font-weight:600;opacity:.8}#eq-nv-h .eq-toc-m{font-size:12px;opacity:.7;margin-top:10px}#eq-nv.hz .nv-sheet{visibility:hidden}
#edo-quest.eq-ro{background:#000}#edo-quest.eq-ro > :not(#eq-nv){display:none!important}#edo-quest.eq-ro #eq-nv{display:block}
#eq-nv .nv-z{position:absolute;top:0;bottom:0;z-index:2}
#eq-nv .nv-zl{left:0;width:50%}#eq-nv .nv-zr{right:0;width:50%}
#eq-nv-x{position:absolute;top:calc(env(safe-area-inset-top,0px) + 10px);right:10px;z-index:8;width:42px;height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.6);background:rgba(15,23,42,.72);color:#fff;font-size:20px;display:none}
#eq-nv.cl #eq-nv-x{display:block}
#eq-nv-pg{position:absolute;right:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 4px);font-size:12px;opacity:.55;z-index:4;pointer-events:none}
#eq-nv-hint{display:none}
/* 小説の上のウィンドウ（謎解き・結果） */
#eq-roll{position:absolute;inset:0;z-index:30;background:#0b0a08!important;color:#f5eedc!important;overflow:hidden;opacity:0;transition:opacity .5s;font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif}
#eq-roll.show{opacity:1}
#eq-roll .roll{position:absolute;left:0;right:0;top:0;text-align:center;padding:0 24px}
#eq-roll .t{font-size:26px;font-weight:700;line-height:1.5;margin-bottom:60px;color:#f3d48a!important}#eq-roll .t small{font-size:15px;color:#e8dcc0!important}
#eq-roll .sc{margin:0 auto 54px;max-width:420px}#eq-roll .h{font-size:13px;letter-spacing:.4em;color:#c9a35a!important;margin-bottom:14px}
#eq-roll .r{display:flex;justify-content:space-between;gap:12px;font-size:16px;line-height:2}#eq-roll .r span:last-child{font-size:12px;color:#b8ad95;align-self:center}
#eq-roll .end{font-size:20px;margin:40px 0 0;color:#f3d48a!important}
#eq-roll .skip{position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));border:1px solid rgba(245,238,220,.4)!important;background:rgba(0,0,0,.4)!important;color:#f5eedc!important;border-radius:20px;padding:8px 16px;font-size:13px}
.eq-vote{width:100%;border-collapse:collapse;margin:10px 0;font-size:14px}.eq-vote th,.eq-vote td{padding:7px 6px;border-bottom:1px solid #e2e8f0;white-space:nowrap}.eq-vote th{font-size:13px;color:#475569;text-align:right}.eq-vote td{text-align:right;font-variant-numeric:tabular-nums}.eq-vote td:first-child{text-align:left;white-space:normal;font-size:13px;color:#334155}.eq-vote td.w{font-weight:900;color:#b45309}
.eq-bus-seq{display:flex;flex-direction:column;gap:6px;max-height:56vh;overflow:auto;padding:2px}.eq-bus-seq .opt{display:flex;align-items:center;gap:8px;text-align:left;margin:0}.eq-bus-seq .opt small{margin-left:auto;font-size:11px;color:#64748b;white-space:nowrap}.eq-bus-seq .opt.off{opacity:.45}.eq-bus-no{flex:none;min-width:34px;font-size:11px;font-weight:900;color:#2563eb}.eq-bus-here{padding:10px 12px;border-radius:14px;background:#fef3c7;border:2px solid #f59e0b;font-weight:900;display:flex;align-items:center;gap:8px}.eq-bus-here small{margin-left:auto;font-size:11px;color:#b45309}
.eq-p2{margin:10px 0;text-align:left}.eq-p2>div{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:#f1f5f9;margin:6px 0;font-size:13px}.eq-p2>div.ok{background:#dcfce7}.eq-p2 b{white-space:nowrap}
#eq-win{position:absolute;inset:0;z-index:10;display:none;align-items:center;justify-content:center;background:rgba(43,39,35,.45);padding:16px}
#eq-win.show{display:flex}
#eq-win .wb{width:100%;max-width:440px;max-height:84vh;overflow:auto;background:#fffdf8;color:#2b2723;border:2px solid #7c5c3e;border-radius:16px;padding:18px 16px;box-shadow:0 14px 40px rgba(0,0,0,.35);font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;font-size:16px;line-height:1.8}
#eq-win .ws{color:#7c5c3e;font-size:13px;font-weight:700;letter-spacing:.08em}
#eq-win h3{font-size:18px;margin:.3em 0 .7em;line-height:1.6}
#eq-win p{margin:.5em 0}
#eq-win .wo{display:block;width:100%;text-align:left;margin-top:9px;font-family:inherit;font-size:15.5px;line-height:1.6;padding:11px 13px;border:1.5px solid #7c5c3e;border-radius:10px;background:rgba(124,92,62,.08);color:#4a3726;font-weight:700}
#eq-win .wo.ok{background:#dcfce7;border-color:#16a34a;color:#166534}#eq-win .wo.ng{background:#fee2e2;border-color:#dc2626;color:#991b1b}
#eq-win .wo.go{background:#7c5c3e;color:#f7f4ed;text-align:center}#eq-win .wo.mini{background:#f59e0b;border-color:#b45309;color:#1e293b;text-align:center}
body.edo-quest-open .edo-hand{display:none!important}
body.edo-quest-open #edo-tutorial{display:none!important}
/* 施設の詳細（双六と同じ施設情報）を、クエストの上に出します。レビューの入力（2147483250）などは、さらにその上 */
body.edo-quest-open #facility-modal{z-index:2147483200!important}`;
    document.head.appendChild(st);
  }
  function el(){
    let o = $('edo-quest'); if(o) return o;
    css();
    o = document.createElement('div'); o.id = 'edo-quest';
    o.innerHTML = `<div id="eq-map"></div>
<div class="eq-credit" id="eq-credit">地理院タイル・3D都市モデル（国交省）・出典</div><div class="edo-clock eq-clock" id="eq-clock" data-edo-norc="1"></div><div class="sticker-btn eq-here" id="eq-here"><b>現在地:</b> <span>-</span></div><div class="eq-top"><div class="sticker-btn eq-tt" id="eq-tt"></div><button type="button" class="sticker-btn eq-tb" id="eq-bgm" title="BGM ON/OFF">♫︎</button><button type="button" class="sticker-btn eq-tb" id="eq-fs" title="全画面モード"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg></button></div>
<div class="eq-nav"><div class="eq-arrow" id="eq-arrow"><i>⬆</i></div><div class="eq-navt" id="eq-navt"></div></div>
<div class="eq-mini" id="eq-minimap"><img id="eq-mimg" alt="江戸川区のちず" referrerpolicy="no-referrer" src="${MINI_IMG}"><canvas id="eq-mc"></canvas><span class="zl" id="eq-mzl">拡大</span></div>
<div class="eq-hud" id="eq-hud"></div>
<div class="eq-foot" id="eq-foot">
 <button type="button" class="eq-my" id="eq-my"><span class="av" id="eq-my-av"></span><span class="pt" id="eq-my-pt"></span><span class="tx"><small>マイページ</small><b id="eq-my-nm"></b><em id="eq-my-rc"></em></span></button>
 <div class="eq-rb"><button type="button" class="b1" id="eq-bag">🎒 アイテム<i id="eq-bag-n"></i></button><button type="button" class="b2" id="eq-auto">🚗 自動運転 ON</button></div>
 <div class="eq-cards" id="eq-cards"></div>
 <div class="eq-r3"><button type="button" class="eq-back" id="eq-back">🎲 江戸川すごろく</button><div class="eq-dest" id="eq-dest"></div></div>
</div>
<button type="button" class="eq-near" id="eq-near"></button>

<button type="button" class="eq-turn l" id="eq-turnL">⬅️<small></small></button><button type="button" class="eq-turn r" id="eq-turnR">➡️<small></small></button>
<button type="button" class="eq-go" id="eq-go" aria-label="前進（押しているあいだ進む）">前進</button><div class="eq-swipe" id="eq-swipe">↔ 左右にスワイプで向きを変える</div>
<div id="eq-smoke"></div><div id="eq-flash"></div><div id="eq-drone"></div>
<div class="eq-md" id="eq-md"><div class="eq-bx" id="eq-bx"></div></div>
<div id="eq-nv"><div id="eq-nv-art"><img alt=""></div><div id="eq-nv-title"></div><div class="nv-sheet"><div id="eq-nv-vc"></div></div><div id="eq-nv-h"></div><div class="nv-z nv-zl" id="eq-nv-l"></div><div class="nv-z nv-zr" id="eq-nv-r"></div><div id="eq-nv-pg"></div><div id="eq-nv-hint"></div><button type="button" class="eq-go" id="eq-nv-go" aria-label="次のページ">次頁</button><button type="button" class="eq-nv-x" id="eq-nv-x" aria-label="閉じる">✕</button><div id="eq-nv-ms"></div><div id="eq-win"><div class="wb" id="eq-wb"></div></div></div>`;
    document.body.appendChild(o);
    $('eq-bag').onclick = () => bag();
    $('eq-bgm').onclick = () => { try{ app.toggleBGM && app.toggleBGM(); }catch(e){} bgmLabel(); };
    $('eq-fs').onclick = () => { try{ const fs = document.fullscreenElement || document.webkitFullscreenElement; if(fs){ (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else if(app.toggleFullscreen) app.toggleFullscreen(); else app.tryFullscreen && app.tryFullscreen(); }catch(e){} setTimeout(() => { layoutMini(); syncHead(); }, 400); };
    $('eq-md').addEventListener('click', e => { if(e.target === $('eq-md') && $('eq-md').dataset.out) unmodal(); });
    $('eq-dest').onclick = () => { if(!blocked() && MAP) drone(CH[S.ch]); };   // 双六と同じく、目的地のドローン撮影
    $('eq-auto').onclick = () => { S.auto = !autoOn(); if(!S.auto) autoStop(); save(); autoLabel(); toast(S.auto ? '🚗 自動運転 ON：困りごと・物々交換・タダ券のカードをタップすると、そこまで自動で進みます' : '🚗 自動運転 OFF'); };
    $('eq-my').onclick = () => myPage();
    $('eq-back').onclick = async () => { close(); await resumeSugoroku(); };   // 江戸川すごろく（前回の続きから）
    $('eq-near').onclick = () => { if(NEAR) NEAR.f(); };
    $('eq-turnL').onclick = () => doTurn('left'); $('eq-turnR').onclick = () => doTurn('right');
    window.addEventListener('resize', () => { if(OPEN){ layoutMini(); drawMini(); syncHead(); } });
    // 背景色（テーマ）を変えたら、その場でクエストの見た目にも反映します（占い館のラッキーカラー・設定の背景色の選択）
    try{ new MutationObserver(() => { if(!OPEN) return; requestAnimationFrame(() => { syncHead(); setTimeout(syncHead, 350); setTimeout(syncHead, 900); if(NV && !$('eq-nv').classList.contains('t')) nvTheme(true); }); }).observe(document.body, { attributes:true, attributeFilter:['data-edo-theme'] }); }catch(e){}
    $('eq-minimap').onclick = () => { $('eq-minimap').classList.toggle('big'); setTimeout(drawMini, 220); };
    $('eq-mimg').addEventListener('error', () => { $('eq-minimap').classList.add('noimg'); drawMini(); });
    $('eq-mimg').addEventListener('load', drawMini);
    $('eq-nv-x').onclick = ev => { ev.stopPropagation(); closeNovel(); unwin(); if(OPEN) nearCheck(); };
    $('eq-nv-l').onclick = nvNext; $('eq-nv-r').onclick = nvPrev;
    let sx = 0, sy = 0;
    $('eq-nv').addEventListener('touchstart', e => { if(e.touches.length === 1){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive:true });
    $('eq-nv').addEventListener('touchend', e => { const t = e.changedTouches[0]; if(!t) return; const dx = t.clientX - sx, dy = t.clientY - sy; if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)){ dx > 0 ? nvNext() : nvPrev(); } }, { passive:true });
    // 前進：赤い◯を押しているあいだ進みます
    const go = $('eq-go');
    go.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if(DRONING){ DRONE_SKIP = true; return; } try{ go.setPointerCapture(e.pointerId); }catch(_){} go.classList.add('on'); holdStart('up'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => go.addEventListener(t, () => { go.classList.remove('on'); holdStop(); }));
    go.addEventListener('contextmenu', e => e.preventDefault());
    // 次頁
    const ng = $('eq-nv-go');
    ng.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ng.classList.add('on'); nvNext(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => ng.addEventListener(t, () => ng.classList.remove('on')));
    ng.addEventListener('click', e => e.stopPropagation());
    // 地図：左右にスワイプして向きを変える（指を左へすべらせると右を向きます。ストリートビューと同じ）
    const mp = $('eq-map'); let sw = null;
    mp.addEventListener('pointerdown', e => { if(e.button > 0) return; sw = { x:e.clientX, y:e.clientY, h:S.head || 0, drag:false, id:e.pointerId }; });
    mp.addEventListener('pointermove', e => {
      if(!sw || e.pointerId !== sw.id || blocked()) return;
      const dx = e.clientX - sw.x;
      if(!sw.drag && Math.abs(dx) > 10){ sw.drag = true; mp.__drag = true; try{ mp.setPointerCapture(e.pointerId); }catch(_){} }
      if(sw.drag){ S.head = ((sw.h - dx * .35) % 360 + 360) % 360; paintMe(0); $('eq-swipe').classList.add('off'); }
    });
    const swEnd = e => { if(sw && sw.drag){ e.preventDefault(); e.stopPropagation(); save(); setTimeout(() => { mp.__drag = false; }, 80); } sw = null; };
    mp.addEventListener('pointerup', swEnd); mp.addEventListener('pointercancel', () => { sw = null; });
    mp.addEventListener('click', e => { if(mp.__drag){ e.stopPropagation(); } }, true);
    return o;
  }
  const KEYS = { ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right' };
  window.addEventListener('keydown', e => {
    if(!OPEN) return;
    if(NV){ if(e.key === 'ArrowLeft'){ nvNext(); e.preventDefault(); } else if(e.key === 'ArrowRight'){ nvPrev(); e.preventDefault(); } return; }
    if(e.key === 'Enter' && NEAR && !blocked()){ NEAR.f(); return; }
    const k = KEYS[e.key]; if(!k || e.repeat) return; e.preventDefault(); holdStart(k);
  });
  window.addEventListener('keyup', e => { if(OPEN && KEYS[e.key]) holdStop(); });
  // 最後に並んだ2つ（短ければ3つ）のボタンは横並びに
  function rowButtons(b){
    const kids = [...b.children]; let i = kids.length;
    while(i > 0 && kids[i - 1].tagName === 'BUTTON') i--;
    const tail = kids.slice(i);
    if(tail.length < 2 || tail.length > 3) return;
    if(tail.length === 3 && tail.some(x => x.textContent.replace(/\s/g, '').length > 9)) return;
    const row = document.createElement('div'); row.className = 'eq-btns'; tail.forEach(x => { const lines = x.innerHTML.split(/<br\s*\/?>/i).map(h => h.replace(/<[^>]*>/g, '').replace(/\s|&nbsp;/g, '').length); if(Math.max(...lines) > 9) x.classList.add('lt'); row.appendChild(x); }); b.appendChild(row);   // 1行が長いボタンだけ左揃え（2行に分けた短いボタンは中央）
  }
  // 遭遇中は、上に場面の絵（正方形）と住民を出します
  let SCENE = null;
  // 顔・頭だけの絵文字（😀🥸👶🧒🧑🧓🧔👼 など）には、首と胸までの体（服10種類×色10色）を付けます。全身・上半身の絵文字（🧑‍💼🕴️ など）はそのまま
  //   体の部品は、ホテル・診療所のミニゲームと共通（games/mg/edo-body.js の EdoBody）
  const isFace = f => !!(window.EdoBody && window.EdoBody.isHead(f));
  const bodySvg = seed => window.EdoBody ? window.EdoBody.svg(seed) : '';
  const hashStr = t => { let h = 7; for(const ch of String(t)) h = (h * 31 + ch.codePointAt(0)) | 0; return h; };
  function sceneHtml(sc){
    if(!sc.face) return '<div class="eq-scene"><img src="' + esc(sc.img) + '" alt=""></div>';
    const who = isFace(sc.face) ? '<span class="whob" style="left:' + sc.x + '%">' + bodySvg(sc.body != null ? sc.body : hashStr(sc.face + (sc.name || '') + sc.x)) + '<span class="fc">' + sc.face + '</span></span>' : '<span class="who" style="left:' + sc.x + '%">' + sc.face + '</span>';
    return '<div class="eq-scene"><img src="' + esc(sc.img) + '" alt="">' + (isFace(sc.face) ? '' : '<span class="sh" style="left:' + sc.x + '%"></span>') + who + '</div>';   // 体のある人は、体を絵のいちばん下までぴったり付けます（影はなし）
  }
  function modal(html, bind){
    holdStop();
    const m = $('eq-md'), b = $('eq-bx');
    const keep = SCENE && b.querySelector('.eq-scene') && b.classList.contains('scene');
    const sc = keep ? b.querySelector('.eq-scene') : null;
    b.innerHTML = (SCENE && !keep ? sceneHtml(SCENE) : '') + nm(html);
    if(sc){ b.insertBefore(sc, b.firstChild); }
    b.classList.toggle('scene', !!SCENE);
    m.classList.add('show'); b.scrollTop = 0;
    rowButtons(b);
    // 施設をタップして出したウィンドウには「施設の詳細」（双六と同じ施設情報：診療時間・写真・営業時間・レビュー など）
    const ip = INFO_P; INFO_P = null;
    if(ip && Date.now() - ip.t < 4000 && facOk(ip.p)){ const ib = document.createElement('button'); ib.type = 'button'; ib.className = 'eq-infob'; ib.textContent = ip.p.e === '🚏' ? 'ℹ️ バス停の詳細（時刻表・レビュー）' : ip.p.e === '🚉' ? 'ℹ️ 駅の詳細（レビュー）' : 'ℹ️ 施設の詳細（営業時間・写真・レビュー）'; ib.onclick = () => facOpen(ip.p); b.appendChild(ib); }
    if(bind) bind(b);
  }
  // ---------- 施設の詳細：双六モードと同じ画面（施設情報のモーダル）を、クエストの上に開きます ----------
  let INFO_P = null;
  const facOk = p => !!(p && p.name && typeof app.showFacilityDetail === 'function');
  async function facOpen(p){
    if(!facOk(p)) return false;
    holdStop(); if(AUTO) autoStop();
    try{ if(p.e === '🚏' && app.loadBusStopData) await app.loadBusStopData(); }catch(e){}
    try{ app.showFacilityDetail({ name:p.name, lat:p.lat, lng:p.lng, emoji:p.e }, p.e === '🚏' ? { heading:'🚏 バス停' } : {}); }catch(e){ console.warn('[quest facility]', e); return false; }
    const m = document.getElementById('facility-modal');
    return !!(m && !m.classList.contains('hidden'));
  }
  // 閉じたら、近くのボタン（「◯◯を渡す」「◯◯に入る」など）を今の状態に合わせて出し直します（用事が済んだボタンが残らないように）
  // 右上の✕・枠の外のタップで閉じるモーダル
  const xClose = b => { const x = b.querySelector('#eq-mx'); if(x) x.onclick = unmodal; $('eq-md').dataset.out = '1'; };
  const unmodal = () => { $('eq-md').classList.remove('show'); delete $('eq-md').dataset.out; SCENE = null; $('eq-bx').classList.remove('scene'); try{ if(OPEN && S.pos) nearCheck(); }catch(e){} };
  // 小説の上のウィンドウ
  function win(html, buttons){
    const w = $('eq-win'), b = $('eq-wb');
    b.innerHTML = nm(html) + buttons.map((x, i) => '<button type="button" class="wo' + (x.cls ? ' ' + x.cls : '') + '" data-i="' + i + '">' + hText(nm(x.t)).replace(/\n/g, '<br>') + '</button>').join('');
    b.querySelectorAll('.wo').forEach(o => o.onclick = ev => { ev.stopPropagation(); buttons[+o.dataset.i].f(o); });
    rowButtons(b);
    w.classList.add('show'); b.scrollTop = 0;
  }
  const unwin = () => $('eq-win').classList.remove('show');
  const blocked = () => BUSY || RIDING || MG_ON || !S.pos || $('eq-md').classList.contains('show') || !!NV || $('eq-smoke').classList.contains('show') || $('eq-drone').classList.contains('show');
  function avatarHtml(){
    if(S.truckOn) return '🚚';
    if(S.bikeOn) return '🚲';
    let v = '🧑'; try{ const p = app.getUserProfile && app.getUserProfile(); v = (p && (p.avatarValue || p.avatar)) || v; }catch(e){}
    v = String(v);
    return /^(https?:|data:|blob:|\.?\/)/.test(v) ? '<img src="' + esc(v) + '" alt="">' : esc(v);
  }
  // ---------- 双六のプレーヤー（所持金・知力・財力・体力・運）をそのまま使います ----------
  // 自分のプレーヤー（散歩モードと同じ決め方。ロビー中・通信対戦の参加者側は null）
  function me(){
    try{
      const lob = document.getElementById('lobby-screen'); if(lob && !lob.classList.contains('hidden')) return null;
      if(app.isMultiplayer && !app.isHost && !app.myUid) return null;
      const ps = app.players || [];
      return ps.find(r => r && !r.isCpu && !r.remoteHuman && !r.isRemote && (!app.myUid || r.uid === app.myUid)) || null;
    }catch(e){ return null; }
  }
  const yen = n => { try{ if(app.formatMoneyMan) return app.formatMoneyMan(n); }catch(e){} return '¥' + Math.round(n).toLocaleString(); };
  const money = () => { const p = me(); return p ? Number(p.money) || 0 : S.money; };
  function syncGame(){ try{ app.updateHUD && app.updateHUD(); }catch(e){} try{ app.saveGameState && app.saveGameState(); }catch(e){} }
  function pay(n){ const p = me(); if(money() < n) return false; if(p){ p.money = (Number(p.money) || 0) - n; syncGame(); } else S.money -= n; return true; }
  function earn(n){ const p = me(); if(p){ p.money = (Number(p.money) || 0) + n; syncGame(); } else S.money += n; }
  const STAT_NAME = { intelligence:'知力', wealth:'財力', stamina:'体力', luck:'運' };
  // 能力値を変えて、「知力+2」のような文字を返します（双六の能力値の上がり方のまま）
  function stat(k, d){
    const p = me(); if(!p || !app.adjustPlayerStat) return '';
    let real = 0; try{ real = app.adjustPlayerStat(p, k, d, false) || 0; }catch(e){ return ''; }
    syncGame();
    return real ? STAT_NAME[k] + (real > 0 ? '+' : '') + (Math.round(real * 10) / 10) : '';
  }
  const statLine = arr => { const t = arr.filter(Boolean); return t.length ? '<p>📈 ' + esc(t.join('・')) + '</p>' : ''; };
  // ---------- 江戸川双六占い館（双六と同じ今日の占い） ----------
  function fortune(){ try{ return (app.todayFortune && app.todayFortune()) || null; }catch(e){ return null; } }
  // ラッキーカラー：双六と同じく、テーマの色が今日のラッキーカラーのとき（認知度3倍）
  function luckyColorOn(){ try{ return !!(app.fortuneLuckyThemeOn && app.fortuneLuckyThemeOn()); }catch(e){ return false; } }
  function addRecog(ar, n){
    let v = n > 0 && luckyColorOn() ? n * 3 : n;
    if(v > 0 && waraLap() >= 2) v = Math.round(v * (1 + waraLap() * .1));   // 2周目は＋20%、3周目は＋30%…
    S.recog[ar] = Math.max(0, (S.recog[ar] || 0) + v);
    if(!S.recog7) S.recog7 = {}; const k = area7(S.pos); S.recog7[k] = Math.max(0, (S.recog7[k] || 0) + v);   // マイページの地区ごとの認知度
    if(v > 0) badgeCheck();   // バッジ「認知」
    return v;
  }
  const rtxt = v => '+' + v + (luckyColorOn() && v > 0 ? '（ラッキーカラーで3倍）' : '');
  const fItem = () => { const f = fortune(); return f ? String(f.item || '').replace(/\uFE0F/g, '') : ''; };
  const bikeDay = () => fItem() === '🚲';
  const truckDay = () => fItem() === '🚗';
  const DIRDEG = { 北:0, 北東:45, 東:90, 南東:135, 南:180, 南西:225, 西:270, 北西:315 };
  const luckyDir = () => { const f = fortune(); const d = f && DIRDEG[String(f.dir || '').replace(/[^北東南西]/g, '')]; return d == null ? null : d; };
  function fortuneHtml(){
    const f = fortune(); if(!f) return '<p>今日の占いを読みこめませんでした（通信できるときに、双六の「占い館」をひらくと読みこまれます）。</p>';
    const it = fItem(), ld = luckyDir();
    return '<p>' + esc(f.text || '') + '</p>' +
      '<p>🎨 <b>ラッキーカラー：' + esc(f.color) + '</b><br>' + (luckyColorOn() ? '今のテーマの色と同じ！ 今日は<b>認知度が3倍</b>。' : 'テーマの色を' + esc(f.color) + 'にすると、認知度が3倍になります。') + '</p>' +
      '<p>🎒 <b>ラッキーアイテム：' + esc(it || '－') + '</b><br>' + (it === '🚲' ? '今日は<b>レンタサイクル🚲</b>が使えます（歩くより速い）。' : it === '🚗' ? '今日は<b>ヒロシの軽トラ🚚</b>が使える日（自転車よりもっと速い）。' : '今日は乗りものの特典はありません。') + '</p>' +
      '<p>🧭 <b>ラッキー方角：' + esc(f.dir || '－') + '</b><br>' + (ld == null ? '' : '困りごとの行き先（病院・お店）は、なるべく' + esc(f.dir) + 'のほうにあります。') + '</p>';
  }
  function showFortune(back){ modal('<div class="sub">🔯 江戸川双六占い館・今日の占い</div>' + fortuneHtml() + '<button type="button" class="btn" id="eq-ok">' + (back ? 'マイページにもどる' : 'OK') + '</button>', b => b.querySelector('#eq-ok').onclick = () => { unmodal(); if(back) myPage(); }); }
  function hud(){
    const c = CH[S.ch] || CH[CH.length - 1];
    { const tt = $('eq-tt'), h = '<b>' + esc(nm(c.title)) + '</b>'; if(tt.innerHTML !== h){ tt.innerHTML = h; fitTitle(); } }
    const r = S.recog;
    const pl = me(), st = pl && pl.stats;
    $('eq-hud').innerHTML = '<span>' + (pl ? esc((pl.vehicle && pl.vehicle.emoji) || '👤') + ' <b>' + esc(pl.name || '') + '</b> ' : '') + '💴<b>' + esc(yen(money())) + '</b></span>' + (fortune() ? '<span>🔯 ' + esc(fortune().color) + (luckyColorOn() ? '(3倍)' : '') + '・' + esc(fItem() || '－') + '・' + esc(fortune().dir || '') + '</span>' : '') + '<i class="br"></i>' + (st ? '<span>知<b>' + Math.round(st.intelligence || 0) + '</b> 財<b>' + Math.round(st.wealth || 0) + '</b> 体<b>' + Math.round(st.stamina || 0) + '</b> 運<b>' + Math.round(st.luck || 0) + '</b></span>' : '') + '<span>認知 北<b>' + r.north + '</b> 中<b>' + r.center + '</b> 南<b>' + r.south + '</b>・🧭<b>' + S.hint + '</b>/3・🤝<b>' + S.helped + '</b></span>' + (RT.fail && !RT.ok ? '<span>⚠️ 道のデータを取得できません</span>' : '');
    // 乗りものは自動：占いが🚗の日は🚚（ガソリンがあるあいだ）、🚲の日は自転車
    S.truckOn = truckAvail() && S.fuel > 0; S.bikeOn = !S.truckOn && bikeDay();
    goLabel();
    if(S.task && S.pos && S.task.at) routeAdd(S.pos, S.task.at, true, 'to>' + S.task.at.lat.toFixed(5) + ',' + S.task.at.lng.toFixed(5));
    { const cp = cpNear(); if(cp && S.pos) routeAdd(S.pos, cp, true, 'to>' + cp.lat.toFixed(5) + ',' + cp.lng.toFixed(5)); }
    if(S.pos && waraVisible().length){ const wp = waraPos(S.wara.i); if(dist(wp, S.pos) < 1500 && inArea(wp)) routeAdd(S.pos, wp, true, 'wara>' + S.wara.i); }
    tasksPanel();
  }

  // ---------- 章で歩ける範囲（章の順番どおり。ほかのエリアには行けない） ----------
  function startOf(i){ return i === 0 ? (PART === 2 ? P.yu : P.nishikasaiSta) : CH[i - 1].to; }
  function area(){
    const c = CH[S.ch], a = startOf(S.ch), b = c.to;
    const ctr = { lat:(a.lat + b.lat) / 2, lng:(a.lng + b.lng) / 2 };
    return { c:ctr, r:dist(a, b) / 2 + 1200 };
  }
  // 章の範囲で、しかも江戸川区の中だけ（橋を渡って区外へは出られません）
  const inArea = p => (window.__EQ_NOAREA || waraLap() >= 2 || dist(p, area().c) <= area().r) && wardOk(p);   // 物々交換の2周目からは、エリアの制限なし（エンドレス）
  const waraLap = () => (S && S.wara && S.wara.lap) || 1;
  function wardOk(p){ try{ return !window.__EDOGAWA_IN_WARD || window.__EDOGAWA_IN_WARD(p.lat, p.lng); }catch(e){ return true; } }
  // 目的地のヒント：ヒントが増えるほど、矢印が目的地に近づきます（最初はおおまかな方向だけ）
  const HINT_ERR = [520, 260, 110, 0];
  function hintTarget(){
    const c = CH[S.ch], e = HINT_ERR[Math.min(3, S.hint)], ang = ((S.ch * 137) % 360) * Math.PI / 180;
    return { lat:c.to.lat + e / 111000 * Math.cos(ang), lng:c.to.lng + e / (111000 * Math.cos(rad(c.to.lat))) * Math.sin(ang) };
  }
  const DIR8 = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
  const dir8 = b => DIR8[Math.round(((b % 360) + 360) % 360 / 45) % 8];
  function setArrow(id, target){
    const a = $(id); if(!target){ a.style.display = 'none'; return; }
    a.style.display = '';
    const rel = (bearing(S.pos, target) - (S.head || 0) + 360) % 360;
    a.querySelector('i').style.transform = 'rotate(' + Math.round(rel) + 'deg)';
  }
  // 「前進」の右：いま受けている用事（最大2件）。矢印と距離つき
  // フッター：双六と同じ並び（マイページ・前進・アイテム／小説、4枚のカード、江戸川すごろく／目的地）
  // タダ券（何枚でも。いちばん近いお店を優先）
  const CP_MAX = 9;
  const cpHas = name => (S.coupons || []).some(c => c.name === name);
  const cpNear = () => { const L = S.coupons || []; if(!L.length || !S.pos) return L[0] || null; return L.slice().sort((a, b) => dist(a, S.pos) - dist(b, S.pos))[0]; };
  const kmTxt = d => d >= 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d) + 'm';
  function tasksPanel(){
    const box = $('eq-cards'); if(!box || !S.pos) return;
    const c = CH[S.ch] || CH[CH.length - 1], t = S.task, exact = S.found || S.hint >= 3;
    const cards = [];
    // ① 本編の目的地
    { const p = exact ? c.to : hintTarget(), d = dist(S.pos, p); cards.push({ col:'#22c55e', ic:'🏁', main:1, p, jump:c.to, ds:exact ? kmTxt(Math.round(d / 10) * 10) : '約' + kmTxt(Math.max(100, Math.round(d / 100) * 100)), tx:c.to.name, f:() => toast('🏁 ' + c.to.name + (exact ? '' : '（町の人にヒントを聞こう 🧭' + S.hint + '/3）')) }); }
    // ② 物々交換の人
    if(waraVisible().length){ const j = S.wara.i, last = j === WARA.length - 1, p = waraPos(j); cards.push({ col:'#a855f7', ic:WARA[j][5], p, ds:kmTxt(dist(S.pos, p)), tx:last ? '冷たい水' : waraCur()[1], f:() => toast(WARA[j][5] + 'のために「' + (last ? '冷たい水' : waraCur()[1]) + '」を渡そう') }); }
    else cards.push({ col:'#a855f7', ic:waraOn() ? waraCur()[0] : '🤝', off:1, ds:'', tx:waraOn() ? waraCur()[1] : '物々交換 達成！', f:() => toast(waraOn() ? (waraSkipped() ? waraHint().replace(/[「」]/g, '') : '困っている人は、このあたりにはいないみたい') : '1本の水から始まった50の奇蹟！') });
    // ③ 困りごと
    if(t){ const p = t.type === 'errand' && t.step === 'bring' ? t.home : t.at; cards.push({ col:'#f97316', ic:t.who, p, task:1, ds:kmTxt(dist(S.pos, p)), tx:t.type === 'escort' ? '🏥 ' + t.name + 'へ' : t.step === 'buy' ? t.kind + (KIND_NAME[t.kind] || 'お店') + 'で' + t.what : t.what + 'を届ける', f:() => quitTask() }); }
    else cards.push({ col:'#f97316', ic:'🙋', off:1, ds:'', tx:'困りごと なし', f:() => toast('歩いていると、困っている人に出会います') });
    // ④ タダ券
    const cpn = cpNear();   // タダ券は、いまの場所からいちばん近いお店を出します
    if(cpn) cards.push({ col:'#14b8a6', ic:'🍽', p:cpn, ds:kmTxt(dist(S.pos, cpn)), tx:cpn.name + (S.coupons.length > 1 ? '（ほか' + (S.coupons.length - 1) + '枚）' : ''), f:() => toast('🍽 ' + cpn.name + 'でタダ券を使おう') });
    else cards.push({ col:'#14b8a6', ic:'🎫', off:1, ds:'', tx:'タダ券 なし', f:() => toast('お礼にタダ券をもらえることがあります') });
    const key = cards.map(x => x.ic + x.tx + (x.off ? 0 : 1)).join('|');
    if(box._k !== key){
      box._k = key;
      box.innerHTML = cards.map((x, i) => '<div class="eq-card' + (x.off ? ' off' : '') + '" style="--c:' + x.col + '" data-i="' + i + '"><div class="hd"><span class="ic">' + x.ic + '</span>' + (x.p ? '<i class="ar">⬆</i>' : '') + '</div><div class="ds"></div><div class="tx">' + esc(x.tx) + '</div></div>').join('');
      box.querySelectorAll('.eq-card').forEach(e => e.onclick = ev => { ev.stopPropagation(); if(blocked()) return; const x = box._C[+e.dataset.i]; if(x.task && S.task && !autoOn()){ showCancel(e); return; } cardTap(x, e); });
    }
    box._C = cards;
    cards.forEach((x, i) => {
      const e = box.children[i]; if(!e) return;
      e.querySelector('.ds').textContent = x.ds;
      const ar = e.querySelector('.ar'); if(ar && x.p) ar.style.transform = 'rotate(' + Math.round((bearing(S.pos, x.p) - (S.head || 0) + 360) % 360) + 'deg)';
    });
    footInfo();
  }
  // カードをタップ：自動運転ONなら、そこまで自動で進みます（本編はオートマチケットを使うときだけ）。OFFなら、地図で行き先を見せます
  function cardTap(x, el){
    if(!x.p){ x.f(); return; }
    if(AUTO && AUTO.key === x.ic + x.tx){ autoStop(); toast('🚗 自動運転を止めました'); return; }
    if(autoOn()){
      if(x.main){
        const n = S.items.autoTicket | 0;
        if(n > 0) return modal('<p>🎟️ <b>オートマチケット</b>を使いますか？（のこり ' + n + '枚）</p><p style="font-size:13px;color:#475569">本編の目的地「' + esc(x.tx) + '」まで、自動運転で進みます。</p><div class="eq-row2"><button type="button" class="btn" id="eq-yes">使う</button><button type="button" class="btn sec" id="eq-no">使わない</button></div>', b => {
          b.querySelector('#eq-no').onclick = () => { unmodal(); peek(x.jump || x.p, x.ic, x.tx); };
          b.querySelector('#eq-yes').onclick = () => { unmodal(); S.items.autoTicket = n - 1; save(); bagCount(); autoGo(x.jump || x.p, x.tx, x.ic + x.tx); };
        });
        toast('🏁 本編の目的地は、自分で歩こう（🎟️オートマチケットがあれば自動運転できます）');
        return peek(x.jump || x.p, x.ic, x.tx);
      }
      if(x.task && S.task && el) showCancel(el);   // 困りごとは「この依頼をキャンセルします」も3秒出します
      return autoGo(x.p, x.tx, x.ic + x.tx);
    }
    peek(x.jump || x.p, x.ic, x.tx);
  }
  // ===================== 自動運転 =====================
  let AUTO = null;
  const autoOn = () => S.auto !== false;
  function autoLabel(){ const b = $('eq-auto'); if(!b) return; b.textContent = '🚗 自動運転 ' + (autoOn() ? 'ON' : 'OFF'); b.classList.toggle('off', !autoOn()); b.classList.toggle('run', !!AUTO); }
  function bagCount(){ try{ hud(); }catch(e){} }
  function autoStop(){ if(AUTO){ clearInterval(AUTO.t); AUTO = null; } autoLabel(); }
  async function autoGo(to, label, key){
    autoStop(); holdStop();
    if(!S.pos || !to) return;
    const wait = ms => new Promise(r => setTimeout(r, window.__EQ_FAST ? 5 : ms));
    let path = RN.nodes.length ? rnRoute(S.pos, to) : null;
    if(!path || dist(path[path.length - 2] || to, to) > 120){
      routeAdd(S.pos, to, true); needRoads(S.pos, 1); toast('🚗 道を調べています…');
      for(let i = 0; i < 20; i++){ await wait(300); const p2 = rnRoute(S.pos, to); if(p2){ path = p2; if(dist(p2[p2.length - 2] || to, to) <= 120) break; } }
    }
    if(!path){ const r = await roadPath({ lat:S.pos.lat, lng:S.pos.lng }, to); if(Array.isArray(r) && r.length > 1) path = r; }
    if(!path || path.length < 2) return toast('🚗 道が見つかりませんでした');
    // 道の上の点だけをたどります（同じ点のくり返しをはぶく）
    const P = []; path.forEach(q => { if(q && isFinite(q.lat) && (!P.length || dist(P[P.length - 1], q) > 0.5)) P.push({ lat:q.lat, lng:q.lng }); });
    AUTO = { to, label, key, P, i:0, t:0 };
    AUTO.t = setInterval(autoTick, 100);
    autoLabel(); toast('🚗 自動運転：' + label + 'へ');
  }
  function autoTick(){
    const A = AUTO; if(!A) return;
    if(!OPEN){ autoStop(); return; }
    if(blocked() || NV || RIDING || BUSY || MG_ON) return;   // 住民に出会ったとき・ミニゲーム中などは、いったん止まります
    let m = speed();
    while(m > 0 && A.i < A.P.length - 1){
      const a = A.P[A.i], b = A.P[A.i + 1], d = dist(S.pos, b);
      if(d <= m){ S.pos = { lat:b.lat, lng:b.lng }; m -= d; A.i++; }
      else { S.pos = lerp(S.pos, b, m / d); m = 0; }
      const nx = A.P[Math.min(A.i + 1, A.P.length - 1)];
      if(dist(S.pos, nx) > 2) turnToward(bearing(S.pos, nx), 25);
    }
    ON = null;
    afterMove(speed());
    if(A.i >= A.P.length - 1 || dist(S.pos, A.to) < 6){
      autoStop(); snapRoad(); paintMe(200); nearCheck();
      if(!NEAR) toast('🚗 ' + A.label + 'に着きました');   // 着いた所の赤枠（白枠）のボタンが出ているときは、そのまま（「着きました」で一度消さない）
    }
  }
  // オートマチケット（クエストだけのアイテム）：住民がときどきくれます
  function giveTicket(n){ n = n || 1; S.items.autoTicket = (S.items.autoTicket | 0) + n; save(); return '<p>🎟️ お礼に<b>オートマチケット</b>をもらった！（本編の目的地まで自動運転できる・のこり ' + S.items.autoTicket + '枚）</p>'; }
  // カードをタップ（自動運転OFF）：その行き先へ地図を飛ばして2秒見せ、いまの場所へもどります
  async function peek(p, ic, tx){
    if(!MAP || BUSY) return;
    BUSY = true; holdStop();
    const n = $('eq-near'); n.classList.remove('hot', 'talk'); n.textContent = ic + ' ' + tx; n.classList.add('show'); NEAR = null;
    try{
      MAP.flyTo({ center:[p.lng, p.lat], zoom:17.2, pitch:CAM.pitch, bearing:S.head || 0, duration:window.__EQ_FAST ? 0 : 900 });
      await new Promise(r => setTimeout(r, window.__EQ_FAST ? 5 : 900 + 2000));
      MAP.flyTo({ center:[S.pos.lng, S.pos.lat], zoom:S.truckOn ? CAM.truck : CAM.walk, pitch:CAM.pitch, bearing:S.head || 0, duration:window.__EQ_FAST ? 0 : 900 });
      await new Promise(r => setTimeout(r, window.__EQ_FAST ? 5 : 950));
    }catch(e){}
    BUSY = false; nearCheck();
  }
  // マイページ枠・目的地・アイテムの数
  const RECOG_ALL = () => (S.recog.north || 0) + (S.recog.center || 0) + (S.recog.south || 0);
  function petOn(){ const p = me(); return !!(p && p.items && (p.items.pet | 0) > 0); }
  function footInfo(){
    autoLabel();
    const c = CH[S.ch] || CH[CH.length - 1], pl = me();
    const av = $('eq-my-av'), h = avatarHtml(); if(av._h !== h){ av.innerHTML = h; av._h = h; }
    $('eq-my-pt').textContent = petOn() ? '🐶' : '';
    $('eq-my-nm').textContent = (pl && pl.name) || heroName();
    $('eq-my-rc').textContent = '認知 ' + RECOG_ALL().toLocaleString();
    $('eq-dest').innerHTML = '<b>目的地:</b>' + esc(c.to.name);
    $('eq-bag-n').textContent = bagItems().reduce((a, g) => a + g.rows.length, 0) || '';
  }
  // 前進ボタン：乗りもの（🚲・🚚）は真上に。バス・電車・船に乗っているあいだは 🚌 🚃 ⛴️（グレー）
  let GO_RIDE = null;
  function goLabel(){
    const g = $('eq-go'); if(!g || DRONING) return;
    if(GO_RIDE){ g.innerHTML = GO_RIDE; g.classList.add('ride'); g.disabled = true; return; }
    g.classList.remove('ride'); g.disabled = false;
    const v = S.truckOn ? '🚚' : S.bikeOn ? '🚲' : '';
    g.innerHTML = (v ? '<span class="v">' + v + '</span>' : '') + '前進';
  }
  function goRide(icon){ GO_RIDE = icon || null; goLabel(); }
  // 船着場（架空の水上バス）：荒川・中川の西の航路と、江戸川・旧江戸川の東の航路で南北に
  const FERRY_LINES = {
    W:{ name:'荒川・中川の水上バス', path:[[35.7005, 139.8500], [35.6950, 139.8515], [35.6895, 139.8530], [35.6800, 139.8535], [35.6700, 139.8525], [35.6600, 139.8515], [35.6500, 139.8500], [35.6440, 139.8490]] },
    E:{ name:'江戸川・旧江戸川の水上バス', path:BOAT_EDOGAWA.map(q => [q.lat, q.lng]) }
  };
  const FERRIES = [
    { name:'小松川の船着場', line:'W', i:0 }, { name:'船堀の船着場（荒川）', line:'W', i:2 }, { name:'清新町の船着場（荒川河口）', line:'W', i:7, at:[35.6450, 139.8545] },
    { name:'小岩の船着場（江戸川）', line:'E', i:0 }, { name:'篠崎の船着場（江戸川）', line:'E', i:3, at:[35.7065, 139.9118] }, { name:'瑞江・春江の船着場（新中川）', line:'E', i:6, at:[35.6850, 139.8868] }, { name:'葛西臨海の船着場（旧江戸川）', line:'E', i:10 }
  ].map(f => { const q = f.at || FERRY_LINES[f.line].path[f.i]; return Object.assign(f, { lat:q[0], lng:q[1], e:'⛴️' }); });
  // 船着場から陸へ：船着場は川の上にあるので、いちばん近い道（区の内側）まで歩いて上がる地点を探します
  const LAND = {};
  const WARD_C = { lat:35.6900, lng:139.8700 };
  async function landPoint(q){
    const key = q.lat.toFixed(5) + ',' + q.lng.toFixed(5);
    if(LAND[key]) return LAND[key];
    let land = null;
    const s0 = RN.nodes.length ? rnNearest(q, 250) : null;
    if(s0) land = s0.q;
    if(!land){
      try{
        const inland = offsetP(q, bearing(q, WARD_C), 350);
        const r = await Promise.race([app.fetchStreetRouteOSRM ? app.fetchStreetRouteOSRM(q, inland) : null, new Promise(res => setTimeout(() => res(null), window.__EQ_FAST ? 300 : 7000))]);
        if(Array.isArray(r) && r.length > 1){ rnAdd(r.map(x => [+x.lng, +x.lat])); land = { lat:+r[0].lat, lng:+r[0].lng }; }
      }catch(e){}
    }
    if(!land){ const s1 = RN.nodes.length ? rnNearest(q, 600) : null; if(s1) land = s1.q; }
    if(land && dist(land, q) < 900){ LAND[key] = land; return land; }
    return null;
  }
  function ferryMenu(p){
    const ln = FERRY_LINES[p.line], sts = FERRIES.filter(q => q.line === p.line && q.name !== p.name && inArea(q));
    if(!sts.length) return modal('<p>⛴️ ' + esc(p.name) + '</p><p>ここから、いま行ける船着場はないみたい（章が進むと行けるようになります）。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    modal('<button type="button" class="eq-mx" id="eq-mx" aria-label="閉じる">✕</button><div class="sub">⛴️ ' + esc(p.name) + '（' + esc(ln.name) + '）</div><p>どの船着場まで乗る？（運賃 ' + RIDE.boat + '円・ゲームの中の運賃）</p>' + sts.map((q, i) => '<button type="button" class="opt" data-i="' + i + '">⛴️ ' + esc(q.name) + '（' + dir8(bearing(p, q)) + '・' + (dist(p, q) / 1000).toFixed(1) + 'km）</button>').join(''), b => {
      xClose(b);
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => {
        if(!pay(RIDE.boat)) return toast('お金が足りない……');
        unmodal(); const q = sts[+o.dataset.i], P = ln.path.map(x => ({ lat:x[0], lng:x[1] }));
        const seq = p.i < q.i ? P.slice(p.i, q.i + 1) : P.slice(q.i, p.i + 1).reverse();
        seq[seq.length - 1] = { lat:q.lat, lng:q.lng };
        boatRide({ lat:S.pos.lat, lng:S.pos.lng }, seq, '⛴️', ln.name + '　' + q.name + 'まで');
      });
    });
  }
  // 船：川の形どおりには走れないので、少し進んで → 地図を一気に飛ばして → 船着場へゆっくり着く演出にします
  async function boatRide(from, seq, icon, label){
    RIDING = true; holdStop(); goRide(icon);
    const wait = ms => new Promise(r => setTimeout(r, window.__EQ_FAST ? 1 : ms));
    const to = seq[seq.length - 1], nx = seq.find(q => dist(from, q) > 40) || to, pv = seq.slice().reverse().find(q => dist(to, q) > 40) || from;
    const off = (a, b, m) => { const d = dist(a, b) || 1, t = Math.min(1, m / d); return lerp(a, b, t); };
    const drone = $('eq-drone'); drone.innerHTML = '<span>' + icon + ' ' + esc(label) + '</span>'; drone.classList.add('show');
    if(ME){ meSet(icon); ME.__h = icon; }
    const glide = async (a, b, n, ms, zoom) => {
      S.head = bearing(a, b);
      for(let f = 1; f <= n; f++){
        const t = f / n, e = t * t * (3 - 2 * t), q = lerp(a, b, e); S.pos = q;
        if(MAP && ME){ ME.setLngLat([q.lng, q.lat]); try{ MAP.easeTo({ center:[q.lng, q.lat], bearing:S.head, pitch:CAM.pitch, zoom, duration:ms, easing:x => x }); }catch(e2){} }
        drawMini(); await wait(ms);
      }
    };
    // 1) 出航：船着場から少しだけ進む
    const p1 = off(from, nx, 70); await glide(from, p1, 18, 110, 17);
    // 2) 地図を一気に飛ばす（暗転して、降り場の手前へ）
    const p2 = off(to, pv, 120), ov = $('edo-quest');
    let fd = $('eq-fade'); if(!fd){ fd = document.createElement('div'); fd.id = 'eq-fade'; fd.className = 'eq-fade'; ov.appendChild(fd); }
    fd.innerHTML = '<span>' + icon + ' ～～～ ' + esc(label) + '</span>';
    fd.classList.add('show'); await wait(500);
    S.pos = p2; S.head = bearing(p2, to);
    if(MAP && ME){ ME.setLngLat([p2.lng, p2.lat]); try{ MAP.jumpTo({ center:[p2.lng, p2.lat], bearing:S.head, pitch:CAM.pitch, zoom:17 }); }catch(e2){} }
    drawMini(); await wait(900); fd.classList.remove('show'); await wait(400);
    // 3) 降り場へゆっくり着く
    await glide(p2, to, 30, 130, 17.4);
    // 4) 上陸：いちばん近い道まで歩いて上がる（川の上で止まって動けなくならないように）
    needRoads(to, 1);
    const ld = await landPoint(to);
    if(ld && dist(ld, to) > 3){ drone.innerHTML = '<span>🚶 上陸します</span>'; await glide(to, ld, Math.max(8, Math.min(30, Math.round(dist(to, ld) / 8))), 110, 17.4); }
    if(ME) ME.__h = null;
    drone.classList.remove('show'); RIDING = false; goRide(null);
    needRoads(S.pos, 1); for(let i = 0; i < 30 && !snapRoad(); i++){ if(tilesReady(S.pos) === 'ng') break; await wait(120); }
    await ensureOnRoad(); alignHead();
    save(); paintMe(200); hud(); rebuild(true);
  }
  function nav(){
    if(!S.pos) return;
    const c = CH[S.ch];
    setArrow('eq-arrow', hintTarget());
    try{ const ml = $('eq-minimap').getBoundingClientRect().left; if(ml > 0) $('eq-navt').style.maxWidth = Math.max(80, Math.round(ml - 92)) + 'px'; }catch(e){}
    // 本編の目的地まで：場所が分かるまでは、ヒントの矢印の先までのおおよその距離
    const exact = S.found || S.hint >= 3, d = dist(S.pos, exact ? c.to : hintTarget());
    const km = v => v >= 1000 ? (v / 1000).toFixed(1) + 'km' : v + 'm';
    $('eq-navt').innerHTML = '<b>' + esc(c.to.name) + '</b><br>まで あと' + (exact ? km(Math.round(d / 10) * 10) : '約' + km(Math.max(100, Math.round(d / 100) * 100)));
    tasksPanel();
  }

  // ---------- 道（国土地理院ベクトルタイルの道路中心線 RdCL から、歩ける道のつながりを作ります） ----------
    const RN = { nodes:[], cell:new Map(), seg:new Map() };
  const NC = 0.00003, SC = 0.0006;
  let ON = null;   // 道の上の位置 { a, b, t }（ノード a → b の t）
  const ck = (i, j) => i + ',' + j;
  const adiff = (x, y) => Math.abs(((x - y) % 360 + 540) % 360 - 180);
  function rnNode(lat, lng){
    const i = Math.floor(lat / NC), j = Math.floor(lng / NC);
    for(let di = -1; di <= 1; di++) for(let dj = -1; dj <= 1; dj++){
      const l = RN.cell.get(ck(i + di, j + dj)); if(!l) continue;
      for(const k of l){ const n = RN.nodes[k]; if(Math.abs(n.lat - lat) < 0.000022 && Math.abs(n.lng - lng) < 0.000027) return k; }
    }
    const k = RN.nodes.length; RN.nodes.push({ lat, lng, adj:[] });
    const key = ck(i, j); if(!RN.cell.has(key)) RN.cell.set(key, []); RN.cell.get(key).push(k);
    return k;
  }
  function rnLink(a, b){
    if(a === b) return;
    const A = RN.nodes[a], B = RN.nodes[b]; if(A.adj.includes(b)) return;
    A.adj.push(b); B.adj.push(a);
    const i0 = Math.floor(Math.min(A.lat, B.lat) / SC), i1 = Math.floor(Math.max(A.lat, B.lat) / SC), j0 = Math.floor(Math.min(A.lng, B.lng) / SC), j1 = Math.floor(Math.max(A.lng, B.lng) / SC);
    for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const key = ck(i, j); if(!RN.seg.has(key)) RN.seg.set(key, []); RN.seg.get(key).push(a, b); }
  }
  // 道の端（途中から始まる道順）は、すぐそばの道を分けてつなぎます
  function rnJoin(k){
    const n = RN.nodes[k]; if(!n) return;
    const s = rnNearest(n, 4, k); if(!s || s.t <= .001 || s.t >= .999 || n.adj.includes(s.a) || n.adj.includes(s.b)) { if(s && (s.t <= .001 || s.t >= .999)){ const m = s.t <= .001 ? s.a : s.b; if(m !== k) rnLink(k, m); } return; }
    const A = RN.nodes[s.a], B = RN.nodes[s.b];
    A.adj = A.adj.filter(x => x !== s.b); B.adj = B.adj.filter(x => x !== s.a);
    rnLink(s.a, k); rnLink(k, s.b);
  }
  function rnAdd(coords){
    let prev = -1, first = -1;
    (coords || []).forEach(c => { if(!c || !isFinite(c[0]) || !isFinite(c[1])) return; const k = rnNode(+c[1], +c[0]); if(first < 0) first = k; if(prev >= 0) rnLink(prev, k); prev = k; });
    if(first >= 0){ rnJoin(first); rnJoin(prev); }
  }
  // 道のデータ：双六と同じ道順（OSRM）を、いまの場所から四方へいくつも取りよせて、実際の道のつながりにします
  const OX = { q:[], busy:false, done:new Set(), cells:new Set(), ok:0, fail:0 };
  const offsetP = (p, brg, m) => ({ lat:p.lat + m * Math.cos(rad(brg)) / 111000, lng:p.lng + m * Math.sin(rad(brg)) / (111000 * Math.cos(rad(p.lat))) });
  function routeAdd(a, b, first, key){
    if(!a || !b) return;
    const k = key || a.lat.toFixed(4) + ',' + a.lng.toFixed(4) + '>' + b.lat.toFixed(4) + ',' + b.lng.toFixed(4);
    if(OX.done.has(k)) return false; OX.done.add(k);
    const job = [{ lat:a.lat, lng:a.lng }, { lat:b.lat, lng:b.lng }];
    first ? OX.q.unshift(job) : OX.q.push(job);
    pumpRoutes();
    return true;
  }
  let FOOT_NG = 0;
  async function footRoute(a, b){
    if(FOOT_NG >= 3) return null;   // 続けて失敗したら、このあとは車の道順だけに
    try{
      const u = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' + a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat + '?overview=full&geometries=geojson';
      const r = await Promise.race([fetch(u, { cache:'no-store' }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 7000))]);
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const c = (await r.json())?.routes?.[0]?.geometry?.coordinates;
      if(Array.isArray(c) && c.length >= 2){ FOOT_NG = 0; return c.filter(p => Array.isArray(p) && p.length >= 2).map(p => ({ lat:+p[1], lng:+p[0] })); }
      throw new Error('no route');
    }catch(e){ FOOT_NG++; return null; }
  }
  async function pumpRoutes(){
    if(OX.busy) return; OX.busy = true;
    while(OX.q.length){
      const [a, b] = OX.q.shift();
      let r = null;
      r = await footRoute(a, b);   // 歩行者の道順（車の一方通行やUターンのない道）。取れないときは双六と同じ車の道順
      if(!r){ try{ r = app.fetchStreetRouteOSRM ? await Promise.race([app.fetchStreetRouteOSRM(a, b), new Promise(res => setTimeout(() => res(null), 9000))]) : null; }catch(e){ r = null; } }
      if(Array.isArray(r) && r.length > 1){ rnAdd(r.map(p => [+p.lng, +p.lat])); OX.ok++; roadsChanged(); } else OX.fail++;
      hud();
      await new Promise(res => setTimeout(res, window.__EQ_FAST ? 5 : 1000));   // 公開サーバーに負担をかけないよう、1秒に1回まで
    }
    OX.busy = false; hud();
  }
  // p のあたり（400m 四方ごとに一度）から、まわり8方向の道を取りよせます
  function needRoads(p, r){
    if(!p) return;
    const key = Math.floor(p.lat / .004) + ',' + Math.floor(p.lng / .004);
    if(OX.cells.has(key)) return; OX.cells.add(key);
    const j = (Math.abs(Math.floor(p.lat / .004) * 7 + Math.floor(p.lng / .004) * 3) % 8) * 5;
    for(let k = 0; k < 8; k++){
      const t = offsetP(p, k * 45 + j, (r || 1) >= 2 ? 750 : 600);
      if(inArea(t)) routeAdd(p, t);
    }
  }
  const tilesReady = p => (OX.fail >= 3 && !OX.ok) ? 'ng' : (OX.busy || OX.q.length) ? 'wait' : 'ok';
  const RT = { get ok(){ return OX.ok; }, get fail(){ return OX.fail; } };
  let RC_T = null, RC_L = 0;
  function roadsChanged(){
    clearTimeout(RC_T);
    RC_T = setTimeout(() => {
      if(!OPEN || !S.pos || RIDING) return;
      if(!ON) snapRoad();
      if(Date.now() - RC_L > 2500 || !PEOPLE_NOW.length){ RC_L = Date.now(); rebuild(true); }
    }, 200);
  }
  function rnPrj(p, A, B){
    const kx = Math.cos(rad(p.lat)), dx = (B.lng - A.lng) * kx, dy = B.lat - A.lat, L = dx * dx + dy * dy;
    return L ? Math.max(0, Math.min(1, ((p.lng - A.lng) * kx * dx + (p.lat - A.lat) * dy) / L)) : 0;
  }
  function rnNearest(p, maxM, skip){
    let best = null; const i = Math.floor(p.lat / SC), j = Math.floor(p.lng / SC), r = Math.max(1, Math.ceil(maxM / 50));
    for(let di = -r; di <= r; di++) for(let dj = -r; dj <= r; dj++){
      const l = RN.seg.get(ck(i + di, j + dj)); if(!l) continue;
      for(let k = 0; k < l.length; k += 2){
        const a = l[k], b = l[k + 1]; if(skip != null && (a === skip || b === skip)) continue;
        if(!RN.nodes[a].adj.includes(b)) continue;
        const A = RN.nodes[a], B = RN.nodes[b], t = rnPrj(p, A, B), q = lerp(A, B, t), d = dist(p, q);
        if(d <= maxM && (!best || d < best.d)) best = { a, b, t, d, q };
      }
    }
    return best;
  }
  const rnSnap = (p, maxM) => { const s = rnNearest(p, maxM); return s ? s.q : null; };
  function snapRoad(){
    ON = null; if(!S.pos || !RN.nodes.length) return false;
    const s = rnNearest(S.pos, 120); if(!s) return false;
    ON = { a:s.a, b:s.b, t:s.t }; S.pos = s.q;
    return true;
  }
  function turnToward(target, step){
    const d = ((target - S.head) % 360 + 540) % 360 - 180;
    S.head = (S.head + Math.max(-step, Math.min(step, d)) + 360) % 360;
  }
  // 道に沿って m メートル進む（交差点では一度止まります。◀▶で向きを変えてから▲で曲がれます）
  function roadStep(m, back){
    const N = RN.nodes, want = back ? (S.head + 180) % 360 : S.head;
    let { a, b, t } = ON;
    const pick = n => { let best = null, bd = 999; N[n].adj.forEach(k => { const d = adiff(bearing(N[n], N[k]), want); if(d < bd){ bd = d; best = k; } }); return bd <= 60 ? best : null; };
    if(t >= .999){ const k = pick(b); if(k == null) return 'dead'; a = b; b = k; t = 0; }
    else if(t <= .001){ const k = pick(a); if(k == null) return 'dead'; b = k; t = 0; }
    else if(adiff(bearing(N[a], N[b]), want) > 90){ const x = a; a = b; b = x; t = 1 - t; }
    let rem = m, g = 0, cross = false;
    while(rem > 1e-6 && g++ < 80){
      const L = Math.max(.01, dist(N[a], N[b])), left = (1 - t) * L;
      if(rem < left){ t += rem / L; rem = 0; break; }
      rem -= left; t = 1;
      const segB = bearing(N[a], N[b]), cand = N[b].adj.filter(k => k !== a);
      if(!cand.length){
        const s = rnNearest(N[b], 4, b);   // タイルの境目でとぎれた道は、すぐそばの道へつなぎます
        if(s){ let na = s.a, nb = s.b, nt = s.t; if(adiff(bearing(N[na], N[nb]), segB) > 90){ const x = na; na = nb; nb = x; nt = 1 - nt; } if(nt < .999 && !(na === a && nb === b)){ a = na; b = nb; t = nt; continue; } }
        break;
      }
      if(cand.length >= 2 && cand.some(k => adiff(bearing(N[b], N[k]), segB) > 35)){ cross = true; break; }
      if(cand.length === 1 && adiff(bearing(N[b], N[cand[0]]), segB) > 110) break;   // その先が折り返し（Uターン）しかないときは、勝手に後ろへ回らず止まります
      let best = cand[0], bd = 999; cand.forEach(k => { const d = adiff(bearing(N[b], N[k]), segB); if(d < bd){ bd = d; best = k; } });
      a = b; b = best; t = 0;
    }
    const q = lerp(N[a], N[b], t);
    if(!wardOk(q)) return 'ward';
    if(!inArea(q)) return 'out';
    const moved = dist(S.pos, q);
    ON = { a, b, t }; S.pos = q;
    const tb = bearing(N[a], N[b]); turnToward(back ? (tb + 180) % 360 : tb, 24);
    if(moved < .05 && !cross) return 'dead';
    return cross ? 'cross' : 'ok';
  }
  // 道に沿った経路（読みこんだ道の中で、いちばん短い道順）
  function rnRoute(p, q){
    const s = rnNearest(p, 150), e = rnNearest(q, 150); if(!s || !e) return null;
    const N = RN.nodes, goal = new Set([e.a, e.b]), D = new Map(), prev = new Map(), H = [];
    const push = (k, d) => { if(D.has(k) && D.get(k) <= d) return; D.set(k, d); H.push([d + dist(N[k], q), k]); };
    push(s.a, dist(s.q, N[s.a])); push(s.b, dist(s.q, N[s.b]));
    let end = null, n = 0;
    while(H.length && n++ < 40000){
      let bi = 0; for(let i = 1; i < H.length; i++) if(H[i][0] < H[bi][0]) bi = i;
      const [, k] = H[bi]; H[bi] = H[H.length - 1]; H.pop();
      if(goal.has(k)){ end = k; break; }
      const dk = D.get(k);
      N[k].adj.forEach(j => { const d = dk + dist(N[k], N[j]); if(!D.has(j) || d < D.get(j)){ prev.set(j, k); push(j, d); } });
      if(H.length > 6000) H.splice(3000);
    }
    if(end == null) return null;
    const path = [q]; let k = end; while(k != null){ path.push({ lat:N[k].lat, lng:N[k].lng }); k = prev.get(k); }
    path.push(p); return path.reverse();
  }
  async function roadPath(p, q){
    try{
      if(app.fetchStreetRouteOSRM){
        const r = await Promise.race([app.fetchStreetRouteOSRM(p, q), new Promise(res => setTimeout(() => res(null), window.__EQ_FAST ? 300 : 7000))]);
        if(Array.isArray(r) && r.length > 1){ rnAdd(r.map(x => [+x.lng, +x.lat])); }
        if(Array.isArray(r) && r.length > 1) return [p].concat(r.map(x => ({ lat:+x.lat, lng:+x.lng })), [q]);
      }
    }catch(e){}
    return rnRoute(p, q) || [p, q];
  }

  // ---------- 地図（街の中を進む近さと角度。上からの撮影はしません） ----------
  const CAM = { pitch:78, walk:18.4, truck:18.0 };
  async function ensureMap(){
    if(MAP) return true;
    const box = $('eq-map');
    try{ if(!window.maplibregl && window.EdoLib) await EdoLib.load('maplibre'); }catch(e){}
    if(!window.maplibregl){ box.classList.add('nomap'); return false; }
    try{
      const base = app.__edoBasemapUrl ? app.__edoBasemapUrl() : 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png';
      const src = { base:{ type:'raster', tiles:[base], tileSize:256, maxzoom:18 } };
      const lay = [{ id:'base', type:'raster', source:'base' }];
      if(app.__edoBldgTiles && (!app.buildings3dEnabled || app.buildings3dEnabled())){
        src.plateau = { type:'vector', tiles:[app.__edoBldgTiles], minzoom:10, maxzoom:16 };
        lay.push({ id:'b', type:'fill-extrusion', source:'plateau', 'source-layer':'bldg', minzoom:13, paint:{ 'fill-extrusion-color':app.__edoBldgColor ? app.__edoBldgColor() : '#64748b', 'fill-extrusion-opacity':.85, 'fill-extrusion-height':['coalesce', ['get', 'measuredHeight'], 0] } });
        // 自分より手前（カメラ側）の建物は、うすい半透明に（自分が建物にかくれないように）
        lay.push({ id:'bnear', type:'fill-extrusion', source:'plateau', 'source-layer':'bldg', minzoom:13, filter:['==', ['get', '建物ID'], '__none__'], paint:{ 'fill-extrusion-color':app.__edoBldgColor ? app.__edoBldgColor() : '#64748b', 'fill-extrusion-opacity':.22, 'fill-extrusion-height':['coalesce', ['get', 'measuredHeight'], 0] } });
      }
      const c = S.pos || P.nishikasaiSta;
      MAP = new maplibregl.Map({ container:box, center:[c.lng, c.lat], zoom:CAM.walk, pitch:CAM.pitch, minPitch:55, bearing:0, maxPitch:85, attributionControl:false, fadeDuration:0, renderWorldCopies:false, dragPan:false, dragRotate:false, touchZoomRotate:false, touchPitch:false, scrollZoom:false, doubleClickZoom:false, keyboard:false, style:{ version:8, sources:src, layers:lay }, pixelRatio:window.EdoQ && EdoQ.mapPR ? EdoQ.mapPR() : undefined });
      await new Promise(res => { MAP.on('load', res); setTimeout(res, 6000); });
      try{ MAP.on('moveend', nearBldgSoon); MAP.on('idle', nearBldgSoon); }catch(e){}
      // 自分は画面のまん中に
      return true;
    }catch(e){ console.warn('[quest] map', e); MAP = null; box.classList.add('nomap'); return false; }
  }
  // ヘッダー：双六・散歩と同じ時刻と日付、現在地
  const WDAY = ['日', '月', '火', '水', '木', '金', '土'];
  function clockTick(){
    const el = $('eq-clock'); if(!el) return;
    let d = new Date(); d = new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 6e4);   // 日本時間
    const h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (d.getMonth() + 1) + '/' + d.getDate() + '<small>(' + WDAY[d.getDay()] + ')</small>';
    if(el.innerHTML !== h) el.innerHTML = h;
  }
  let HERE_T = 0;
  function hereTick(force){
    const el = $('eq-here'); if(!el || !S.pos || (!force && Date.now() - HERE_T < 3000)) return; HERE_T = Date.now();
    let n = null, best = 150; (POI_ALL || []).forEach(p => { const d = dist(S.pos, p); if(d < best){ best = d; n = p; } });
    el.querySelector('span').textContent = n ? n.e + ' ' + n.name + '周辺' : '江戸川区内';
  }
  setInterval(() => { if(OPEN) clockTick(); }, 10000);
  // 双六のヘッダーと同じ場所・同じ見た目に（双六の画面の部品の位置と色を写します。テーマの色にもそろいます）
  function cpStyle(src, dst, props){ try{ const cs = getComputedStyle(src); props.forEach(p => { const v = cs.getPropertyValue(p); if(v) dst.style.setProperty(p, v, 'important'); }); }catch(e){} }
  const LOOK = ['background-color', 'background-image', 'color', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'border-top-width', 'border-top-style', 'border-top-color', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'border-left-width', 'border-left-style', 'border-left-color', 'border-right-width', 'border-right-style', 'border-right-color', 'box-shadow', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-shadow', 'backdrop-filter'];
  const vis = e => { if(!e || e.closest('#edo-quest')) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? r : null; };
  const place = (el, r) => { ['left', 'top', 'width', 'height'].forEach(k => el.style.setProperty(k, Math.round(r[k]) + 'px', 'important')); el.style.setProperty('right', 'auto', 'important'); el.style.setProperty('max-width', 'none', 'important'); };
  function bgmLabel(){ const n = document.getElementById('bgm-label'), off = n ? /OFF/.test(n.textContent) : false, b = $('eq-bgm'); if(b){ b.classList.toggle('off', off); b.textContent = off ? '🔇' : '♫︎'; } }
  // 章の題は2行まで。枠（♫と同じ高さ）に収まるよう文字の大きさを合わせます
  function fitTitle(){
    const tt = $('eq-tt'), b = tt && tt.querySelector('b'); if(!b || !tt.clientHeight) return;
    const H = tt.clientHeight - 4;
    for(let fs = 14; fs >= 8; fs -= .5){ b.style.fontSize = fs + 'px'; const lh = fs * 1.18; if(b.scrollHeight <= Math.min(H, lh * 2 + 1) + .5 && b.scrollHeight <= H) break; }
  }
  function syncHead(){
    bgmLabel();
    { const sb = document.getElementById('bgm-toggle-btn'), sf = document.querySelector('[onclick*="toggleFullscreen"]');
      [[sb, $('eq-bgm')], [sf, $('eq-fs')]].forEach(([src, d]) => { const r = vis(src); if(!r || !d) return; cpStyle(src, d, LOOK); d.style.setProperty('width', Math.round(r.width) + 'px', 'important'); }); const br = vis(sb); if(br){ const q2 = $('edo-quest'); if(q2.style.getPropertyValue('--hh') !== Math.round(br.height) + 'px'){ q2.style.setProperty('--hh', Math.round(br.height) + 'px'); fitTitle(); } } }
    { const bi = document.getElementById('bgm-icon'); if(vis(bi)) cpStyle(bi, $('eq-bgm'), ['font-size', 'color', 'font-weight']); }
    const q = $('edo-quest'); if(!q) return;
    // 出典
    const cr = [...document.querySelectorAll('body *')].find(e => !e.closest('#edo-quest') && !e.children.length && /^地理院タイル/.test((e.textContent || '').trim()) && vis(e));
    if(cr){ const r = vis(cr), d = $('eq-credit'); d.textContent = cr.textContent.trim(); place(d, r); d.style.setProperty('height', 'auto', 'important'); d.style.setProperty('width', 'auto', 'important'); cpStyle(cr, d, ['color', 'font-size', 'font-weight', 'font-family', 'text-shadow', 'letter-spacing']); }
    // 時刻（双六の時刻と同じ場所）
    const ck = document.getElementById('edo-clock-game'), cr2 = vis(ck);
    if(cr2){ const d = $('eq-clock'); d.style.setProperty('left', Math.round(cr2.left) + 'px', 'important'); d.style.setProperty('top', Math.round(cr2.top) + 'px', 'important'); cpStyle(ck, d, ['color', 'font-size', 'font-weight', 'font-family', 'text-shadow', 'letter-spacing', 'line-height']); }
    // 現在地（双六の現在地の枠と同じ場所・同じ色）
    const nb = document.getElementById('nearby-place-badge'), nr = vis(nb);
    if(nr){
      const d = $('eq-here'); d.style.setProperty('right', Math.round(innerWidth - nr.right) + 'px', 'important'); d.style.setProperty('top', Math.round(nr.top) + 'px', 'important'); d.style.setProperty('left', 'auto', 'important');
      d.style.setProperty('min-height', Math.round(nr.height) + 'px', 'important'); d.style.setProperty('max-width', Math.round(nr.right - 14) + 'px', 'important');
      cpStyle(nb, d, LOOK.concat(['padding-left', 'padding-right', 'padding-top', 'padding-bottom'])); d.style.setProperty('display', 'flex', 'important'); d.style.setProperty('align-items', 'center', 'important');
      const lb = [...nb.querySelectorAll('*')].find(e => /現在地/.test(e.textContent || '') && !e.children.length); if(lb) cpStyle(lb, d.querySelector('b'), ['color', 'font-weight']);
    }
    // 章の題：双六の「ターン数・オートモード・シェア・♫・全画面・👀」の場所に
    const tb = vis(document.getElementById('game-turn-badge')), tl = vis(document.getElementById('game-header-tools'));
    const tp = q.querySelector('.eq-top'), tt = $('eq-tt');
    if(tb && tl){
      const sbr = vis(document.getElementById('bgm-toggle-btn')), top = sbr ? sbr.top : Math.min(tb.top, tl.top);
      tp.style.setProperty('left', Math.round(tb.left) + 'px', 'important'); tp.style.setProperty('right', Math.round(innerWidth - tl.right) + 'px', 'important'); tp.style.setProperty('top', Math.round(top) + 'px', 'important');
      cpStyle(document.getElementById('game-turn-badge'), tt, LOOK.filter(p => !/font-size/.test(p)));
    }
    // 縮小マップは章の題の下に
    try{ const m = $('eq-minimap'), b = tt.getBoundingClientRect(); if(m && b.height && m.getBoundingClientRect().top < b.bottom + 6) m.style.top = Math.round(b.bottom + 6) + 'px'; }catch(e){}
  }
  const petEl = () => ME && ME.getElement().querySelector('.edo-map-pet');
  function meSet(h){ const m = ME && ME.getElement().querySelector('.eq-me'); if(m) m.innerHTML = h; }
  // 手前の建物：画面で自分より下（カメラ側）に描かれている建物を、うすい層へ移します
  let NB_T = 0, NB_KEY = '';
  function nearBldgSoon(){ clearTimeout(NB_T); NB_T = setTimeout(nearBldg, 120); }
  function nearBldg(){
    try{
      if(!MAP || !S.pos || !MAP.getLayer('b') || !MAP.getLayer('bnear')) return;
      const pt = MAP.project([S.pos.lng, S.pos.lat]), cv = MAP.getCanvas(), w = cv.clientWidth, h = cv.clientHeight;
      const fs = pt.y < h - 4 ? MAP.queryRenderedFeatures([[0, Math.max(0, pt.y + 4)], [w, h]], { layers:['b', 'bnear'] }) : [];
      const ids = [...new Set(fs.map(f => f.properties && f.properties['建物ID']).filter(v => typeof v === 'string' && v))].slice(0, 600).sort();
      const key = ids.join('|'); if(key === NB_KEY) return; NB_KEY = key;
      if(ids.length){
        MAP.setFilter('bnear', ['match', ['get', '建物ID'], ids, true, false]);
        MAP.setFilter('b', ['match', ['get', '建物ID'], ids, false, true]);
      } else { MAP.setFilter('bnear', ['==', ['get', '建物ID'], '__none__']); MAP.setFilter('b', null); }
    }catch(e){}
  }
  // 道の向きにカメラを合わせます（起動したとき・移動して道に乗ったとき）：目的地に近いほうの向き
  function alignHead(){
    try{
      if(!ON) return;
      const A = RN.nodes[ON.a], B = RN.nodes[ON.b]; if(!A || !B) return;
      const b1 = bearing(A, B), b2 = (b1 + 180) % 360, c = CH[S.ch], tgt = c && c.to ? bearing(S.pos, c.to) : (S.head || 0);
      S.head = adiff(b1, tgt) <= adiff(b2, tgt) ? b1 : b2;
    }catch(e){}
  }
  function paintMe(ease){
    if(!S.pos) return;
    if(MAP){
      if(!ME){ const d = document.createElement('div'); d.className = 'eq-mew'; d.innerHTML = '<div class="eq-me"></div>'; ME = new maplibregl.Marker({ element:d, anchor:'center' }).setLngLat([S.pos.lng, S.pos.lat]).addTo(MAP); }
      const h = avatarHtml(); if(ME.__h !== h){ meSet(h); ME.__h = h; }
      ME.setLngLat([S.pos.lng, S.pos.lat]);
      // ペット（双六でペットを持っているとき）は、自分の少し後ろをついてきます
      // ペット：双六・散歩と同じ動き（window.__EDO_PET_LIFE：自分のまわりを駆け回る・跳ねる・くるっと回る など）。
      // 自分のアイコンと同じ枠の中に置き、上側を回るときは自分の後ろ、下側を回るときは手前になります（立体的に囲んで駆け回る）
      { const w = ME.getElement(); let pe = petEl(); const on = petOn() && !RIDING;
        if(on && !pe){ pe = document.createElement('div'); pe.className = 'edo-map-pet'; pe.innerHTML = '<span class="pt">🐶</span><span class="pq">⁉️</span>'; w.appendChild(pe); }
        if(pe){ pe.style.display = on ? '' : 'none'; if(on && !pe.__life && window.__EDO_PET_LIFE) pe.__life = window.__EDO_PET_LIFE(pe, { cx:48, cy:-18, rx:52, ry:34, backZ:0, frontZ:2, busy:() => PET_BUSY || pe.classList.contains('alert') }); }
      }
      try{ MAP.easeTo({ center:[S.pos.lng, S.pos.lat], bearing:S.head || 0, pitch:CAM.pitch, zoom:S.truckOn ? CAM.truck : CAM.walk, duration:ease || 0, easing:t => t }); }catch(e){}
    }
    nav(); drawMini(); nearCheck(); turnUI(); scaleMarks(); hereTick(); nearBldgSoon();
  }
  // ---------- 十字路：近くに曲がり角があれば ⬅️ ➡️ を出し、タップで曲がります ----------
  const sdiff = (x, y) => ((x - y) % 360 + 540) % 360 - 180;
  let TURN = null;
  function lookAhead(maxM){
    if(!ON) return null;
    const N = RN.nodes; let { a, b, t } = ON;
    if(t >= .999){ /* b にいる */ }
    else if(t <= .001){ let best = null, bd = 999; N[a].adj.forEach(k => { const d = adiff(bearing(N[a], N[k]), (S.head + 180) % 360); if(d < bd){ bd = d; best = k; } }); if(best == null) return null; b = a; a = best; t = 1; }
    else if(adiff(bearing(N[a], N[b]), S.head) > 90){ const x = a; a = b; b = x; t = 1 - t; }
    const pts = [{ lat:S.pos.lat, lng:S.pos.lng }];
    let d = (1 - t) * dist(N[a], N[b]), g = 0;
    while(d <= maxM && g++ < 40){
      pts.push({ lat:N[b].lat, lng:N[b].lng });
      const tb = bearing(N[a], N[b]), cand = N[b].adj.filter(k => k !== a);
      if(!cand.length) return null;
      const br = cand.map(k => ({ k, rel:sdiff(bearing(N[b], N[k]), tb) }));
      if(br.some(x => Math.abs(x.rel) > 35)){
        const pick = (lo, hi) => br.filter(x => x.rel >= lo && x.rel <= hi).sort((p, q) => Math.abs(Math.abs(p.rel) - 90) - Math.abs(Math.abs(q.rel) - 90))[0] || null;
        return { node:b, from:a, d, pts, tb, left:pick(-150, -30), right:pick(30, 150) };
      }
      const nx = br.sort((p, q) => Math.abs(p.rel) - Math.abs(q.rel))[0];
      a = b; b = nx.k; d += dist(N[a], N[b]);
    }
    return null;
  }
  function turnUI(){
    const L = $('eq-turnL'), Rb = $('eq-turnR'); if(!L) return;
    TURN = (!blocked() && ON) ? lookAhead(45) : null;
    const show = (el, br) => { if(br){ el.classList.add('show'); el.querySelector('small').textContent = TURN.d < 3 ? 'ここで曲がる' : Math.round(TURN.d) + 'm先'; } else el.classList.remove('show'); };
    show(L, TURN && TURN.left); show(Rb, TURN && TURN.right);
  }
  async function doTurn(side){
    const T = TURN; if(!T || blocked()) return;
    const br = T[side]; if(!br) return;
    holdStop(); BUSY = true; $('eq-turnL').classList.remove('show'); $('eq-turnR').classList.remove('show');
    const W = ms => new Promise(r => setTimeout(r, window.__EQ_FAST ? 1 : ms));
    try{
      // 曲がり角まで歩く
      const pts = T.pts; let total = 0; for(let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
      const n = Math.max(1, Math.min(20, Math.round(total / 5)));
      const cum = [0]; for(let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
      for(let f = 1; f <= n && total > .5; f++){
        const dd = total * f / n; let i = 0; while(i < pts.length - 2 && cum[i + 1] < dd) i++;
        S.pos = lerp(pts[i], pts[i + 1], Math.max(0, Math.min(1, (dd - cum[i]) / ((cum[i + 1] - cum[i]) || 1))));
        if(ME) ME.setLngLat([S.pos.lng, S.pos.lat]);
        try{ MAP && MAP.easeTo({ center:[S.pos.lng, S.pos.lat], bearing:S.head, duration:90, easing:x => x }); }catch(e){}
        await W(90);
      }
      const N = RN.nodes, node = N[T.node];
      S.pos = { lat:node.lat, lng:node.lng };
      // 画面を横にすべらせながら、曲がった道の向きへ
      const to = bearing(node, N[br.k]);
      try{ MAP && MAP.easeTo({ center:[S.pos.lng, S.pos.lat], bearing:to, duration:window.__EQ_FAST ? 0 : 750, easing:x => x * (2 - x) }); }catch(e){}
      if(ME) ME.setLngLat([S.pos.lng, S.pos.lat]);
      await W(780);
      S.head = to; ON = { a:T.node, b:br.k, t:0 };
      roadStep(6, false);
    }catch(e){ console.warn('[quest] turn', e); }
    BUSY = false; afterMove(6);
  }
  // 目的地の旗：見つけたら（近く＋ヒント）出します
  function paintGoal(){
    const c = CH[S.ch];
    try{ GOAL && GOAL.remove(); }catch(e){} GOAL = null;
    if(!MAP || !S.found) return;
    const g = document.createElement('div'); g.className = 'eq-goal'; g.innerHTML = '<i>🏁</i><b>' + esc(c.to.name) + '</b>';
    GOAL = new maplibregl.Marker({ element:g, anchor:'bottom' }).setLngLat([c.to.lng, c.to.lat]).addTo(MAP);
  }

  // ---------- 施設（双六と同じアイコン）と町の人 ----------
  // 宝くじ売り場：data/edogawa-places.json の「lottery」（双六と同じ読み込み口 lottery.json から）
  async function lottoList(){
    try{ const j = await (await fetch('https://shulavan.github.io/data/lottery.json', { cache:'no-cache' })).json();
      return (Array.isArray(j) ? j : []).map(p => ({ name:String(p.店舗名 || '').trim(), lat:Number(p.緯度), lng:Number(p.経度), kind:p.種類 || '' })).filter(p => p.name && isFinite(p.lat) && isFinite(p.lng)); }catch(e){ return []; }
  }
  let POI_ALL = null, BUS_ALL = null;
  const famOn = () => { try{ return app.familyMode ? !!app.familyMode() : localStorage.getItem('edogawa_family_mode_v1') === 'on'; }catch(e){ return false; } };
  async function pachinkoList(){
    if(Array.isArray(app.pachinkoPlaces) && app.pachinkoPlaces.length) return app.pachinkoPlaces;
    try{ const j = await (await fetch('https://shulavan.github.io/data/pachinko.json', { cache:'force-cache' })).json();
      return (Array.isArray(j) ? j : []).map(p => ({ name:String(p.店舗名 || '').trim(), lat:Number(p.緯度), lng:Number(p.経度), emoji:'🎰', pachinko:true })).filter(p => p.name && isFinite(p.lat) && isFinite(p.lng)); }catch(e){ return []; }
  }
  try{ document.addEventListener('edo:greenways', () => { POI_ALL = null; }); }catch(e){}   // 緑道のデータが届いたら、施設の一覧を作り直します
  async function poiAll(){
    if(POI_ALL) return POI_ALL;
    try{ app.ensureGameDataReady && await app.ensureGameDataReady(); }catch(e){}
    try{ app.loadBusStopData && await app.loadBusStopData(); }catch(e){}
    const out = [], seen = new Set();
    try{
      app._facilityPoiCache = null;
      (app._mapPoiGroups() || []).forEach(([list, emo]) => (list || []).forEach(p => {
        if(!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lng) || !p.name) return;
        const e = emo || p.emoji || '📍', k = p.name + '@' + (+p.lat).toFixed(4) + ',' + (+p.lng).toFixed(4);
        if(seen.has(k)) return; seen.add(k);
        out.push({ name:p.name, lat:+p.lat, lng:+p.lng, e, bus:p.bus || null });
      }));
    }catch(e){}
    try{ ((app.__edoSearchExtra && app.__edoSearchExtra()[0][0]) || []).forEach(p => { if(p && p.bus){ const k = p.name + '@' + (+p.lat).toFixed(4) + ',' + (+p.lng).toFixed(4); if(!seen.has(k)){ seen.add(k); out.push({ name:p.name, lat:+p.lat, lng:+p.lng, e:'🚏', bus:p.bus }); } } }); }catch(e){}
    FERRIES.forEach(f => out.push(f));
    try{ (await lottoList()).forEach(p => out.push({ e:'🎫', name:p.name, lat:p.lat, lng:p.lng, lotto:true })); }catch(e){}   // 宝くじ売り場（赤枠・宝くじ売り場ミニゲーム）
    try{ if(!famOn()) (await pachinkoList()).forEach(p => out.push({ e:'🎰', name:p.name, lat:p.lat, lng:p.lng, pachinko:p })); }catch(e){}   // パチンコ店（白枠・入店でパチンコ）
    out.push({ e:'🐕', name:'篠崎公園ドッグラン', lat:35.717683, lng:139.899958, dogrun:true });   // 🐶と「ドッグ・らんらんらん♫」（双六の★マスと同じミニゲーム）
    greenwayEnds().forEach(g => out.push({ e:'🏞️', name:g.name, lat:g.lat, lng:g.lng, gwId:g.id }));   // 緑道の端（双六と同じ・自転車ミニゲームで反対側へ）
    POI_ALL = out; BUS_ALL = out.filter(p => p.e === '🚏' && p.bus && p.bus.kei && p.bus.kei.length);
    return POI_ALL;
  }
  // 町の人：200m四方ごとに2〜3人（同じ場所には、いつも同じ人）
  function rng(seed){ let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }
  function peopleAround(p){
    const out = [], G = 0.0018, gi = Math.floor(p.lat / G), gj = Math.floor(p.lng / G);
    for(let i = gi - 2; i <= gi + 2; i++) for(let j = gj - 2; j <= gj + 2; j++){
      const r = rng((i * 73856093) ^ (j * 19349663) ^ (S.ch * 83492791));
      const n = 2 + Math.floor(r() * 2);
      for(let k = 0; k < n; k++){
        const q = { lat:(i + r()) * G, lng:(j + r()) * G };
        const face = FACES[Math.floor(r() * FACES.length)];
        const id = S.ch + ':' + i + ':' + j + ':' + k;
        const role = SICK.has(face) ? 'sick' : TROUBLE.has(face) ? 'errand' : SECRET.has(face) ? 'secret' : (r() < .55 ? 'hint' : 'chat');
        const seed = Math.floor(r() * 1e6);
        if(!inArea(q)) continue;
        let onRoad = false;
        if(RN.nodes.length){ const sq = rnSnap(q, 70); if(!sq) continue; q.lat = sq.lat; q.lng = sq.lng; onRoad = true; }   // 町の人は道の上に
        out.push({ id, lat:q.lat, lng:q.lng, face, role, seed, onRoad });
      }
    }
    return out;
  }
  async function rebuild(force){
    if(!S.pos || !MAP) return;
    if(!force && BUILT_AT && dist(BUILT_AT, S.pos) < 120) return;
    BUILT_AT = { lat:S.pos.lat, lng:S.pos.lng };
    MARKS.forEach(m => { try{ m.remove(); }catch(e){} }); MARKS = [];
    const all = await poiAll();
    POI_NOW = all.filter(p => dist(p, S.pos) < 380 && inArea(p) && !(p.lotto && lottoHidden())).sort((a, b) => dist(a, S.pos) - dist(b, S.pos)).slice(0, 70);
    PEOPLE_NOW = [];   // 住民は地図に出さず、歩いていると出会います（遭遇）
    POI_NOW.forEach(p => {
      const d = document.createElement('div'); d.className = 'eq-pw';
      const ic = document.createElement('div'); ic.className = 'eq-poi' + (taskHot(p) ? ' hot' : '') + (cpHas(p.name) ? ' hot' : ''); ic.textContent = p.e; d.title = p.name; d.appendChild(ic);
      d.addEventListener('click', ev => { ev.stopPropagation(); tapPoi(p); }); p.el = d;
      MARKS.push(new maplibregl.Marker({ element:d, anchor:'center' }).setLngLat([p.lng, p.lat]).addTo(MAP));
    });
    // 用事をたのんだ人は、遠くからでも大きく見えるように（吹き出しつき）
    const tk = S.task;
    if(tk && tk.type === 'errand' && tk.home){
      const d = document.createElement('div'); d.className = 'eq-req';
      d.innerHTML = '<span class="bb">🗨️ ' + esc(tk.what) + 'を！<b></b></span><span class="fc">' + esc(tk.who) + '</span>';
      d.addEventListener('click', ev => { ev.stopPropagation(); errandCheck(); if(S.task) toast(tk.step === 'buy' ? tk.who + '「' + tk.what + '、お願いね！ ' + tk.kind + tk.name + 'で買えるわ」' : 'もっと近づいて渡そう'); });
      TASKM = { el:d, p:tk.home };
      MARKS.push(new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([tk.home.lng, tk.home.lat]).addTo(MAP));
    } else TASKM = null;
    // わらしべ長者の🧑‍💼（いまの交換相手は、ほしい品を吹き出しに）
    WARA_M = [];
    waraVisible().forEach(j => {
      const p = waraPos(j); if(dist(p, S.pos) > 700) return;
      const act = j === S.wara.i, d = document.createElement('div'); d.className = 'eq-req eq-wara' + (act ? '' : ' sub');
      d.innerHTML = '<span class="bb">🗨️ ' + (act ? esc(waraCur()[1]) + 'があれば…' : '困った…') + '<b></b></span><span class="fc">' + WARA[j][5] + '</span>';
      d.addEventListener('click', ev => { ev.stopPropagation(); if(atPlace(p, 60)) waraTalk(j); else toast(WARA[j][5] + ' もう少し近づいて、話しかけてみよう'); });
      WARA_M.push({ el:d, p, j });
      MARKS.push(new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([p.lng, p.lat]).addTo(MAP));
    });
    PEOPLE_NOW.forEach(x => {
      if(tk && tk.type === 'errand' && x.id === tk.id) return;
      const d = document.createElement('div'); d.className = 'eq-pp' + (S.seen[x.id] ? ' done' : '') + (!S.seen[x.id] && x.role !== 'hint' && x.role !== 'chat' ? ' ev' : ''); d.style.position = 'relative'; d.innerHTML = '<span class="in">' + x.face + '</span>' + (!S.seen[x.id] && x.role !== 'hint' && x.role !== 'chat' ? '<span class="dm">！</span>' : '');
      d.addEventListener('click', ev => { ev.stopPropagation(); if(dist(x, S.pos) < 45) talk(x); else toast('もう少し近づいて、話しかけてみよう'); });
      x.el = d;
      MARKS.push(new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([x.lng, x.lat]).addTo(MAP));
    });
    scaleMarks();
  }
  // 遠近がわかるように：近いほど大きく、遠い人は小さく薄く（170m より先の人は出しません）。用事のある人には距離を出します
  let TASKM = null, WARA_M = [];
  function scaleMarks(){
    if(!S.pos) return;
    if(TASKM){ const b = TASKM.el.querySelector('.bb b'); if(b) b.textContent = ' ' + Math.round(dist(TASKM.p, S.pos)) + 'm'; }
    WARA_M.forEach(m => { const d = dist(m.p, S.pos); m.el.style.display = d > 450 ? 'none' : ''; const b = m.el.querySelector('.bb b'); if(b) b.textContent = ' ' + Math.round(d) + 'm'; });
    const sc = d => Math.max(.5, Math.min(1.5, 1.55 - d / 110));
    PEOPLE_NOW.forEach(x => { if(!x.el) return; const d = dist(x, S.pos); x.el.style.display = d > 170 ? 'none' : ''; x.el.style.setProperty('--s', sc(d)); x.el.style.opacity = d > 110 ? .65 : ''; const dm = x.el.querySelector('.dm'); if(dm) dm.textContent = '！' + Math.round(d) + 'm'; });
    POI_NOW.forEach(p => { if(!p.el) return; const d = dist(p, S.pos); p.el.style.setProperty('--s', sc(d) * .9); p.el.style.opacity = d > 200 ? .55 : ''; });
  }
  function toast(t){ const n = $('eq-near'); n.classList.remove('hot', 'talk'); n.textContent = t; n.classList.add('show'); NEAR = null; clearTimeout(n._t); n._t = setTimeout(() => nearCheck(), 1800); }
  // いちばん近い人・施設に「話しかける」「入る」ボタン
  // 押せる枠の色：赤＝乗りもの（駅・バス停）・ミニイベントの施設・目的地／オレンジ＝話しかける／白＝ほかの施設（見るだけ）
  // いまの用事の行き先のお店・病院か（お使いは買うまで同じ種類のお店すべて。買ったあとは赤くしません）
  const taskHot = p => { const t = S.task; if(!t || t.kind !== p.e) return false; return t.type === 'escort' ? t.name === p.name : t.type === 'errand' && t.step === 'buy'; };
  const isHot = p => p.e === '🚉' || p.e === '⛴️' || (p.e === '🚏' && p.bus) || p.e === '♨️' || (p.e === '🏞️' && p.gwId) || gsOk(p) || (!famOn() && (p.lotto || isBoatRace(p))) || taskHot(p) || cpHas(p.name);
  // 着いたかどうか：道から奥まった建物（道から遠い施設・目的地）は、いちばん近い道の地点まで来たら着いたことに
  const SNAPD = new Map();
  function snapInfo(p){
    const k = p.lat.toFixed(5) + ',' + p.lng.toFixed(5) + '#' + RN.nodes.length;
    if(!SNAPD.has(k)){ if(SNAPD.size > 300) SNAPD.clear(); const s = RN.nodes.length ? rnNearest(p, 300) : null; SNAPD.set(k, s ? { q:s.q, d:s.d } : null); }
    return SNAPD.get(k);
  }
  function atPlace(p, base){
    if(!p || !S.pos) return false;
    const d = dist(S.pos, p); if(d <= base) return true;
    const s = snapInfo(p);
    return !!s && s.d > base - 25 && dist(S.pos, s.q) <= 30 && d <= s.d + 40;
  }
  // 行き先の近くに来たら、今いる所からその行き先までの道を取りよせます（地図に見えている脇道で曲がれるように）
  function approachRoads(){
    if(!S.pos) return;
    const c = CH[S.ch], ts = [];
    const t = S.task; if(t) ts.push(t.type === 'errand' && t.step === 'bring' ? t.home : t.at);
    (S.coupons || []).forEach(c => ts.push(c));
    if(waraVisible().length) ts.push(waraPos(S.wara.i));
    if(S.found || S.hint >= 1) ts.push(c.to);
    const cell = Math.round(S.pos.lat / 0.0012) + ',' + Math.round(S.pos.lng / 0.0015);   // 130m ごとに一度
    ts.forEach(p => { if(p && dist(S.pos, p) < 700 && !atPlace(p, 40)) routeAdd(S.pos, p, true, 'ap>' + p.lat.toFixed(5) + ',' + p.lng.toFixed(5) + '@' + cell); });
  }
  function nearCheck(){
    const n = $('eq-near'); if(!S.pos || RIDING){ n.classList.remove('show'); NEAR = null; return; }
    let best = null;
    const take = c => { if(!best || c.pri > best.pri || (c.pri === best.pri && c.d < best.d)) best = c; };
    PEOPLE_NOW.forEach(x => { const d = dist(x, S.pos); if(d < 30 && !S.seen[x.id]) take({ pri:2, d, cls:'talk', t:x.face + ' 話しかける', f:() => talk(x) }); });
    POI_NOW.forEach(p => { const d = dist(p, S.pos); if(d < 55 || (isHot(p) && atPlace(p, 55))){ const h = isHot(p); take({ pri:h ? 3 : 1, d, cls:h ? 'hot' : '', t:p.e + ' ' + p.name + (h ? (p.e === '🚉' ? '（電車に乗る）' : p.e === '🚏' ? '（バスに乗る）' : p.e === '⛴️' ? '（船に乗る）' : p.e === '⛩️' ? '（御朱印）' : p.gwId ? '（自転車で走る）' : p.lotto ? '（宝くじ売り場）' : isBoatRace(p) ? '（競艇）' : '') : ''), f:() => tapPoi(p) }); } });
    WARA_M.forEach(m => { const d = dist(m.p, S.pos); if(atPlace(m.p, 55)) take({ pri:m.j === S.wara.i ? 7 : 6, d, cls:'hot', t:WARA[m.j][5] + ' 話しかける', f:() => waraTalk(m.j) }); });
    const tk = S.task;
    if(tk && tk.type === 'escort' && atPlace(tk.at, 45)) take({ pri:8, d:0, cls:'hot', t:'🏥 ' + tk.name + 'に到着', f:() => finishTask() });
    if(tk && tk.type === 'errand' && tk.step === 'bring' && atPlace(tk.home, 40)) take({ pri:8, d:0, cls:'hot', t:'📦 ' + tk.what + 'を渡す（' + tk.who + '）', f:() => errandCheck() });
    const c = CH[S.ch];
    if(atPlace(c.to, 70) && (S.found || S.hint >= 1)) take({ pri:9, d:0, cls:'hot', t:'🏁 ' + c.to.name + 'に入る', f:() => arrive() });
    lotSync();
    if(S.lot && S.lot.ph === 'draw') take({ pri:10, d:0, cls:'hot', t:'🎊 宝くじ抽選会が開催中', f:() => lottoDraw() });   // どこにいても出します
    NEAR = best;
    n.classList.remove('hot', 'talk');
    if(best){ n.textContent = best.t; if(best.cls) n.classList.add(best.cls); n.classList.add('show'); } else n.classList.remove('show');
  }

  // ---------- ✜で歩く（上＝進む・下＝戻る・左右＝向きを変える） ----------
  const speed = () => S.truckOn ? 16 : S.bikeOn ? 10 : 5.5;   // 0.1秒あたりの m（徒歩 → 🚲自転車 → 🚚軽トラ の3段階）
  function holdStart(k){
    holdStop(); if(AUTO){ autoStop(); toast('🚗 自動運転を止めました'); }
    if(blocked()) return;
    HOLD = { k, t:setInterval(() => act(k), 100) };
    act(k);
  }
  // 自分の位置が道の上にない（川・線路・公園の中・区外など）ときは、いちばん近い道の上へ移します
  const inWard = p => { try{ return !window.__EDOGAWA_IN_WARD || window.__EDOGAWA_IN_WARD(p.lat, p.lng); }catch(e){ return true; } };
  let EOR = null;
  function ensureOnRoad(){
    if(EOR) return EOR;
    EOR = (async () => {
      try{
        if(!S.pos) return false;
        if(inWard(S.pos) && (ON || snapRoad())) return true;
        needRoads(S.pos, 1);
        const pick = (p, m) => { if(!RN.nodes.length) return null; for(const r of [120, 250, 450, m]){ const s0 = rnNearest(p, r); if(s0 && inWard(s0.q)) return s0.q; } return null; };
        let to = pick(S.pos, 700);
        if(!to){
          try{
            const tgt = offsetP(S.pos, bearing(S.pos, inWard(S.pos) ? (area().c || WARD_C) : WARD_C), inWard(S.pos) ? 350 : 900);
            const r = await Promise.race([app.fetchStreetRouteOSRM ? app.fetchStreetRouteOSRM(S.pos, tgt) : null, new Promise(res => setTimeout(() => res(null), window.__EQ_FAST ? 300 : 7000))]);
            if(Array.isArray(r) && r.length > 1){ rnAdd(r.map(x => [+x.lng, +x.lat])); const q = r.map(x => ({ lat:+x.lat, lng:+x.lng })).find(inWard); if(q) to = q; }
          }catch(e){}
        }
        if(!to){ for(let i = 0; i < 25 && !to; i++){ await new Promise(r => setTimeout(r, window.__EQ_FAST ? 20 : 200)); to = pick(S.pos, 900); } }
        if(!to && RN.nodes.length){ let bd = 1e9; RN.nodes.forEach(n => { if(n.adj.length && inWard(n)){ const d = dist(S.pos, n); if(d < bd){ bd = d; to = { lat:n.lat, lng:n.lng }; } } }); if(bd > 3000) to = null; }
        if(!to) return false;
        const d = dist(S.pos, to);
        S.pos = { lat:to.lat, lng:to.lng }; ON = null; snapRoad(); alignHead();
        if(MAP && ME){ ME.setLngLat([S.pos.lng, S.pos.lat]); try{ MAP.jumpTo({ center:[S.pos.lng, S.pos.lat] }); }catch(e){} }
        if(d > 15) toast('近くの道の上へ移動しました');
        save(); paintMe(0); drawMini(); hud(); rebuild(true); nearCheck();
        return true;
      }finally{ setTimeout(() => { EOR = null; }, 50); }
    })();
    return EOR;
  }
  function holdStop(){ if(!HOLD) return; clearInterval(HOLD.t); HOLD = null; save(); }
  let CROSS_T = 0;
  function act(k){
    if(blocked()){ holdStop(); return; }
    if(HOLD && HOLD.until > Date.now()) return;
    if(k === 'left' || k === 'right'){ S.head = ((S.head || 0) + (k === 'left' ? -7 : 7) + 360) % 360; paintMe(100); return; }
    const m = k === 'up' ? speed() : speed() * .7;
    if(ON || snapRoad()){
      const r = roadStep(m, k === 'down');
      if(r === 'ward'){ toast('この先は江戸川区の外です。引き返そう'); holdStop(); paintMe(100); return; }
      if(r === 'out'){ toast('この先は、まだ行けません（章が進むと行けるようになります）'); holdStop(); return; }
      if(r === 'dead'){
        if(routeAdd(S.pos, offsetP(S.pos, S.head, 450), true)) toast('この先の道を調べています…');
        else toast('この先は道がありません。左右にスワイプして向きを変えよう');
        holdStop(); paintMe(100); return;
      }
      afterMove(m);
      if(r === 'cross' && HOLD){ HOLD.until = Date.now() + 380; if(Date.now() - CROSS_T > 8000){ CROSS_T = Date.now(); toast('交差点：⬅️ ➡️ をタップすると曲がれます'); } }
      return;
    }
    needRoads(S.pos, 1);
    const st = tilesReady(S.pos);
    if(st === 'ng' && !RN.nodes.length){ walk(k === 'up' ? m : -m); return; }   // 道のデータがまったく読めないとき（圏外など）だけ、自由に歩きます
    if(st === 'ok') routeAdd(S.pos, offsetP(S.pos, S.head, 300), true);
    toast('道のデータを読みこみ中…'); holdStop(); ensureOnRoad();
  }
  function walk(m){
    const h = rad(S.head || 0);
    const q = { lat:S.pos.lat + m * Math.cos(h) / 111000, lng:S.pos.lng + m * Math.sin(h) / (111000 * Math.cos(rad(S.pos.lat))) };
    if(!wardOk(q)){ toast('この先は江戸川区の外です。引き返そう'); holdStop(); return; }
    if(!inArea(q)){ toast('この先は、まだ行けません（章が進むと行けるようになります）'); holdStop(); return; }
    S.pos = q; afterMove(Math.abs(m));
  }
  // お使いの矢印は、いちばん近い同じ種類のお店へ（40m 動くごとに見直し）
  let SHOP_AT = null;
  function nearestShop(){
    const t = S.task; if(!t || t.type !== 'errand' || t.step !== 'buy' || !S.pos) return;
    if(SHOP_AT && dist(SHOP_AT, S.pos) < 40) return; SHOP_AT = { lat:S.pos.lat, lng:S.pos.lng };
    let best = null, bd = 1e9; (POI_ALL || []).forEach(p => { if(p.e !== t.kind || !inArea(p)) return; const d = dist(p, S.pos); if(d < bd){ bd = d; best = p; } });
    if(best && best.name !== t.name){ t.at = { lat:best.lat, lng:best.lng }; t.name = best.name; save(); drawMini(); }
  }
  function afterMove(m){
    encounterStep(m);
    nearestShop();
    approachRoads();
    needRoads(S.pos, 1);
    if(S.truckOn){ S.fuel = Math.max(0, S.fuel - Math.abs(m) / 40); if(S.fuel <= 0){ S.truckOn = false; toast('軽トラのガソリンが切れた！'); } }
    const c = CH[S.ch];
    if(!S.found && dist(S.pos, c.to) < (S.hint >= 2 ? 160 : S.hint >= 1 ? 100 : 60)){ S.found = true; paintGoal(); showDest(c.to); toast('🏁 ' + c.to.name + 'を見つけた！'); }
    paintMe(110); hud();
    if(++TICK % 12 === 0){ save(); rebuild(); }
  }
  // 🚚ヒロシの軽トラ：占いのラッキーアイテムが🚗の日（と選挙戦の章）に使えます
  const truckAvail = () => truckDay();   // 🚚は占いのラッキーアイテムが🚗の日だけ
  function toggleTruck(){
    if(blocked()) return;
    if(!truckAvail()){ toast('🚚ヒロシの軽トラは、占いのラッキーアイテムが🚗の日に使えます'); return; }
    if(!S.truckOn && S.fuel <= 0){ toast('ガソリンがありません（章が進むと、ヒロシが入れてくれます）'); return; }
    S.truckOn = !S.truckOn; if(S.truckOn) S.bikeOn = false; hud(); paintMe(300); save();
  }
  // 🚲レンタサイクル：占いのラッキーアイテムが🚲の日に使えます
  function toggleBike(){
    if(blocked()) return;
    if(!bikeDay()){ toast('🚲レンタサイクルは、占いのラッキーアイテムが🚲の日に使えます'); return; }
    S.bikeOn = !S.bikeOn; if(S.bikeOn) S.truckOn = false; hud(); paintMe(300); save();
  }

  // ---------- 会話・ミニイベント ----------
  // お礼：ヒントがそろうまでは目的地のヒント。そろったあとは、ときどきアイテム（地域振興券・宝くじ・飲食店のタダ券）
  const THANKS = ['江戸川区も、まだまだ捨てたもんじゃないね。', '今度うちにも寄ってってね。お茶くらい出すから。', 'このご恩は忘れないよ。近所のみんなにも話しておくね。', 'いい人に会えたなあ。今日はいい日だ。', '困ったときはお互いさまだね。あんたも何かあったら言ってね。'];
  // 区長選への出馬が決まってから（第十七章〜）のお礼
  const THANKS_ELECTION = ['あなたみたいな人が区長になってくれたらねえ。応援してるよ！', '選挙、がんばってね！ 一票入れるからさ。'];
  const thanksPool = () => S.ch >= CH.findIndex(c => c.no === '第十七章') ? THANKS.concat(THANKS_ELECTION) : THANKS;
  // 双六・散歩と同じ「江戸川地域振興券」（アイテム coupon・1枚￥100,000分）。双六を遊んでいないときは、散歩と同じく次に双六を遊ぶときに渡ります
  const SAMPO_ITEMS = 'edogawa_sampo_items_v1', POST_GIFT = 'edogawa_post_gift_v1';
  function giveShinko(n){
    n = n || 1; const p = me(); let now = false;
    if(p){
      try{ if(app.couponGive){ app.couponGive(p, n); now = true; } else { p.items = p.items || {}; p.items.coupon = Math.min(100, (p.items.coupon | 0) + n); now = true; } }catch(e){}
      if(now){ try{ app.addLog && app.addLog('🗺 ' + p.name + '：江戸川クエストのお礼に江戸川地域振興券を' + n + '枚もらいました。'); }catch(e){} syncGame(); }
    }
    if(!now){ try{ const o = JSON.parse(localStorage.getItem(SAMPO_ITEMS) || '{}') || {}; o.coupon = (o.coupon | 0) + n; localStorage.setItem(SAMPO_ITEMS, JSON.stringify(o)); }catch(e){} }
    S.items.shinko = (S.items.shinko || 0) + n;
    return '<p>🎫 お礼に<b>江戸川地域振興券</b>を' + n + '枚もらった！（双六で1枚￥100,000分として不動産の購入などに使えます' + (now ? '' : '。次に双六を遊ぶときに入ります') + '）</p>';
  }
  // 双六・散歩と同じ「江戸川ジャンボ宝くじ」。当たりは双六の抽選で決まります
  function giveLottery(renban, bara){
    const p = me(); let now = false;
    if(p && app.lotteryStore){
      try{
        const st = app.lotteryStore(p), num = () => String(Math.floor(1e4 + Math.random() * 89990)), tk = [];
        for(let i = 0; i < renban; i += 10){ const b = num(); for(let j = 0; j < 10 && i + j < renban; j++) tk.push({ type:'連番', number:b + j, gift:true }); }
        for(let i = 0; i < bara; i++) tk.push({ type:'バラ', number:num() + Math.floor(Math.random() * 10), gift:true });
        st.tickets = (st.tickets || []).concat(tk); st.renban = (Number(st.renban) || 0) + renban; st.bara = (Number(st.bara) || 0) + bara;
        st.giftRenban = (Number(st.giftRenban) || 0) + renban; st.giftBara = (Number(st.giftBara) || 0) + bara;
        now = true;
        try{ app.addLog && app.addLog('🎁 ' + p.name + '：江戸川クエストのお礼に宝くじ（連番' + renban + '枚・バラ' + bara + '枚）をもらいました。次の購入・抽選の分に入ります。'); }catch(e){}
        syncGame();
      }catch(e){}
    }
    if(!now){ try{ const o = JSON.parse(localStorage.getItem(POST_GIFT) || 'null') || { renban:0, bara:0 }; o.renban = (o.renban | 0) + renban; o.bara = (o.bara | 0) + bara; localStorage.setItem(POST_GIFT, JSON.stringify(o)); }catch(e){} }
    S.items.lottery = (S.items.lottery || 0) + renban + bara;
    return '<p>🎁 お礼に<b>江戸川ジャンボ宝くじ</b>（' + (renban ? '連番' + renban + '枚' : '') + (renban && bara ? '・' : '') + (bara ? 'バラ' + bara + '枚' : '') + '）をもらった！（双六の宝くじに入り、当たりは双六の抽選で決まります' + (now ? '' : '。次に双六を遊ぶときに入ります') + '）</p>';
  }
  function reward(p){
    if(S.hint < 3){ S.hint++; return '<p>' + esc(hintLine(p)) + '</p><p>🧭 ヒント +1（' + S.hint + '/3）</p>'; }
    const tp = thanksPool(), thanks = '<p>「' + esc(tp[Math.floor(Math.random() * tp.length)]) + '」</p>';
    if(Math.random() < .55) return thanks;
    const k = Math.random();
    if(k < .4) return thanks + giveShinko();
    if(k < .7) return thanks + (Math.random() < .5 ? giveLottery(10, 0) : giveLottery(0, 10));
    const rs = S.coupons.length < CP_MAX && farEnough((POI_ALL || []).filter(q => q.e === '🍽' && !cpHas(q.name)), p);
    if(rs){ S.coupons.push({ name:rs.name, lat:rs.lat, lng:rs.lng }); return thanks + '<p>🍽 お礼に<b>' + esc(rs.name) + 'のタダ券</b>をもらった！（' + dir8(bearing(p, rs)) + 'へ約' + Math.round(dist(p, rs) / 10) * 10 + 'm・縮小マップに🍽）</p>'; }
    return thanks + giveShinko();
  }
  function hintLine(x){
    const c = CH[S.ch], lv = S.hint, b = bearing(x, c.to), d = dist(x, c.to);
    const name = c.to.name;
    if(lv === 0) return '「' + name + '？ それなら、ここから' + dir8(b) + 'のほうだよ。」';
    if(lv === 1){
      const lm = (POI_ALL || []).filter(p => p.name !== name && dist(p, c.to) < 220 && /🚉|🏣|⛲️|🏫|🏪|⛩️|🚨/.test(p.e)).sort((p, q) => dist(p, c.to) - dist(q, c.to))[0];
      return lm ? '「' + name + 'ならね、近くに' + lm.e + '「' + lm.name + '」があるはずだよ。そこを目印にするといい。」' : '「' + name + 'は、' + dir8(b) + 'の方角に、ずっと行ったところさ。」';
    }
    if(lv === 2) return '「ああ、' + name + 'か。ここからなら歩いて' + Math.max(1, Math.round(d / 80)) + '分くらい、' + dir8(b) + 'のほうだね。行けばすぐ分かるよ。」';
    return '「' + name + 'なら、もう分かってるだろ？ がんばってね！」';
  }
  // ---------- 物々交換（1本の水から始まる50回の人助け。中身は「わらしべ長者」）----------
  // 本編・困りごとと同時に進みます（クリアしなくても本編はクリアできます）。順番どおりにしか助けられません
  // 画面には「わらしべ」の言葉は出しません。住民の顔は WARA の6番目
  // WARA_AR：地域（f〜t：本編の章の番号でいうと、この地域を通るころ。t を過ぎると「飛ばした」扱い）
  const WARA_AR = [
    { n:'西葛西駅', f:0, t:1 }, { n:'行船公園', f:1, t:2 }, { n:'新左近川', f:2, t:3 }, { n:'葛西駅', f:3, t:4 },
    { n:'宇喜田', f:4, t:5 }, { n:'タワーホール船堀', f:5, t:6 }, { n:'ボートレース江戸川', f:6, t:7 }, { n:'春江町', f:7, t:8 },
    { n:'小岩フラワーロード', f:8, t:9 }, { n:'葛西臨海公園', f:9, t:10 }, { n:'平井駅', f:10, t:11 }, { n:'鹿骨', f:11, t:12 },
    { n:'篠崎', f:12, t:13 }, { n:'地下鉄博物館（葛西駅）', f:13, t:15 }, { n:'総合文化センター', f:15, t:16 }, { n:'船堀駅', f:16, t:20 }, { n:'西葛西駅', f:16, t:20 }
  ];
  // わらしべの品（0 がはじまりの水。k 回目の交換で WARA_IT[k] を渡して WARA_IT[k+1] をもらう）
  let WARA_IT = [
    ['🥤', 'ミネラルウォーター'], ['☂️', '折りたたみ傘'], ['🫓', '焼きたてナンの無料券'], ['👜', '折りたたみのエコバッグ'], ['🥬', '朝採れの小松菜'],
    ['🐠', '手作りの金魚ストラップ'], ['🔭', '双眼鏡'], ['🛶', 'カヌーのパドル'], ['🪑', '折りたたみチェア'], ['🎣', 'コンパクトな釣り竿'],
    ['🛞', '携帯用の空気入れ'], ['📁', '非売品のクリアファイル'], ['🖊️', '高級ボールペン'], ['🫙', '江戸前つくだ煮'], ['🪴', '鉢植えの朝顔'],
    ['👒', '麦わら帽子'], ['🖼️', '絶景のポストカード'], ['🎭', '演劇のチケット'], ['🖋️', '万年筆のインクセット'], ['👛', '革の小銭入れ'],
    ['🪭', '江戸扇子'], ['🍜', '小松菜うどん'], ['🐟', '金魚の飼育セット'], ['🎐', '江戸風鈴'], ['🧣', '染めの手ぬぐい'],
    ['💐', '季節の花束'], ['🥫', '高級焼海苔の缶'], ['⌚', '昭和レトロな腕時計'], ['🎡', '観覧車のペア優先券'], ['📷', 'カーボンの三脚'],
    ['🫛', '枝豆の大袋'], ['🪛', '電動ドライバー'], ['🥃', '江戸切子のタンブラー'], ['💿', 'クラシックの名盤レコード'], ['🌿', 'つりしのぶ'],
    ['🚲', '整備済みの自転車'], ['🍈', '高級メロン'], ['🪵', '江戸組子のコースター'], ['🍡', '老舗の和菓子詰め合わせ'], ['💼', '革のビジネスバッグ'],
    ['🚃', 'Nゲージの限定セット'], ['📸', '望遠レンズ'], ['🍶', '江戸切子のぐい呑み'], ['🎟️', 'コンサートのVIPチケット'], ['🎻', 'バイオリン'],
    ['📜', 'らんちゅうの権利書'], ['🔑', 'クラシックカーの鍵'], ['🗝️', '駅前の空き店舗の鍵'], ['🏪', 'アンテナショップの共同オーナー'], ['🌏', '世界とのコラボ契約'],
    ['🤝', '1本の水から始まった絆']
  ];
  // [地域, 緯度, 経度, 困りごと, お礼, 住民の顔]
  let WARA = [
    [0, 35.66352, 139.85962, 'ベンチにぐったり座りこんだおばあさんが、か細い声で「お水……お水を……」', 'すっかり元気になったおばあさん。「命の恩人だわ。雨上がりだから、またひと雨来るかもしれないよ。予備の折りたたみ傘、持っていきなさい」', '👵'],
    [0, 35.66560, 139.85850, 'インド食材店の前で、配達に出ようとした店長さんが「また降ってきた……傘がない！」と空を見上げている。', '「助かった！これはお礼！」と、近くの姉妹店の焼きたてナン無料券を3枚くれた。', '👳'],
    [0, 35.66050, 139.86100, '公園の近くで、部活帰りの腹ペコな高校生たちが「今日の夕飯、足りるかな……」。', '「マジっすか！」と大喜び。お礼に新品の折りたたみエコバッグをくれた。', '🧑‍🎓'],
    [1, 35.67000, 139.85850, '直売所帰りの人が「袋が破れて、野菜が全部落ちそう！」と困っている。', '「助かったわ！多めに買っちゃった江戸川名産の朝採れ小松菜、お裾分けね」', '👩'],
    [1, 35.67180, 139.85780, '自然動物園の近くで、お弁当を作っていたお母さんが「彩りの緑を忘れちゃった！」と頭を抱えている。', 'そばで和雑貨を広げていたおばあさんが感心して、金魚をかたどった手作りのストラップをくれた。', '👩'],
    [1, 35.67120, 139.85600, '平成庭園の池のほとりで、カバンのストラップをなくした女の子が泣いている。', '女の子は満面の笑み。お父さんが「鳥を見ようと持ってきたけど、予備があるから」と双眼鏡をくれた。', '👧'],
    [2, 35.65700, 139.86900, '新左近川親水公園のほとりで、カヌーの指導員が「対岸のブイがずれている気がするけど、よく見えない……」', '「助かった！買い替えて使わなくなったけど、まだまだ使えるパドルだ」', '🧔'],
    [2, 35.65600, 139.87200, '川べりでバーベキューの準備をしていた若者たちが「流木に手が届かない！」と騒いでいる。', 'パドルで見事に引き寄せた。お礼に新品同様の折りたたみチェアをくれた。', '🧑'],
    [2, 35.65550, 139.86550, '立ったまま釣りをしていたご老人が、腰をさすりながら「椅子を忘れてしまって……もう限界だ」', '「これでゆっくり釣りができる。わしは予備があるから」とコンパクトな釣り竿をくれた。', '👴'],
    [3, 35.66300, 139.87250, '高架下の駐輪場で、排水溝のすき間に鍵を落としたサラリーマンが青い顔をしている。', '釣り竿の先で見事に救出！「さっき買ったばかりの携帯用の空気入れ、どうぞ」', '🧑‍💼'],
    [3, 35.66400, 139.87350, '駅前で、自転車のタイヤがぺちゃんこになった学生が泣きそうになっている。', '「ありがとうございます！区のイベントでもらった非売品のクリアファイルです」', '🧑‍🎓'],
    [3, 35.66450, 139.87200, 'カフェのテラス席で、風に飛ばされそうな書類を必死に押さえているビジネスマン。', '「神様ですか！？」と、胸ポケットから予備の高級ボールペンをくれた。', '👨‍💼'],
    [4, 35.67050, 139.86400, '宇喜田の公園の近くで、回覧板にサインしようとしたおじいさんが「インクが出ない！」', '「書きやすいペンだねぇ」と喜んで、老舗の江戸前つくだ煮の瓶詰めをくれた。', '👴'],
    [4, 35.67200, 139.86650, '畑仕事の手を休めた農家さんが「お昼のおかずを忘れちゃったよ」と笑っている。', '「うまい！これはお礼だ」と、見事な鉢植えの朝顔をくれた。', '🧑‍🌾'],
    [4, 35.67350, 139.86500, '庭先で「緑のカーテンを作りたいのに、苗が売り切れで……」とため息をつく人。', 'お礼に、新品のつば広の麦わら帽子をくれた。', '👩‍🦰'],
    [5, 35.68460, 139.86500, 'タワーホール船堀の広場で、日差しにクラクラしている旅行者がいる。', '「Thank you!」自分で撮ったスカイツリーと富士山の絶景ポストカードをくれた。', '👱'],
    [5, 35.68420, 139.86450, 'ロビーで「東京のお土産を買い忘れた！」と焦っている出張帰りの人。', '「今日行けなくなってしまったので」と、近くのホールの演劇チケットをくれた。', '👩‍💼'],
    [5, 35.68380, 139.86550, '入り口で「チケットが完売で入れない……」と肩を落とすカップル。', '「文具店の福引で当たったけど、使わないので」と美しいボトルインクのセットをくれた。', '💑'],
    [6, 35.69200, 139.86220, 'ボートレース江戸川の外で、手紙を書いていた作家風の人が「インクが切れた……」と絶望している。', 'お礼に、使いこんだ味のある革の小銭入れをくれた。', '🧑‍🎨'],
    [6, 35.69300, 139.86100, '川沿いの売店で、おじさんがお釣りの小銭をポケットからぶちまけている。', '「粋だねぇ！」と喜んで、風情ある江戸扇子をくれた。', '👨‍🦲'],
    [6, 35.69150, 139.86300, 'レース場から出てきた人が「暑くてたまらん！扇ぐものがない！」と汗だく。', 'お土産に買っていた「小松菜うどん」の箱をくれた。', '🧔'],
    [7, 35.68000, 139.87600, '春江町の住宅街で、一人暮らしの青年が「昼ごはん、どうしよう……」と困っている。', '「引っ越すので誰かに譲りたくて」と、金魚の飼育セット（水槽とフィルター）をくれた。', '🧑'],
    [7, 35.67850, 139.87350, '金魚の問屋さんの前で、お客さんが「金魚を買うのに、水槽を買い忘れた！」', '店主が「商売繁盛に一役買ってくれたね」と、澄んだ音の江戸風鈴をくれた。', '👨‍🦳'],
    [7, 35.68100, 139.87450, '古民家風のカフェの軒先で、店主が「夏の飾りがひとつ足りなくて寂しいのよ」', 'さっそく風鈴を吊るして大喜び。お店オリジナルの染め手ぬぐいをくれた。', '👩‍🍳'],
    [8, 35.73050, 139.88120, 'フラワーロードで、重い荷物を運んで汗まみれの花屋の店員さん。', '「ありがとうございます！」と、色あざやかな季節の花束をくれた。', '💁'],
    [8, 35.73250, 139.88220, '駅の近くで「結婚記念日なのに、花屋が閉まっていた……」と青ざめている人。', '「命の恩人です！」と、いただきものの高級焼海苔の缶をくれた。', '🤵'],
    [8, 35.73000, 139.88200, '商店街の片隅で、骨董屋のおじさんが「おにぎりに巻く海苔を忘れた」と笑っている。', '「磨けば光るぞ」と、昭和レトロな手巻きの腕時計をくれた。', '🧓'],
    [9, 35.64370, 139.86150, '葛西臨海公園駅前の広場で、スマホの電池が切れて時間が分からないカップル。', '「仕事でもらったんですけど」と、ダイヤと花の大観覧車のペア優先券をくれた。', '💑'],
    [9, 35.64350, 139.85750, '観覧車の下で、カメラマンが「列が長すぎて、夕日に間に合わない！」と焦っている。', '「これで最高の1枚が撮れます！」と、予備の軽いカーボン三脚をくれた。', '🧔‍♂️'],
    [9, 35.64200, 139.86000, '海辺の広場で、家族写真を撮りたいのにカメラの置き場がない家族。', '三脚でタイマー撮影を手伝うと、農家のお父さんが江戸川産の枝豆を保冷バッグいっぱいにくれた。', '👨‍👩‍👧'],
    [10, 35.70450, 139.83800, '旧中川沿いで、日曜大工の休憩中の職人さんが「つまみがないな……」', '「最高だ！」と、買い替えたばかりの電動ドライバーをくれた。', '👷'],
    [10, 35.70620, 139.84300, '平井駅前の商店街で、ガラス工房の若旦那が「棚のネジがゆるんで……」と困っている。', 'ササッと直すと「小さな気泡が入ったB級品ですが、自慢の江戸切子です」と輝くタンブラーをくれた。', '🧑‍🔧'],
    [10, 35.70720, 139.84180, '駅近くの純喫茶のマスターが「大切にしていたグラスを割ってしまった……」と落ちこんでいる。', 'マスターは涙ぐんで喜び、店に飾っていた希少なクラシックの名盤レコードをくれた。', '👨‍🍳'],
    [11, 35.71250, 139.89550, '鹿骨の静かな通りで、ガレージを整理していた音楽好きのおじさん。', '「探していた盤だ！」と大興奮。軒先の見事な「つりしのぶ」を譲ってくれた。', '🧔'],
    [11, 35.71050, 139.89300, '庭先で、茶道の先生が「お茶会に、涼やかな緑が欲しかったのよ」', '「孫が置いていったけど、もう乗らないから」と、ピカピカに整備された自転車をくれた。', '👵'],
    [11, 35.71400, 139.89900, '畑道で、チェーンが切れて動けなくなった配達員さん。', 'お礼にと、余分に届いた高級メロンをくれた。', '👨‍🔧'],
    [12, 35.70850, 139.90650, '篠崎公園の近くで、親戚への手土産を落として割ってしまった人。', '「本当にありがとう！」と、職人の父が作った江戸組子のコースターをくれた。', '🙇'],
    [12, 35.70600, 139.90300, '篠崎駅近くの和菓子屋で、女将さんが「新商品の撮影に、おしゃれな小物が欲しいの」', '「ぴったり！」と、店いちばんの和菓子の詰め合わせをくれた。', '👩‍🦳'],
    [12, 35.70550, 139.90450, '図書館の前のベンチで、若い起業家がお腹を空かせてぐったりしている。', '元気を取り戻して「自分のスタイルに合わなかった新品のバッグです」と革のビジネスバッグをくれた。', '🧑‍💻'],
    [13, 35.66280, 139.87420, '地下鉄博物館の近くで、バッグの持ち手がちぎれて資料が散らばった人。', '「実は鉄道模型のメーカーに勤めていまして」と、非売品のNゲージのセットをくれた。', '👨‍💼'],
    [13, 35.66240, 139.87370, '博物館の出口で、孫への誕生日プレゼントが売り切れて途方に暮れているおじいさん。', '涙ぐんで感謝し、昔使っていたカメラの望遠レンズをくれた。', '👴'],
    [13, 35.66050, 139.88400, '川沿いで野鳥を撮っていたカメラマンが、レンズを落として割ってしまった。', '「これで仕事が続けられます！」と、家宝の最高級の江戸切子のぐい呑みをくれた。', '🧑‍🦱'],
    [14, 35.71180, 139.86880, '総合文化センターの楽屋口で、プロデューサーが「海外からのお客様へのお土産が……」と悩んでいる。', '「これ以上のものはない！」と、今夜のコンサートのVIPチケットをくれた。', '🕴️'],
    [14, 35.71100, 139.86780, 'ロビーで「どうしても今日の演奏を聴きたかったのに……」と涙ぐむ音大生。', '「私にはもう新しい楽器があるので」と、丁寧な作りのバイオリンをくれた。', '👩‍🎓'],
    [14, 35.71250, 139.87000, 'センター裏の公園で、学校の音楽の先生が「バイオリンを壊してしまって……」', '先生の実家は老舗の養魚場。全国大会級の「らんちゅう」を1ペアもらえる権利書をくれた。', '👩‍🏫'],
    [14, 35.71050, 139.86950, '通りすがりの老紳士が権利書を見て「なんと！伝説の養魚場のらんちゅうか！」と目を丸くした。', '「わしはもう免許を返納する。愛車と交換してくれんか」と、ピカピカのクラシックカーの鍵をくれた。', '🧓'],
    [15, 35.68340, 139.86300, '船堀駅前で、不動産会社の会長が「昔、あの車で妻とデートしたんだ……もう一度乗りたい」と目を潤ませている。', '「お礼に、駅前でずっと空いていた小さな店舗を君に譲ろう！」と鍵をくれた。', '👨‍🦳'],
    [15, 35.68420, 139.86350, '空き店舗の前で、若い建築家が「江戸川の名産を集めて、世界へ発信する店を作りたい」と熱く語っている。', '店舗を提供すると、アンテナショップの共同オーナーに迎えてくれた。', '👷'],
    [15, 35.68300, 139.86480, '小松菜スイーツ、泳ぐ金魚、江戸切子の展示――お店はSNSで世界に広まり、海外のバイヤーが訪ねてきた。', '区から感謝状が届き、パリやニューヨークの百貨店とのコラボ契約が決まった！', '🧑‍💼'],
    [16, 35.66352, 139.85962, 'あの日と同じ、西葛西のベンチ。休んでいるおばあさんと目が合った。「あら、あんた。あの日、お水をくれた……」', 'もう1本買っておいた冷たいミネラルウォーターを差し出した。1本の水から始まった50回の奇蹟は、今日も江戸川区のどこかで、新しい物語を生み続けている。', '👵']
  ];
  // お話は data/warashibe.md から読みこみます（読めないときは、ここに書いてある同じ内容で）
  function parseWara(md){
    const lines = String(md).replace(/\r\n/g, '\n').split('\n');
    let start = null, cur = null, sec = '';
    const steps = [], item = v => { const m = /^(\S+)\s+(.+)$/.exec(v.trim()); return m ? [m[1], m[2].trim()] : null; };
    lines.forEach(raw => {
      const l = raw.trim(), h = /^##\s+(.+)$/.exec(l);
      if(h){ cur = null; const m = /^第\s*(\d+)\s*回[：:]\s*(.+)$/.exec(h[1]); if(m){ cur = { area:m[2].trim() }; steps.push(cur); sec = 'step'; } else sec = /はじめ/.test(h[1]) ? 'start' : ''; return; }
      const b = /^[-*]\s+(.*)$/.exec(l); if(!b) return;
      if(sec === 'start' && !start){ start = item(b[1]); return; }
      if(!cur) return;
      const kv = /^(住民|場所|もらう|困りごと|お礼)[：:]\s*(.+)$/.exec(b[1]); if(!kv) return;
      cur[kv[1]] = kv[2].trim();
    });
    const its = [start], ws = []; let prev = 0;
    for(const st of steps){
      const ll = /(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)/.exec(st['場所'] || ''), got = item(st['もらう'] || '');
      if(!ll || !got || !st['困りごと'] || !st['お礼']) return null;
      let a = WARA_AR.findIndex((x, i) => i >= prev && x.n === st.area); if(a < 0) a = WARA_AR.findIndex(x => x.n === st.area); if(a < 0) a = prev;
      prev = a;
      ws.push([a, +ll[1], +ll[2], st['困りごと'], st['お礼'], (st['住民'] || '🧑').trim()]); its.push(got);
    }
    return start && ws.length ? { its, ws } : null;
  }
  let WARA_P = null;
  function loadWara(){
    if(WARA_P) return WARA_P;
    WARA_P = (async () => {
      for(const u of ['../data/warashibe.md', 'https://shulavan.github.io/data/warashibe.md']){
        try{
          const r = await Promise.race([ fetch(u, { cache:'no-cache' }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 8000)) ]);
          if(r && r.ok){ const o = parseWara(await r.text()); if(o){ WARA = o.ws; WARA_IT = o.its; Object.keys(WSNAP).forEach(k => delete WSNAP[k]); BUILT_AT = null; if(OPEN && S.pos){ rebuild(true); hud(); } return true; } }
        }catch(e){}
      }
      return false;
    })();
    return WARA_P;
  }
  const waraOn = () => !!S.wara && S.wara.i < WARA.length;
  const waraCur = () => WARA_IT[Math.min(S.wara ? S.wara.i : 0, WARA_IT.length - 1)];
  const waraAr = j => WARA_AR[WARA[j][0]];
  // 本編の章が、いまのわらしべの地域を通りすぎた（飛ばした）
  const waraSkipped = () => waraOn() && waraLap() < 2 && S.ch > waraAr(S.wara.i).t;
  // わらしべの人は、道の上に立っています（道のデータが来たら、近くの道に寄せます）
  const WSNAP = {};
  function waraPos(j){
    if(j === 0 && S.waraStart) return S.waraStart;
    if(WSNAP[j] && WSNAP[j].n === RN.nodes.length) return WSNAP[j];
    const raw = { lat:WARA[j][1], lng:WARA[j][2] };
    if(RN.nodes.length){ const q = reachSnap(raw, 160) || rnSnap(raw, 150); if(q){ WSNAP[j] = { lat:q.lat, lng:q.lng, n:RN.nodes.length }; return WSNAP[j]; } }
    return WSNAP[j] || raw;
  }
  // 道のつながり（自分のいる道から歩いて行ける道だけ）。線路の上や川の向こうなど、たどり着けない所に人を立たせないため
  let COMP = null, COMP_N = -1;
  function comps(){
    if(COMP && COMP_N === RN.nodes.length) return COMP;
    const N = RN.nodes, c = new Int32Array(N.length).fill(-1); let id = 0;
    for(let i = 0; i < N.length; i++){ if(c[i] >= 0) continue; const st = [i]; c[i] = id; while(st.length){ const k = st.pop(); N[k].adj.forEach(m => { if(c[m] < 0){ c[m] = id; st.push(m); } }); } id++; }
    COMP = c; COMP_N = N.length; return c;
  }
  function reachSnap(p, maxM){
    if(!RN.nodes.length || !S.pos) return null;
    const c = comps(); let me = ON ? c[ON.a] : -1;
    if(me < 0){ const s0 = rnNearest(S.pos, 120); me = s0 ? c[s0.a] : -1; }
    if(me < 0) return null;
    let best = null; const i = Math.floor(p.lat / SC), j = Math.floor(p.lng / SC), r = Math.max(1, Math.ceil(maxM / 50));
    for(let di = -r; di <= r; di++) for(let dj = -r; dj <= r; dj++){
      const l = RN.seg.get(ck(i + di, j + dj)); if(!l) continue;
      for(let k = 0; k < l.length; k += 2){
        const a = l[k], b = l[k + 1]; if(c[a] !== me || !RN.nodes[a].adj.includes(b)) continue;
        const A = RN.nodes[a], B = RN.nodes[b], q = lerp(A, B, rnPrj(p, A, B)), d = dist(p, q);
        if(d <= maxM && (!best || d < best.d)) best = { d, q };
      }
    }
    return best ? best.q : null;
  }
  // 地図に出す🧑‍💼：いまの交換相手と、同じ地域のこの先の人。飛ばしたあとは、いまの交換相手だけ（この先の人は出しません）
  function waraVisible(){
    if(!waraOn()) return [];
    const i = S.wara.i, a = WARA[i][0];
    if(waraSkipped()) return [i];
    if(waraLap() < 2 && S.ch < WARA_AR[a].f) return [];   // 本編がまだこの地域に来ていない
    const out = [i];
    if(i === 0) return out;   // はじめは水を求める人だけ（ほかの人は、水を渡したあとに出ます）
    for(let j = i + 1; j < WARA.length && WARA[j][0] === a; j++) out.push(j);
    return out;
  }
  // 町の人のうわさ（飛ばしてしまったとき）
  function waraHint(){ const c = waraCur(); return '「' + waraAr(S.wara.i).n + '周辺で、' + c[1] + 'を求めている人がいたなぁ」'; }
  const waraRumor = () => waraSkipped() && Math.random() < .7 ? '<p>💬 ' + esc(waraHint()) + '</p>' : '';
  function waraTalk(j){
    if(!waraOn() || blocked()) return;
    const w = WARA[j], cur = waraCur(), i = S.wara.i, face = w[5], ar = areaOf(waraPos(j));
    SCENE = { img:sceneImg(pickScene()), face, x:30 + Math.round(Math.random() * 40), name:waraAr(j).n };
    if(j !== i){
      return modal('<div class="say"><i>' + face + '</i><p>「' + esc(WARA_IT[j][1]) + 'があったらなぁ……」</p></div><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); });
    }
    const last = i === WARA.length - 1;
    modal('<div class="say"><i>' + face + '</i><p>' + esc(w[3]) + '</p></div><p>' + (last ? '🥤 自販機で冷たい水を買って、渡してあげよう。' : '🎒 持っている' + cur[0] + ' <b>' + esc(cur[1]) + '</b>で、助けられそう。') + '</p>' +
      '<button type="button" class="btn" id="eq-yes">' + (last ? '水を<br>渡す' : '助ける') + '</button><button type="button" class="btn sec" id="eq-no">ごめんなさい<br>急いでいて</button>', b => {
      b.querySelector('#eq-no').onclick = () => { unmodal(); nearCheck(); };
      b.querySelector('#eq-yes').onclick = () => {
        S.wara.i++; S.helped++; badgeHelp();
        const got = WARA_IT[S.wara.i], gv = addRecog(ar, 5), sl = statLine([stat(S.wara.i % 2 ? 'luck' : 'wealth', 1)]);
        let ex = '';
        if(S.wara.i === WARA.length){
          const L = waraLap() + 1;
          ex = '<h3>🎉 1本の水から始まった、50の奇蹟！</h3>' + giveShinko(3) + giveLottery(10, 0) + '<p>🔁 <b>' + L + '周目</b>がはじまります！ 江戸川区のどこでも、困っている人に出会えます（認知度 ＋' + (L * 10) + '%）。</p>';
          // 2周目へ（いままでの品の履歴は、マイページに最大50件まで残ります）
          S.wara.lap = L; S.wara.i = 0; S.waraStart = null; Object.keys(WSNAP).forEach(k => delete WSNAP[k]);
        }
        else if(S.wara.i % 10 === 0) ex = giveShinko(1);
        const nx = waraOn() && WARA[S.wara.i][0] === w[0] ? '<p>このあたりに、まだ困っている人がいるみたい。</p>' : '';
        save(); hud(); BUILT_AT = null; rebuild(true); drawMini();
        modal('<div class="say"><i>' + face + '</i><p>' + esc(w[4]) + '</p></div><p>' + got[0] + ' お礼に<b>' + esc(got[1]) + '</b>をもらった！</p>' + ex + '<p>🤝 人助け！ 認知度（' + esc(AREA_NAME[ar]) + '）' + rtxt(gv) + '</p>' + sl + nx + '<button type="button" class="btn" id="eq-ok">OK</button>', b2 => b2.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); });
      };
    });
  }
  // ---------- 遭遇：歩いていると、町の人に出会います（場面の絵＋住民） ----------
  const WALKERS = (() => { const t = '🧝🧙🧛🧟🧑‍🎄🥷💂🫅🤵👰🧑‍🚀👮🕵️🧑‍✈️🧑‍🔬🧑‍⚕️🧑‍🔧🧑‍🏭🧑‍🚒🧑‍🌾🧑‍🏫🧑‍🎓🧑‍💼🧑‍⚖️🧑‍💻🧑‍🎤🧑‍🎨🧑‍🍳👳🧕👲'; try{ return [...new Intl.Segmenter('ja', { granularity:'grapheme' }).segment(t)].map(x => x.segment); }catch(e){ return Array.from(t); } })();
  const SCENES = { hospital:'病院の待合室', museum:'魔法の文学館の前', walkway:'公園沿いの散歩道', pergola:'パーゴラの公園', shotengai:'商店街', park:'公園', danchi:'団地', station:'駅前', crosswalk:'横断歩道', shrine:'神社' };
  const sceneImg = k => 'https://shulavan.github.io/img/quest/scene-' + k + '.svg';
  // いまいる場所に合う場面を選びます
  const KIKI = { lat:35.6478, lng:139.8770 };
  function pickScene(){
    const P = POI_ALL || [], near = (es, m) => P.some(p => es.includes(p.e) && dist(p, S.pos) < m), cnt = (es, m) => P.filter(p => es.includes(p.e) && dist(p, S.pos) < m).length;
    const opts = [];
    if(near(['🚉'], 200) || near(['🚏'], 45)) opts.push('station');
    if(near(['⛩️'], 110)) opts.push('shrine');
    if(near(['⛲️', '🛝', '🌿', '🏞️', '🌸'], 90)) opts.push('park', 'walkway');
    if(dist(S.pos, KIKI) < 600) opts.push('museum', 'museum');   // 魔法の文学館（角野栄子児童文学館・なぎさ公園）のまわり
    if(cnt(['🍽', '🛒', '🏪', '☕️', '💊'], 110) >= 4) opts.push('shotengai');
    if(ON){ const N = RN.nodes, k = ON.t >= .5 ? ON.b : ON.a; if(N[k] && N[k].adj.length >= 3 && dist(N[k], S.pos) < 25) opts.push('crosswalk'); }
    if(!opts.length) opts.push(['danchi', 'crosswalk', 'walkway'][Math.floor(Math.random() * 3)]);
    return opts[Math.floor(Math.random() * opts.length)];
  }
  const LEAD = { guide:'このあたりの地理にくわしそうな人がいます', hint:'目的地のことを知っていそうな人がいます', sick:'具合が悪そうな人がいます', errand:'困ってそうな人がいます', secret:'何か言いたそうな人がいます', chat:'話したそうな人がいます' };
  let ENC_GAP = 180;   // 出会う間隔（m）。これまでの半分ほどの頻度に
  function encounter(){
    if(blocked() || NV) return;
    holdStop();
    const r = Math.random();
    let role;
    if(S.task){   // 困りごとを受けているあいだは、新しい困りごとは出さず、行き先を教えてくれる人が多くなります
      role = r < .5 ? 'guide' : (S.hint < 3 && r < .72) ? 'hint' : r < .8 && S.coupons.length < CP_MAX ? 'secret' : 'chat';
    } else if(S.coupons.length && r < .2) role = 'guide';
    else { const q = Math.random(); role = S.hint < 3 && q < .38 ? 'hint' : q < .53 ? 'sick' : q < .70 ? 'errand' : q < .80 && S.coupons.length < CP_MAX ? 'secret' : 'chat'; }
    // ときどき、ミニゲームに誘う人（🤡Ｑィーズ・🥸知っとり先生・🤖KaKuゲート・🥳ジュゲーム）
    let juge = null;
    if(Math.random() < (window.__EQ_MGP != null ? window.__EQ_MGP : .22)){ juge = jugeGame(S.pos); const c = ['quiz', 'shiri', 'fight'].concat(juge ? ['juge', 'juge'] : [], nearRiver(S.pos) ? ['canoe', 'canoe'] : []); role = c[Math.floor(Math.random() * c.length)]; if(role !== 'juge') juge = null; }
    const x = { id:'e' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), lat:S.pos.lat, lng:S.pos.lng, face:MG_PEOPLE[role] ? MG_PEOPLE[role].face : WALKERS[Math.floor(Math.random() * WALKERS.length)], role, juge, seed:Math.floor(Math.random() * 1e6) };
    const k = (role === 'errand' || role === 'sick') ? 'pergola' : pickScene();   // 困りごとの人は、パーゴラの公園で
    SCENE = { img:sceneImg(k), face:x.face, x:30 + Math.round(Math.random() * 40), name:SCENES[k] };
    lotCount();   // 宝くじ：会った住民の数
    const f = $('eq-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    // 場面の絵が読みこまれてから（最大0.7秒）ウィンドウを出します（灰色の枠のあとで絵が出ないように）
    const sim = new Image(); sim.src = SCENE.img; const t0 = Date.now();
    const show = fn => { const w = () => (sim.complete || Date.now() - t0 > 700 || window.__EQ_FAST) ? fn() : setTimeout(w, 40); w(); };
    setTimeout(() => show(() => {
      modal('<p class="lead">' + esc(MG_PEOPLE[role] ? MG_PEOPLE[role].lead : LEAD[role]) + '<br>話しかけてみますか？</p><button type="button" class="btn" id="eq-yes">はい</button><button type="button" class="btn sec" id="eq-no">いいえ</button>', b => {
        b.querySelector('#eq-yes').onclick = () => talk(x);
        b.querySelector('#eq-no').onclick = () => { unmodal(); nearCheck(); };
      });
    }), window.__EQ_FAST ? 0 : 260);
  }
  // 歩いた距離で、ときどき出会います（軽トラ・乗りものの中では出会いません）
  function encounterStep(m){
    if(RIDING || BUSY || NV || MG_ON) return;   // ミニゲーム中は出会いません
    if(petStep(m)) return;
    S.encAcc = (S.encAcc || 0) + Math.abs(m);
    if(S.encAcc >= ENC_GAP){ S.encAcc = 0; ENC_GAP = 140 + Math.random() * 220; encounter(); }
  }
  // ---------- ペット（🐶）：双六・散歩と同じ中身（お金・乗り物・御朱印・アイテム・不動産）を、歩いて約1kmごとに拾ってきます ----------
  // 中身の決め方と受け取りは双六のペットと共通（app.__edoPetFetch）。もらったものは双六のプレーヤーに入ります
  let PET_BUSY = false, PET_GAP = 800 + Math.random() * 400;
  function petStep(m){
    if(!petOn() || PET_BUSY || !app.__edoPetFetch) return false;
    S.petAcc = (S.petAcc || 0) + Math.abs(m);
    if(S.petAcc < PET_GAP || $('eq-md').classList.contains('show')) return false;
    S.petAcc = 0; PET_GAP = 800 + Math.random() * 400; save();
    petFetch(); return true;
  }
  // 拾いに行く動き：双六（__edoPetRunFx）・散歩と同じ。「⁉️」→ 画面の外へ駆けていき → もどってきます
  async function petRunFx(){
    const g = petEl(); if(!g || window.__EQ_FAST) return;
    const W = (ms) => new Promise(r => setTimeout(r, ms));
    const R = g.getBoundingClientRect(), H = innerWidth, V = innerHeight;
    if(R.right < 0 || R.left > H || R.bottom < 0 || R.top > V) return;
    try{ g.__life && g.__life.stop(); }catch(e){}
    g.classList.add('alert'); await W(1100); g.classList.remove('alert');
    const q = document.createElement('div'); q.className = 'edo-map-pet run'; q.innerHTML = '<span class="pt">🐶</span>';
    q.style.cssText = 'position:fixed;left:' + R.left + 'px;top:' + R.top + 'px;z-index:2147480000;';
    document.body.appendChild(q); g.style.visibility = 'hidden';
    const k = Math.floor(Math.random() * 4); let x = 0, y = 0;
    if(k === 0) x = -(R.right + 30); else if(k === 1) x = H - R.left + 30; else if(k === 2) y = -(R.bottom + 30); else y = V - R.top + 30;
    if(k < 2) y = (Math.random() - .5) * V * .5; else x = (Math.random() - .5) * H * .6;
    q.classList.toggle('flip', x > 0); q.style.transition = 'transform .7s cubic-bezier(.5,0,.9,.6)'; void q.offsetWidth; q.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    await W(760); q.style.visibility = 'hidden'; await W(1000); q.style.visibility = '';
    q.classList.toggle('flip', x < 0); q.style.transition = 'transform .7s cubic-bezier(.1,.4,.5,1)'; q.style.transform = 'translate(0,0)';
    await W(760); q.remove(); g.style.visibility = '';
  }
  function snack(ic, html){
    let n = $('eq-snack'); if(!n){ n = document.createElement('div'); n.id = 'eq-snack'; n.className = 'eq-snack'; $('edo-quest').appendChild(n); }
    n.innerHTML = '<span class="ic">' + ic + '</span>' + html;
    n.classList.add('show'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('show'), 3200);
  }
  async function petFetch(){
    const p = me(); if(!p || PET_BUSY || !app.__edoPetFetch) return null;
    PET_BUSY = true; holdStop();
    // ペットがかけていって、もどってきます
    await petRunFx();
    let r = null;
    app.__edoPetQuiet = true;
    try{ r = await app.__edoPetFetch(p); }catch(e){ console.warn('[quest] pet', e); }
    finally{ app.__edoPetQuiet = false; }
    try{ app.saveGameState && app.saveGameState(); }catch(e){}
    PET_BUSY = false;
    if(!r) return null;
    footInfo();
    // 小さいもの（少しのお金・乗りもの・アイテム・御朱印）はスナックバーで。大当たりのお金（1万円〜）・不動産・空の旅はお知らせ画面で
    const big = r.kind === 'prop' || (r.kind === 'money' && (+r.amount || 0) >= 10000) || r.emoji === '🚁' || r.emoji === '✈️';
    if(!big){ snack(r.ic, esc(r.t.replace(/！$/, '')) + ' <b>' + esc(r.x) + '</b>'); return r; }
    SCENE = null;
    modal('<div class="eq-petget"><span class="p">🐶</span><span class="g">' + esc(r.ic) + '</span></div><p class="lead">' + esc(r.t) + '</p><p class="eq-petx"><b>' + esc(r.x) + '</b></p><p style="text-align:center;color:#64748b;font-size:13px">江戸川双六の持ちものに入りました</p><button type="button" class="btn" id="eq-ok">OK</button>', b => {
      b.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); };
    });
    return r;
  }
  function talk(x){
    if(S.seen[x.id]){ return toast(x.face + '「また会ったね！」'); }
    if(MG_PEOPLE[x.role]) return mgTalk(x);
    const c = CH[S.ch], ar = areaOf(x);
    const done = (gain, msg, extra) => {
      S.seen[x.id] = 1; S.talked++; const gv = addRecog(ar, gain); save(); hud();
      if(x.el){ x.el.classList.add('done'); x.el.classList.remove('ev'); const dm = x.el.querySelector('.dm'); if(dm) dm.remove(); }
      const tk = Math.random() < (window.__EQ_TKP != null ? window.__EQ_TKP : .1) ? giveTicket(1) : '';
      modal('<div class="say"><i>' + x.face + '</i><p>' + msg + '</p></div>' + (extra || '') + tk + waraRumor() + '<p>認知度（' + esc(AREA_NAME[ar]) + '）' + rtxt(gv) + '</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); });
    };
    if(x.role === 'guide'){
      const t = S.task, cp = cpNear();
      let tgt = null, nm2 = '', what = '';
      if(t){ if(t.type === 'errand' && t.step === 'bring'){ tgt = t.home; nm2 = t.who + 'さんの家'; what = t.what + 'をたのんだ' + t.who + 'さん'; } else { tgt = t.at; nm2 = t.name; what = t.kind + ' ' + t.name; } }
      else if(cp){ tgt = cp; nm2 = cp.name; what = '🍽 ' + cp.name; }
      else if(waraSkipped()){ tgt = waraPos(S.wara.i); nm2 = waraCur()[1] + 'を求めている人'; what = WARA[S.wara.i][5] + ' ' + waraAr(S.wara.i).n + 'の人'; }
      if(!tgt) return done(1, '「このあたりは住みやすいよ。」');
      const d = dist(x, tgt), lm = (POI_ALL || []).filter(p => p.name !== nm2 && dist(p, tgt) < 160 && /🚉|🏣|🏫|🏪|⛩️|🚨|⛲️|🏥|🛒/.test(p.e)).sort((p, q) => dist(p, tgt) - dist(q, tgt))[0];
      const line = d < 40 ? '「' + nm2 + 'なら、もう目の前だよ！」' : '「' + nm2 + '？ ここから' + dir8(bearing(x, tgt)) + 'へ' + Math.max(50, Math.round(d / 50) * 50) + 'mくらい行ったところだよ。' + (lm ? lm.e + '「' + lm.name + '」' + (dist(lm, tgt) < 50 ? 'のすぐそば' : 'の近く') + 'さ。' : '') + '」';
      return done(1, esc(line), '<p>🗺 ' + esc(what) + 'の場所を教えてもらった（縮小マップの印・オレンジの矢印の方向）</p>');
    }
    if(x.role === 'hint'){
      const line = hintLine(x), up = S.hint < 3;
      if(up) S.hint++;
      return done(2, esc(line), up ? '<p>🧭 ヒントを手に入れた（' + S.hint + '/3）。矢印が目的地に近づいた！</p>' : '');
    }
    if(x.role === 'sick'){
      if(S.task) return done(1, '「うう……具合が悪くて……。（ほかの人を手伝っているなら、あとで大丈夫……）」');
      const h = farEnough((POI_ALL || []).filter(p => p.e === '🏥' || p.e === '🩺'), x);
      if(!h) return done(1, '「少し休めば大丈夫……ありがとう」');
      return modal('<div class="say"><i>' + x.face + '</i><p>「うう……朝から熱っぽくて、めまいが……。病院まで、連れていってもらえませんか……」</p></div><p>かかりつけの病院：🏥 <b>' + esc(h.name) + '</b>（' + Math.round(dist(h, x)) + 'm）</p><button type="button" class="btn" id="eq-yes">病院へ<br>連れていく</button><button type="button" class="btn sec" id="eq-no">救急車を<br>呼んでもらう</button>', b => {
        b.querySelector('#eq-yes').onclick = () => { S.task = { type:'escort', who:x.face, id:x.id, at:{ lat:h.lat, lng:h.lng }, name:h.name, kind:'🏥', area:ar }; S.seen[x.id] = 1; save(); unmodal(); hud(); nav(); toast('🏥 ' + h.name + 'へ連れていこう（オレンジの矢印）'); rebuild(true); };
        b.querySelector('#eq-no').onclick = () => done(1, '「ありがとう……電話してみます」');
      });
    }
    if(x.role === 'errand'){
      if(S.task) return done(1, '「あら、ほかの用事の途中？ 気にしないで。」');
      const e = ERRANDS[x.seed % ERRANDS.length];
      const shop = farEnough((POI_ALL || []).filter(p => p.e === e.shop), x);
      if(!shop) return done(1, '「なんとかするわ、ありがとう」');
      return modal('<div class="say"><i>' + x.face + '</i><p>「' + esc(e.line) + '」</p></div><p>' + e.shop + ' 近くの<b>' + esc(KIND_NAME[e.shop] || 'お店') + '</b>で <b>' + esc(e.what) + '</b>（' + e.price + '円）を買ってきてあげよう。</p><button type="button" class="btn" id="eq-yes">まかせて<br>ください！</button><button type="button" class="btn sec" id="eq-no">ごめんなさい<br>急いでいて</button>', b => {
        b.querySelector('#eq-yes').onclick = () => { S.task = { type:'errand', step:'buy', who:x.face, id:x.id, scene:SCENE ? SCENE.img : sceneImg('pergola'), home:{ lat:x.lat, lng:x.lng }, at:{ lat:shop.lat, lng:shop.lng }, name:shop.name, kind:e.shop, what:e.what, price:e.price, area:ar }; S.seen[x.id] = 1; save(); unmodal(); hud(); nav(); toast(e.shop + ' 近くの' + (KIND_NAME[e.shop] || 'お店') + 'へ'); rebuild(true); };
        b.querySelector('#eq-no').onclick = () => done(0, '「そう……気にしないで」');
      });
    }
    if(x.role === 'secret'){
      const r = (POI_ALL || []).filter(p => p.e === '🍽' && inArea(p) && !cpHas(p.name)).sort((p, q) => dist(p, x) - dist(q, x))[0];
      if(!r || S.coupons.length >= CP_MAX) return done(2, '「……しーっ。この街の噂話はね、銭湯で聞くのがいちばんなんだよ。」');
      S.coupons.push({ name:r.name, lat:r.lat, lng:r.lng });
      return done(2, '「……しーっ。あんた、いい人そうだから特別だよ。これ、' + esc(r.name) + 'のタダ券。店主によろしくね。」', '<p>🎫 <b>' + esc(r.name) + '</b>のタダ券をもらった！（' + dir8(bearing(x, r)) + 'へ' + Math.round(dist(x, r)) + 'm）</p>');
    }
    // ふつうの会話（答えで、伝わり方が変わります）
    const pool = TALK.any.concat(TALK[ar] || []), t = pool[x.seed % pool.length];
    modal('<div class="say"><i>' + x.face + '</i><p>「' + esc(t.s) + '」</p></div>' + t.c.map((o, i) => '<button type="button" class="opt" data-i="' + i + '">' + esc(o[0]) + '</button>').join(''), b => {
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => { const a = t.c[+o.dataset.i]; done(a[1], '「' + esc(a[2]) + '」'); });
    });
  }
  // 行き先は、すぐ着いてしまわないよう 150m〜900m 先から（なければ 80m より先、それもなければいちばん近い所）
  function farEnough(list, x){
    let L = list.filter(p => inArea(p)).map(p => ({ p, d:dist(p, x) })).sort((a, b) => a.d - b.d);
    const ld = luckyDir();   // 占いのラッキー方角に、なるべく合わせます（その方角にあることがヒントに）
    if(ld != null){ const M = L.filter(o => adiff(bearing(x, o.p), ld) <= 50); const f = M.find(o => o.d >= 150 && o.d <= 900) || M.find(o => o.d >= 80); if(f) return f.p; }
    const f = L.find(o => o.d >= 150 && o.d <= 900) || L.find(o => o.d >= 80) || L[0];
    return f ? f.p : null;
  }
  // 困りごとの途中で、やめることもできます（たのんだ地域の認知度が下がります）
  // 困りごとカードをタップ：「この依頼をキャンセルします」ボタンを3秒だけ出します（ボタンの外をタップで消えます）
  function cancelTask(){
    const t = S.task; if(!t) return;
    S.recog[t.area] = Math.max(0, (S.recog[t.area] || 0) - 3); S.task = null; save(); hud(); nav(); rebuild(true); drawMini();
    toast(t.who + '「そう……仕方ないね」（認知度 -3）');
  }
  let CXL_T = 0;
  function showCancel(card){
    const o = $('edo-quest'); let bt = $('eq-cxl');
    if(!bt){ bt = document.createElement('button'); bt.type = 'button'; bt.id = 'eq-cxl'; bt.className = 'eq-cxl'; bt.textContent = 'この依頼をキャンセルします'; o.appendChild(bt);
      bt.addEventListener('click', ev => { ev.stopPropagation(); hideCancel(); cancelTask(); });
      document.addEventListener('pointerdown', ev => { const b = $('eq-cxl'); if(b && b.classList.contains('show') && ev.target !== b) hideCancel(); }, true);
    }
    const r = card.getBoundingClientRect();
    bt.style.left = Math.max(8, Math.min(innerWidth - 210, r.left + r.width / 2 - 100)) + 'px'; bt.style.top = Math.round(r.top - 52) + 'px';
    bt.classList.add('show'); clearTimeout(CXL_T); CXL_T = setTimeout(hideCancel, 3000);
  }
  function hideCancel(){ const b = $('eq-cxl'); if(b) b.classList.remove('show'); clearTimeout(CXL_T); }
  function quitTask(){
    const t = S.task; if(!t || blocked()) return;
    modal('<div class="sub">用事をやめる</div><p>' + esc(taskText(t)) + '</p><p>この用事をやめますか？<br>' + esc(AREA_NAME[t.area]) + 'の認知度が <b>3</b> 下がります。</p><button type="button" class="btn sec" id="eq-q">やめる</button><button type="button" class="btn" id="eq-c">続ける</button>', b => {
      b.querySelector('#eq-c').onclick = unmodal;
      b.querySelector('#eq-q').onclick = () => { S.recog[t.area] = Math.max(0, (S.recog[t.area] || 0) - 3); S.task = null; save(); unmodal(); hud(); nav(); rebuild(true); drawMini(); toast(t.who + '「そう……仕方ないね」（認知度 -3）'); };
    });
  }
  function taskText(t){
    if(t.type === 'escort') return t.who + ' を 🏥 ' + t.name + ' へ連れていこう';
    if(t.step === 'buy') return t.who + ' のために ' + t.kind + (KIND_NAME[t.kind] || 'お店') + 'で「' + t.what + '」を買おう';
    return '「' + t.what + '」を ' + t.who + ' に届けよう';
  }
  function finishTask(){
    const t = S.task; if(!t) return;
    if(t.type === 'escort'){
      S.task = null; S.helped++; const gv = addRecog(t.area, 5);
      const rw = reward(S.pos);
      const sl = statLine([stat('luck', 3), stat('stamina', -1)]);
      save(); hud(); nav(); rebuild(true);
      SCENE = { img:sceneImg('hospital'), face:t.who, x:28 + Math.round(Math.random() * 20), name:t.name };   // 病院の待合室
      badgeHelp();
      return modal('<div class="say"><i>' + t.who + '</i><p>「本当に助かりました……！」</p></div>' + rw + '<p>🤝 人助け！ 認知度 ' + rtxt(gv) + '</p>' + sl + '<div class="eq-row2"><button type="button" class="btn" id="eq-ok">どういたしまして</button><button type="button" class="btn sec" id="eq-mg">🏥 ミニゲームをする</button></div>', b => { b.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); }; b.querySelector('#eq-mg').onclick = () => { unmodal(); playMini('clinic'); }; });
    }
  }
  // 遠くの施設をタップ：「◯◯（87m先）」の吹き出しを出し、それをタップすると自動運転でそこまで行きます（本編の目的地は🎟️オートマチケットが要ります）
  function farPoi(p, d){
    const n = $('eq-near'), c = CH[S.ch], main = !!(c && c.to && c.to.name === p.name);
    if(AUTO && AUTO.key === 'poi:' + p.name){ autoStop(); return toast('🚗 自動運転を止めました'); }
    n.classList.remove('hot', 'talk'); n.classList.add('show');
    n.textContent = p.e + ' ' + p.name + '（' + Math.round(d) + 'm先' + (main ? '' : '・タップで自動運転') + '）';
    NEAR = main ? null : { f:() => { NEAR = null; autoGo({ lat:p.lat, lng:p.lng }, p.name, 'poi:' + p.name); } };
    clearTimeout(n._t); n._t = setTimeout(() => nearCheck(), 4000);
  }
  function tapPoi(p){
    if(blocked()) return;
    const d = dist(p, S.pos), c = CH[S.ch];
    if(!atPlace(p, 60)) return farPoi(p, d);
    const t = S.task;
    if(t && t.type === 'escort' && p.e === t.kind && p.name === t.name){ if(atPlace(p, 45)) return finishTask(); return toast(t.who + '「あと' + Math.round(d) + 'mです……」'); }
    // 用事：お店で買う → 届ける
    if(t && t.type === 'errand' && t.step === 'buy' && p.e === t.kind){
      if(money() < t.price) return modal('<p>お金が足りない……（' + t.price + '円）</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
      pay(t.price); t.step = 'bring'; t.at = t.home; save(); hud(); nav(); rebuild(true);
      return modal('<p>' + p.e + ' ' + esc(p.name) + 'で <b>' + esc(t.what) + '</b> を買った（' + t.price + '円）。</p><p>' + t.who + ' のところへ届けよう（オレンジの矢印）。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    }
    INFO_P = { p, t:Date.now() };   // このあと出すウィンドウに「施設の詳細」ボタンを付けます
    // タダ券のお店
    if(cpHas(p.name)){
      S.coupons = S.coupons.filter(c => c.name !== p.name); const gv = addRecog(areaOf(p), 3); const rw = reward(p); const sl = statLine([stat('stamina', 3), stat('luck', 1)]); save(); hud(); nav(); rebuild(true);
      SCENE = { img:sceneImg('kitchen'), face:'🧑‍🍳', x:58 };   // 厨房の絵
      return modal('<div class="say"><i>🧑‍🍳</i><p>「タダ券？ ああ、あの人の紹介か！ 遠慮しないで、たんと食べていきな！」</p></div><p>おなかいっぱい。帰りぎわ、店主が――</p>' + rw + '<p>🍽 認知度 ' + rtxt(gv) + '</p>' + sl + '<div class="eq-row2"><button type="button" class="btn" id="eq-ok">ごちそうさま！</button><button type="button" class="btn sec" id="eq-mg">🛵 ミニゲームをする</button></div>', b => { b.querySelector('#eq-ok').onclick = unmodal; b.querySelector('#eq-mg').onclick = () => { unmodal(); playMini('delivery'); }; });
    }
    if(p.e === '♨️'){
      if(S.sento[S.ch]) return modal('<p>♨️ ' + esc(p.name) + '。さっぱりした！</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
      if(money() < 600) return modal('<p>♨️ 入浴料が足りない……</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
      pay(600); const sl = statLine([stat('stamina', 3)]); S.sento[S.ch] = 1; const up = Math.min(3, S.hint + 2) - S.hint; S.hint += up; const rw = up ? '<p>' + esc(hintLine(p)) + '</p>' : reward(p); const gv = addRecog(areaOf(p), 3); save(); hud(); nav();
      return modal('<div class="say"><i>👴</i><p>「おう、見ない顔だね。……' + esc(c.to.name) + 'を探してる？ だったら――」</p></div><p>湯船で一緒になったおじいさんが、思わぬことを教えてくれた。</p>' + rw + '<p>♨️ 入浴料 600円・認知度 ' + rtxt(gv) + (up ? '・🧭 ヒント +' + up : '') + '</p>' + sl + '<button type="button" class="btn" id="eq-ok">いいお湯だった</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    }
    if(p.e === '🚏' && p.bus) return busMenu(p);
    if(p.e === '🚉') return trainMenu(p);
    if(p.e === '⛴️') return ferryMenu(p);
    if(p.e === '🏞️' && p.gwId) return greenwayRide(p);
    if(p.e === '⛩️') return goshuinAsk(p);
    if(p.lotto && !famOn()) return lottoShop(p);
    if(isBoatRace(p) && !famOn()){
      SCENE = { img:'https://shulavan.github.io/img/quest/ch-boat.svg', face:'', x:50 };   // ボートレース江戸川の絵（第七章と同じ）
      return modal('<p>🚤 <b>' + esc(p.name) + '</b></p><p>ボートレース江戸川。舟券を買って、レースを見ていきますか？</p><div class="eq-row2"><button type="button" class="btn" id="eq-yes">競艇で遊ぶ</button><button type="button" class="btn sec" id="eq-no">やめる</button></div>', b => { b.querySelector('#eq-no').onclick = unmodal; b.querySelector('#eq-yes').onclick = () => { unmodal(); playMini('boat'); }; });
    }
    if(p.dogrun){
      if(!petOn()) return modal('<p>🐕 <b>' + esc(p.name) + '</b></p><p>相棒の🐶がいると、「ドッグ・らんらんらん♫」に出場できます。</p><p style="font-size:13px;color:#64748b">🐶は、散歩モードで目的地まで歩いてクリアすると、ついてくるようになります。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => { b.querySelector('#eq-ok').onclick = unmodal; });
      return modal('<p>🐕 <b>' + esc(p.name) + '</b></p><p>🐶と「ドッグ・らんらんらん♫」に出場しますか？<br><span style="font-size:13px;color:#64748b">フリスビー・ハードル・玉入れ・だるまさんがころんだ・100m走の5種目。合計点 × ￥100 が賞金です。</span></p><div class="eq-row2"><button type="button" class="btn" id="eq-yes">出場する</button><button type="button" class="btn sec" id="eq-no">やめる</button></div>', b => { b.querySelector('#eq-no').onclick = unmodal; b.querySelector('#eq-yes').onclick = () => { unmodal(); playMini('dogrun'); }; });
    }
    if(p.e === '🎰' && p.pachinko) return modal('<p>🎰 <b>' + esc(p.name) + '</b></p><p>お店に入って、パチンコで遊んでいきますか？</p><div class="eq-row2"><button type="button" class="btn" id="eq-yes">入店する</button><button type="button" class="btn sec" id="eq-no">やめる</button></div>', b => { b.querySelector('#eq-no').onclick = unmodal; b.querySelector('#eq-yes').onclick = () => { unmodal(); playMini('pachinko', { place:p.pachinko }); }; });
    // 用事のない施設は、双六モードと同じ施設の詳細（診療時間・写真・営業時間・レビュー など）をそのまま開きます
    INFO_P = null;
    facOpen(p).then(ok => { if(!ok) modal('<p>' + p.e + ' <b>' + esc(p.name) + '</b></p><p style="color:#475569;font-size:13px">（いまは特に用事はないようだ）</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal); });
  }
  // 用事の「届ける」：本人の近くに行くと渡せます
  function errandCheck(){
    const t = S.task;
    if(t && t.type === 'errand' && t.step === 'bring' && atPlace(t.home, 40)){
      SCENE = { img:t.scene || sceneImg('pergola'), face:t.who, x:30 + Math.round(Math.random() * 40), name:'' };   // たのまれた場所の絵で
      S.task = null; S.helped++; const gv = addRecog(t.area, 4); earn(t.price + 200); const rw = reward(S.pos); const sl = statLine([stat('luck', 2), stat('wealth', 1)]); save(); hud(); nav(); rebuild(true);
      modal('<div class="say"><i>' + t.who + '</i><p>「まあ、本当に買ってきてくれたの！ ありがとう。これ、お代とほんの気持ち。」</p></div>' + rw + '<p>🤝 人助け！ 認知度 ' + rtxt(gv) + '・' + (t.price + 200) + '円</p>' + sl + '<div class="eq-row2"><button type="button" class="btn" id="eq-ok">どういたしまして</button><button type="button" class="btn sec" id="eq-mg">🛒 ミニゲームをする</button></div>', b => { b.querySelector('#eq-ok').onclick = unmodal; b.querySelector('#eq-mg').onclick = () => { unmodal(); playMini('mart'); }; });
      badgeHelp();
    }
  }

  // ---------- バス・電車・船（乗りもの） ----------
  // 乗りもの：道（バス）・線路（電車）・川（船）に沿って進みます
  async function ride(path, icon, label, zoom){
    RIDING = true; holdStop(); goRide(icon);
    path = (path || []).filter(q => q && isFinite(q.lat) && isFinite(q.lng));
    if(path.length < 2){ RIDING = false; goRide(null); return; }
    const cum = [0]; for(let i = 1; i < path.length; i++) cum.push(cum[i - 1] + dist(path[i - 1], path[i]));
    const L = cum[cum.length - 1], n = Math.max(20, Math.min(110, Math.round(L / 35)));
    $('eq-drone').innerHTML = '<span>' + icon + ' ' + esc(label) + '</span>'; $('eq-drone').classList.add('show');
    if(ME){ meSet(icon); ME.__h = icon; }
    S.head = bearing(path[0], path[1]);
    let si = 0;
    for(let f = 1; f <= n; f++){
      const d = L * f / n; while(si < path.length - 2 && cum[si + 1] < d) si++;
      const sl = cum[si + 1] - cum[si] || 1, q = lerp(path[si], path[si + 1], Math.max(0, Math.min(1, (d - cum[si]) / sl)));
      if(dist(path[si], path[si + 1]) > 3) turnToward(bearing(path[si], path[si + 1]), 30);
      S.pos = q;
      if(MAP && ME){ ME.setLngLat([q.lng, q.lat]); try{ MAP.easeTo({ center:[q.lng, q.lat], bearing:S.head, pitch:CAM.pitch, zoom:zoom || 17.4, duration:110, easing:t => t }); }catch(e){} }
      drawMini(); await new Promise(r => setTimeout(r, window.__EQ_FAST ? 1 : 110));
    }
    if(ME) ME.__h = null;
    $('eq-drone').classList.remove('show'); RIDING = false; goRide(null);
    needRoads(S.pos, 1); for(let i = 0; i < 30 && !snapRoad(); i++){ if(tilesReady(S.pos) === 'ng') break; await new Promise(r => setTimeout(r, window.__EQ_FAST ? 20 : 120)); }
    await ensureOnRoad(); alignHead();
    save(); paintMe(200); hud(); rebuild(true);
  }
  // ===================== 双六のミニゲームを、クエストから遊びます =====================
  //   本番のプレーヤー（me）で遊ぶので、所持金・バッジ・ランキングは双六と同じように増えます（双六の番は進めません）
  const MG = { quiz:['🧠', '江戸川クイズ'], shiritori:['🔤', 'しりとり'], fight:['🥊', '江戸川街道 闘魂ロード'], bus:['🚌', '江戸川GoGoバス乗車'], train:['🚃', '電車シミュレーター'],
    bicycle:['🚴', '爆走！親水緑道SeSeラギー'], clinic:['🏥', '江戸川診療所'], mart:['🛒', 'Edogawaマート'], delivery:['🛵', '出前バイク配達'], canoe:['🚣', '左近川カヌー'], lottery_shop:['🎫', '江戸川ジャンボ宝くじ 売り場'], lottery_draw:['🎊', '江戸川ジャンボ宝くじ 抽選会'], pachinko:['🎰', 'CR EDOGAWA フィーバー'], dogrun:['🐶', 'ドッグ・らんらんらん♫'], kanken:['✍️', '漢字書き取り'], wheel:['🎡', 'ダイヤと花の大観覧車'], bowling:['🎳', '江戸川ボーリング部'],
    boat:['🚤', '江戸川競艇'], tower:['🏗', '増築船堀タワー'], kingyo:['🐟', '江戸川金魚すくい'], fishing:['🎣', 'えどがわ釣りスポット'], toilet:['🚻', '公園トイレ脱出大作戦'], lunch:['🍱', 'えどがわ給食当番'] };
  const MG_PRIZE = 1000, MG_RECOG = 3;   // クエストからの参加賞（ゲームの賞金とは別に）
  let MG_ON = false;
  const qHide = on => { const q = $('edo-quest'); if(q) q.classList.toggle('eq-mgoff', !!on); };
  const cpuOpp = (name, face) => ({ id:90, name, avatar:face, isCpu:true, money:1e6, properties:[], goals:0, movedSquares:0, forcedMoveCount:0, boatRaceCount:0, stats:{ intelligence:100, wealth:100, stamina:100, luck:100 }, color:{ bg:'bg-slate-500', border:'border-slate-400', stroke:'#64748b' }, path:[], pathIndex:0, currentNodeIdx:0, vehicle:null, skipTurn:false, wheelchairTurns:0 });
  function runMini(k, o){
    o = o || {};
    return new Promise(resolve => {
      if(MG_ON) return resolve(null);
      const p = me();
      MG_ON = true; holdStop(); qHide(true);
      // ミニゲームの前後に出る双六の案内・結果のカード（#edo-mini-common）の後ろは、双六の画面ではなくクエストの地図に
      const cmIv = setInterval(() => { const c = document.getElementById('edo-mini-common'); qHide(!(c && c.classList.contains('show'))); }, 150);
      const fin = r => { clearInterval(cmIv); MG_ON = false; qHide(false); try{ syncHead(); }catch(e){} resolve(r); };
      if(!p){   // 双六の保存データがないときは、練習（所持金は動きません）
        if(!app.__edoRunMiniTest){ fin(null); return; }
        try{ app.__edoRunMiniTest(k, { practice:true, onEnd:() => fin({ practice:true, gain:0 }) }); }catch(e){ fin(null); }
        return;
      }
      const K = ['__edoMiniTesting', 'currentPlayerIdx', 'isMultiplayer', 'autoMode', 'finishTurn', 'finishTurnContinue', 'finishMiniGameTurn', 'startGoalAmida', 'continueAfterGoalAmida', 'panToCurrentPlayer', 'teleportPlayer', 'speechEnabled', 'isRolling', 'turnSettled'];
      const keep = {}; K.forEach(x => { keep[x] = app[x]; });
      const m0 = Number(p.money) || 0, veh = p.vehicle;
      let done = false, safe = 0;
      const end = extra => {
        if(done) return; done = true; clearTimeout(safe);
        setTimeout(() => {
          try{ const ov = document.getElementById('regional-mini-overlay'); if(ov) ov.classList.add('hidden'); const fr = document.getElementById('regional-mini-frame'); if(fr){ fr.removeAttribute('srcdoc'); fr.src = 'about:blank'; fr.style.display = 'none'; } const c = document.getElementById('edo-mini-common'); if(c){ c.classList.remove('show'); c.innerHTML = ''; } }catch(e){}
          K.forEach(x => { app[x] = keep[x]; });
          app.miniGameActive = false; app.regionalMiniGame = null; app.isRolling = false;
          if(k === 'bicycle') p.vehicle = veh;   // 双六の「自転車（2倍）」は付けません
          if(extra && extra.prize > 0) p.money = Math.round(Number(p.money) || 0) + extra.prize;
          if(k === 'train' && extra && !extra.skipped){ try{ window.__EDOGAWA_BADGES && window.__EDOGAWA_BADGES.bump(p, 'train', 1); }catch(e){} }
          try{ app.updateHUD && app.updateHUD(); app.saveGameState && app.saveGameState(); app.scheduleProfilePersist && app.scheduleProfilePersist(p); }catch(e){}
          fin({ gain:Math.round((Number(p.money) || 0) - m0), skipped:!!(extra && extra.skipped) });
        }, 250);
      };
      const idx = (app.players || []).indexOf(p);
      if(idx >= 0) app.currentPlayerIdx = idx;
      app.isMultiplayer = false; app.autoMode = false;
      app.finishTurn = app.finishTurnContinue = app.finishMiniGameTurn = app.continueAfterGoalAmida = () => end();
      app.startGoalAmida = () => end();
      app.panToCurrentPlayer = () => {}; app.teleportPlayer = () => Promise.resolve();
      if(/^(fight|shiritori|fishing|bicycle|pachinko)$/.test(k)) app.__edoMiniTesting = true;   // 双六の「解放前」の制限をこえて遊べるように（双六の番の外なので）
      safe = setTimeout(() => end(), 15 * 60 * 1000);
      try{
        let r;
        if(k === 'train') r = app.startTrainRide(p, o.line, o.from, o.to, (prize, d, info) => end({ prize:Math.max(0, Number(prize) || 0), skipped:!!(info && info.skipped) }), {});
        else if(k === 'fight') r = app.startFightGame(p, cpuOpp(o.oppName || 'KaKuゲート', o.oppFace || '🤖'), () => end(), 'same');
        else if(k === 'shiritori') r = app.startShiritoriGame(p, cpuOpp(o.oppName || '知っとり先生', o.oppFace || '🥸'), () => end(), 'same');
        else if(k === 'fishing') r = app.startFishingGame(p, o.spot || { name:'江戸川の釣りスポット', lat:S.pos.lat, lng:S.pos.lng });
        else if(k === 'lottery_shop' || k === 'lottery_draw'){   // クエストで買う・抽選する（双六と同じ宝くじの財布。売り場の上限は双六と別に2,000枚）
          app.__lotteryBuyMode = 'quest';
          r = app.startLotteryGame(p, k === 'lottery_draw' ? 'draw' : 'shop', res => { try{ if(res && app.applyLotteryResult) app.applyLotteryResult(p, res); }catch(e){} app.__lotteryBuyMode = null; end(); });
          if(r === false) app.__lotteryBuyMode = null;
        }
        else if(k === 'pachinko') r = app.startPachinkoGame(p, o.place || { name:'パチンコ店', lat:S.pos.lat, lng:S.pos.lng });
        else if(k === 'canoe'){
          r = app.openRegionalMiniGame('canoe', p);
          // いっしょに漕ぐのは、🤠力又一太郎と、ランダムの2人
          const NM = ['カッパ先輩', 'ボート部長', '川風さん', 'しぶき姉さん', '水面くん', 'オールさん', '土手の主', '江戸川っ子'], FC = ['🧑‍🦰', '👩‍🦱', '🧔', '👱‍♀️', '🧑‍🦳', '👨‍🦲', '🧕', '👲'];
          const pick = n => { const a = NM.slice().sort(() => Math.random() - .5), b = FC.slice().sort(() => Math.random() - .5); return Array.from({ length:n }, (_, i) => ({ name:a[i], avatar:b[i] })); };
          const rs = pick(2), ps = [{ id:p.id, name:p.name, avatar:(app.avatarPlain ? app.avatarPlain(p.avatar) : p.avatar) || '🚣‍♂️', isCpu:false, money:Number(p.money) || 0 }, { id:91, name:o.oppName || '力又一太郎', avatar:o.oppFace || '🤠', isCpu:true, money:1e6 }].concat(rs.map((x, i) => ({ id:92 + i, name:x.name, avatar:x.avatar, isCpu:true, money:1e6 })));
          const post = () => { try{ const fr = document.getElementById('regional-mini-frame'); fr && fr.contentWindow && fr.contentWindow.postMessage({ type:'EDOGAWA_SET_CANOE_PLAYERS', playerId:p.id, players:ps }, '*'); }catch(e){} };
          [500, 900, 1500, 2500, 4000].forEach(ms => setTimeout(() => { if(!done) post(); }, ms));
        }
        else if(k === 'boat'){ Promise.resolve(app.startBoatRaceEvent(p)).then(v => { if(v === false) end(); }).catch(() => end()); r = true; }
        else if(k === 'bicycle') r = window.__EDOGAWA_V170 && window.__EDOGAWA_V170.start(o.id);
        else { if(k === 'bowling') window.__EDOGAWA_BOWLING_VENUE = o.venue || 'gigo'; r = app.openRegionalMiniGame(k, p); }
        if(r === false) end();
      }catch(e){ console.warn('[quest mini]', k, e); end(); }
    });
  }
  // ミニゲームをして、クエストの参加賞（賞金・認知度）
  async function playMini(k, o){
    const r = await runMini(k, o);
    if(!r){ nearCheck(); return null; }
    const ar = areaOf(S.pos), mg = MG[k] || ['🎮', 'ミニゲーム'];
    let html = '<div class="sub">' + mg[0] + ' ' + esc(mg[1]) + '</div>';
    if(r.practice) html += '<p>（双六の保存データがないため、練習として遊びました）</p>';
    else {
      earn(MG_PRIZE); const gv = addRecog(ar, MG_RECOG); save(); hud();
      html += (r.gain ? '<p>💴 ' + (r.gain > 0 ? 'ゲームの賞金 ＋' : '所持金 －') + Math.abs(r.gain).toLocaleString() + '円</p>' : '') + '<p>🎮 参加賞 ＋' + MG_PRIZE.toLocaleString() + '円・認知度（' + esc(AREA_NAME[ar]) + '）' + rtxt(gv) + '</p>';
    }
    SCENE = null; $('eq-bx').classList.remove('scene');   // 結果のカードに、前の場面の絵や住民を残しません
    await new Promise(res => modal(html + '<button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = () => { unmodal(); res(); }));
    nearCheck();
    return r;
  }
  // 宝くじ：売り場で買う → 住民に20人会うと抽選会 → 抽選会のあと、住民に20人会うまでは次を買えません
  const LOT_N = 20, LOT_MAX = 1000;   // 売り場で買えるのは、連番・バラそれぞれ1,000枚（合わせて2,000枚・60万円）まで。もらった分は数えません
  const lotStore = () => { try{ const p = me(); return p && app.lotteryStore ? app.lotteryStore(p) : null; }catch(e){ return null; } };
  const lotBought = () => { const st = lotStore(), q = (st && st.buyQ) || {}; return { r:q.r || 0, b:q.b || 0 }; };
  const lotFull = () => { const q = lotBought(); return q.r >= LOT_MAX && q.b >= LOT_MAX; };
  // 売り場を出さないとき：上限まで買った・抽選会の開催中・抽選会のあと（住民20人まで）
  const lottoHidden = () => { lotSync(); return lotFull() || !!(S.lot && (S.lot.ph === 'draw' || S.lot.ph === 'cool')); };
  // 双六モードで抽選があったら、クエストは「住民20人のあとで購入可」に
  function lotSync(){
    const st = lotStore(); if(!st) return;
    const seq = Number(st.drawSeq) || 0;
    if(S.lotSeq == null){ S.lotSeq = seq; return; }
    if(seq > S.lotSeq){ S.lotSeq = seq; if(st.drawBy !== 'quest') S.lot = { ph:'cool', n:0 }; save(); }
  }
  async function lottoShop(p){
    lotSync();
    const L = S.lot;
    if(L && L.ph === 'draw') return modal('<p>🎫 <b>' + esc(p.name) + '</b></p><p>いま「宝くじ抽選会」が開催中！ 先に抽選会へ行こう。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    if(L && L.ph === 'cool') return modal('<p>🎫 <b>' + esc(p.name) + '</b></p><p>次の宝くじは、町の人にあと <b>' + Math.max(0, LOT_N - (L.n || 0)) + '人</b> 会うと買えます。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    if(lotFull()) return modal('<p>🎫 <b>' + esc(p.name) + '</b></p><p>今回の宝くじは、もう上限（2,000枚）まで買いました。抽選会を待とう。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    const q0 = lotBought();
    const r = await playMini('lottery_shop');
    const q1 = lotBought();
    if(r && !r.practice && (q1.r + q1.b) > (q0.r + q0.b)){
      if(!S.lot) S.lot = { ph:'wait', n:0 };
      save(); rebuild(true);
      toast(lotFull() ? '🎫 上限の2,000枚まで買いました。町の人に' + Math.max(0, LOT_N - (S.lot.n || 0)) + '人会うと抽選会' : '🎫 町の人に' + Math.max(0, LOT_N - (S.lot.n || 0)) + '人会うと、抽選会が開かれます');
    }
  }
  async function lottoDraw(){
    const st0 = lotStore(), seq0 = st0 ? Number(st0.drawSeq) || 0 : 0;
    const r = await playMini('lottery_draw');
    const st = lotStore();
    if(r && st && (Number(st.drawSeq) || 0) > seq0){
      S.lotSeq = Number(st.drawSeq) || 0; S.lot = { ph:'cool', n:0 };
      // 双六モードは、数ターン後に売り場が開きます
      try{ const t = Math.max(0, Number(app.turnCount) || 0) + 3; st.extraShopTurn = app.lotteryPhaseFor && app.lotteryPhaseFor(t) ? t + 1 : t; app.saveGameState && app.saveGameState(); }catch(e){}
      save(); rebuild(true); nearCheck();
    }
  }
  function lotCount(){
    lotSync();
    const L = S.lot; if(!L) return;
    L.n = (L.n || 0) + 1;
    if(L.n >= LOT_N){
      if(L.ph === 'wait'){ const st = lotStore(); if(st && Array.isArray(st.tickets) && st.tickets.length){ S.lot = { ph:'draw', n:0 }; setTimeout(() => toast('🎊 宝くじ抽選会が開催中！'), 1500); } else S.lot = null; }
      else if(L.ph === 'cool'){ S.lot = null; POI_ALL && rebuild(true); }
    }
    save();
  }
  // 双六モード：クエストで抽選したあとは、数ターン後に売り場（ふだんは30ターンごと）
  try{
    const LPF = app.lotteryPhaseFor;
    if(typeof LPF === 'function' && !LPF.__eq) { app.lotteryPhaseFor = function(n){ const r = LPF.apply(this, arguments); if(r) return r; try{ const st = lotStore(); if(st && st.extraShopTurn && Number(n) === Number(st.extraShopTurn)) return 'shop'; }catch(e){} return null; }; app.lotteryPhaseFor.__eq = 1; }
  }catch(e){}
  // 乗りもので「ミニゲームで移動しますか？」
  function askRideMini(txt, yes, no){
    modal('<p>' + txt + '</p><button type="button" class="btn" id="eq-yes">はい</button><button type="button" class="btn sec" id="eq-no">いいえ</button>', b => {
      b.querySelector('#eq-yes').onclick = () => { unmodal(); yes(); };
      b.querySelector('#eq-no').onclick = () => { unmodal(); no(); };
    });
  }
  // ミニゲームのあと：降りる所の手前から、ゆっくり着きます（船と同じ演出）
  async function jumpArrive(from, to, icon, label){
    RIDING = true; holdStop(); goRide(icon);
    const wait = ms => new Promise(r => setTimeout(r, window.__EQ_FAST ? 1 : ms));
    const drone = $('eq-drone'); drone.innerHTML = '<span>' + icon + ' ' + esc(label) + '</span>'; drone.classList.add('show');
    if(ME){ meSet(icon); ME.__h = icon; }
    const p2 = offsetP(to, bearing(to, from), Math.min(140, Math.max(40, dist(from, to) / 3)));
    S.pos = p2; S.head = bearing(p2, to);
    if(MAP && ME){ ME.setLngLat([p2.lng, p2.lat]); try{ MAP.jumpTo({ center:[p2.lng, p2.lat], bearing:S.head, pitch:CAM.pitch, zoom:17.2 }); }catch(e){} }
    drawMini(); await wait(300);
    for(let f = 1; f <= 30; f++){
      const t = f / 30, e = t * t * (3 - 2 * t), q = lerp(p2, to, e); S.pos = q;
      if(MAP && ME){ ME.setLngLat([q.lng, q.lat]); try{ MAP.easeTo({ center:[q.lng, q.lat], bearing:S.head, pitch:CAM.pitch, zoom:17.4, duration:130, easing:x => x }); }catch(e2){} }
      drawMini(); await wait(130);
    }
    if(ME) ME.__h = null;
    drone.classList.remove('show'); RIDING = false; goRide(null);
    ON = null; needRoads(S.pos, 1); for(let i = 0; i < 30 && !snapRoad(); i++){ if(tilesReady(S.pos) === 'ng') break; await wait(120); }
    await ensureOnRoad(); alignHead();
    save(); paintMe(200); hud(); rebuild(true);
  }
  // 緑道：端から端まで、自転車ミニゲームで（✕でスキップしても、反対側の端へ移動します）
  function greenwayEnds(){
    try{
      const V = window.__EDOGAWA_V170; if(!V || !V.endsRaw) return [];
      const raw = V.endsRaw(), nms = V.ends();
      return raw.map((r, i) => ({ id:r.id, lat:+r.lat, lng:+r.lng, name:String(nms[i] || '緑道'), gw:String(nms[i] || '').replace(/（(起点|終点)）$/, '') }));
    }catch(e){ return []; }
  }
  async function greenwayRide(p){
    const L = greenwayEnds(), a = L.find(x => x.id === p.gwId), b = a && L.find(x => x !== a && x.gw === a.gw);
    if(!a || !b) return toast('🏞️ この緑道は、いまは走れません');
    await runMini('bicycle', { id:a.id });
    await jumpArrive(a, { lat:b.lat, lng:b.lng }, '🚲', a.gw + '　反対側の端へ');
    const gv = addRecog(areaOf(S.pos), MG_RECOG); earn(MG_PRIZE); save(); hud();
    modal('<div class="sub">🚴 ' + esc(a.gw) + '</div><p>緑道の端から端まで、走りぬけた！</p><p>🎮 参加賞 ＋' + MG_PRIZE.toLocaleString() + '円・認知度 ' + rtxt(gv) + '</p><button type="button" class="btn" id="eq-ok">OK</button>', bx => bx.querySelector('#eq-ok').onclick = () => { unmodal(); nearCheck(); });
  }
  // 寺社：双六と同じ「御朱印」をいただけます（双六と同じ御朱印帳に入ります）
  function gsStamped(name){ try{ const d = JSON.parse(localStorage.getItem('edogawa_goshuin_v1') || 'null'); return !!(d && Array.isArray(d.stamps) && d.stamps.some(x => x && x.name === name)); }catch(e){ return false; } }
  function gsTemple(p){
    try{
      const L = (app.getTemplesShrines && app.getTemplesShrines()) || [];
      return L.find(t => t && t.name === p.name) || L.filter(t => t && isFinite(+t.lat)).map(t => ({ t, d:dist(p, { lat:+t.lat, lng:+t.lng }) })).sort((x, y) => x.d - y.d).filter(x => x.d < 80).map(x => x.t)[0] || null;
    }catch(e){ return null; }
  }
  const isBoatRace = p => !!p && (p.e === '🚤' || /競艇場|ボートレース江戸川/.test(p.name || ''));
  const gsOk = p => p && p.e === '⛩️' && !!gsTemple(p) && !gsStamped(gsTemple(p).name);
  function goshuinAsk(p){
    const t = gsTemple(p);
    if(!t) return modal('<p>⛩️ <b>' + esc(p.name) + '</b></p><p style="color:#475569;font-size:13px">（ここでは御朱印はいただけないようだ）</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    if(gsStamped(t.name)) return modal('<p>⛩️ <b>' + esc(t.name) + '</b></p><p>この寺社の御朱印は、もういただいています。</p><button type="button" class="btn" id="eq-bk">📿 御朱印帳を見る</button><button type="button" class="btn sec" id="eq-ok">OK</button>', b => { b.querySelector('#eq-ok').onclick = unmodal; b.querySelector('#eq-bk').onclick = () => { unmodal(); extOpen(() => app.openGoshuinBook(), 'edo-goshuin'); }; });
    const pl = me();
    if(!pl) return modal('<p>⛩️ <b>' + esc(t.name) + '</b></p><p>御朱印は、双六のデータ（前回の続き）があるときにいただけます。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    modal('<p>⛩️ <b>' + esc(t.name) + '</b></p><p>御朱印をいただきますか？（志納金 1,000円・双六と同じ御朱印帳に入ります）</p><button type="button" class="btn" id="eq-yes">いただく</button><button type="button" class="btn sec" id="eq-no">やめる</button>', b => {
      b.querySelector('#eq-no').onclick = unmodal;
      b.querySelector('#eq-yes').onclick = () => {
        unmodal();
        const keep = { finishTurn:app.finishTurn, turnSettled:app.turnSettled };
        let back = false;
        const done = () => { if(back) return; back = true; app.finishTurn = keep.finishTurn; app.turnSettled = keep.turnSettled; app.isRolling = false; app.miniGameActive = false; qHide(false);
          const gv = addRecog(areaOf(S.pos), 2); save(); hud(); rebuild(true); toast('📿 ' + t.name + 'の御朱印をいただいた！ 認知度 +' + gv); };
        app.finishTurn = done;   // 御朱印帳はクエストより上に出るので、クエストは隠しません（後ろが双六の画面にならないように）
        try{ app.__goshuin.receive(pl, t); }catch(e){ console.warn('[quest goshuin]', e); done(); }
        // 念のため：御朱印帳が閉じたらもどります
        const iv = setInterval(() => { const g = document.getElementById('edo-goshuin'); if(back || (g && !g.classList.contains('show'))){ clearInterval(iv); setTimeout(done, 200); } }, 500);
      };
    });
  }
  // マイページのボタンの数（双六のマイページと同じ）
  function gsCount(){ try{ if(app.goshuinCount) return app.goshuinCount(); const d = JSON.parse(localStorage.getItem('edogawa_goshuin_v1') || 'null'); return d && Array.isArray(d.stamps) ? d.stamps.length : 0; }catch(e){ return 0; } }
  function bdCount(){ try{ const B = window.__EDOGAWA_BADGES; if(!B) return ''; try{ B.check(); }catch(e){} const D = B.DEFS || []; return D.reduce((a, d) => a + (B.level(d.id) || 0), 0) + '/' + D.length * 4; }catch(e){ return ''; } }
  // 双六の画面（御朱印帳・バッジ）を、クエストの上に開きます（閉じたらクエストにもどります）
  function extOpen(fn, id){
    // 御朱印帳・バッジはクエストより上に出るので、クエストは隠しません（後ろが双六の画面にならないように）。上に出ない画面のときだけ隠します
    const under = () => { const g = document.getElementById(id); if(!g) return false; const z = parseInt(getComputedStyle(g).zIndex, 10); return !(z > 2147482000); };
    try{ fn(); }catch(e){ console.warn('[quest ext]', e); }
    if(under()) qHide(true);
    let n = 0;
    const iv = setInterval(() => { const g = document.getElementById(id); n++; if((n > 4 && (!g || !g.classList.contains('show'))) || n > 2400){ clearInterval(iv); qHide(false); } }, 250);
  }
  // バッジ「人助け」「認知」
  function badgeHelp(){ badgeCheck(); }   // 人助けの数（S.helped）でバッジを見直します
  let BD_T = 0;
  function badgeCheck(){ clearTimeout(BD_T); BD_T = setTimeout(() => { try{ window.__EDOGAWA_BADGES && window.__EDOGAWA_BADGES.check(); }catch(e){} }, 800); }
  // ミニゲームに誘う住民：🥳ジュゲーム（場所に合ったミニゲーム）
  const JUGE_AT = [
    { k:'wheel', n:'葛西臨海公園', p:{ lat:35.6406, lng:139.8616 }, r:900 },
    { k:'bowling', n:'アリオ葛西', p:{ lat:35.652251, lng:139.88096 }, r:450, venue:'gigo' },
    { k:'bowling', n:'区役所', p:{ lat:35.7066, lng:139.8683 }, r:500, venue:'young' },
    { k:'boat', n:'小松川', p:{ lat:35.6945, lng:139.8510 }, r:700 },
    { k:'tower', n:'船堀', p:{ lat:35.68383, lng:139.86400 }, r:600 },
    { k:'kingyo', n:'一之江', p:{ lat:35.6862, lng:139.8828 }, r:650 },
    { k:'kingyo', n:'春江町', p:{ lat:35.6815, lng:139.8840 }, r:600 }
  ];
  const nearRiver = x => BOAT_EDOGAWA.concat(FERRY_LINES.W.path.map(q => ({ lat:q[0], lng:q[1] }))).some(q => dist(x, q) < 350);
  function jugeGame(x){
    const a = JUGE_AT.find(o => dist(x, o.p) <= o.r); if(a) return a;
    if(nearRiver(x)) return { k:'fishing', n:'川沿い' };
    const P = POI_ALL || [];
    if(P.some(q => (q.e === '⛲️' || q.e === '🛝') && dist(q, x) < 120)) return { k:'toilet', n:'公園' };
    // 学校：保育園・幼稚園・小学校は給食、中学・高校・大学は漢字書き取り
    const sc = P.filter(q => dist(q, x) < 150 && (q.e === '🏫' || /保育|幼稚園|こども園|小学校|中学|高校|高等学校|大学|学園/.test(q.name))).sort((a, b) => dist(a, x) - dist(b, x))[0];
    if(sc){ if(/中学|高校|高等学校|大学|高専|中等教育/.test(sc.name)) return { k:'kanken', n:'学校' }; return { k:'lunch', n:/保育|幼稚園|こども園/.test(sc.name) ? '保育園・幼稚園' : '小学校' }; }
    return null;
  }
  const MG_PEOPLE = { quiz:{ face:'🤡', name:'Ｑィーズ', lead:'🤡 「Ｑィーズ」があらわれた！' }, shiri:{ face:'🥸', name:'知っとり先生', lead:'🥸 「知っとり先生」があらわれた！' }, fight:{ face:'🤖', name:'KaKuゲート', lead:'🤖 「KaKuゲート」があらわれた！' }, juge:{ face:'🥳', name:'ジュゲーム', lead:'🥳 「ジュゲーム」があらわれた！' }, canoe:{ face:'🤠', name:'力又一太郎', lead:'🤠 「力又一太郎」があらわれた！' } };
  function mgTalk(x){
    S.seen[x.id] = 1; save();
    const P = MG_PEOPLE[x.role], say = (line, yesTxt, k, o) => modal('<div class="say"><i>' + P.face + '</i><p><b>' + esc(P.name) + '</b><br>' + line + '</p></div><button type="button" class="btn" id="eq-yes">' + yesTxt + '</button><button type="button" class="btn sec" id="eq-no">キャンセル</button>', b => {
      b.querySelector('#eq-no').onclick = () => { unmodal(); nearCheck(); };
      b.querySelector('#eq-yes').onclick = () => { unmodal(); playMini(k, o); };
    });
    if(x.role === 'quiz') return say('「江戸川クイズの時間だよ～！ ぜんぶ分かるかな？」', '挑戦！', 'quiz');
    if(x.role === 'shiri') return say('「しりとりで勝負しましょう♫」', '勝負！', 'shiritori', { oppName:P.name, oppFace:P.face });
    if(x.role === 'fight') return say('「カクトウゲーム de タイセンセヨ！」', '対戦！', 'fight', { oppName:P.name, oppFace:P.face });
    if(x.role === 'canoe') return say('「おう、そこの！ 川に来たなら、カヌーで勝負といこうじゃねえか！」', '勝負！', 'canoe', { oppName:P.name, oppFace:P.face });
    const j = x.juge || jugeGame(x) || { k:'toilet', n:'公園' }, mg = MG[j.k];
    return say('「ジュゲーム ジュゲーム……' + esc(j.n) + 'に来たなら、' + mg[0] + esc(mg[1]) + 'で遊んでいかない？」', '遊ぶ！', j.k, { venue:j.venue });
  }
  function busMenu(p){
    const reach = k => (BUS_ALL || []).filter(q => q.name !== p.name && q.bus.kei.includes(k) && inArea(q));
    const keis = (p.bus.kei || []).filter(k => reach(k).length);
    if(!keis.length) return modal('<div class="sub">🚏 ' + esc(p.name) + '</div><p>ここから、いま行けるバス停はないみたい（章が進むと行けるようになります）。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    modal('<button type="button" class="eq-mx" id="eq-mx" aria-label="閉じる">✕</button><div class="sub">🚏 ' + esc(p.name) + '（都営バス）</div><p>どの系統に乗る？（運賃 ' + RIDE.bus + '円・ゲームの中の運賃）</p>' + keis.map((k, i) => '<button type="button" class="opt" data-i="' + i + '">🚌 ' + esc(k) + '</button>').join(''), b => {
      xClose(b);
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => {
        const k = keis[+o.dataset.i];
        modal('<div class="sub">🚌 ' + esc(k) + '</div><p>停留所の順番を調べています…</p>');
        busOrder(k, p).then(seq => {
        const cur = seq.findIndex(q => q.name === p.name);
        const stops = seq.filter(q => q.name !== p.name && inArea(q));
        if(!stops.length) return modal('<p>この系統で、いま行けるバス停はないみたい（章が進むと行けるようになります）。</p><button type="button" class="btn" id="eq-ok">OK</button>', bb => bb.querySelector('#eq-ok').onclick = unmodal);
        // 停留所の順番どおりに並べ、いまのバス停（乗る所）をその間に。章の範囲の外は、まだ選べません
        const row = (q, n) => {
          if(q.name === p.name) return '<div class="eq-bus-here">📍 ' + esc(q.name.replace(/ バス停$/, '')) + '<small>いまここ（ここから乗ります）</small></div>';
          const d = Math.abs(n - cur), ok = inArea(q);
          return '<button type="button" class="opt' + (ok ? '' : ' off') + '"' + (ok ? ' data-n="' + stops.indexOf(q) + '"' : ' disabled') + '><span class="eq-bus-no">' + (n < cur ? '▲' : '▼') + d + '</span>' + esc(q.name.replace(/ バス停$/, '')) + '<small>' + (ok ? (dist(p, q) / 1000).toFixed(1) + 'km' : '章が進むと行けます') + '</small></button>';
        };
        modal('<button type="button" class="eq-mx" id="eq-mx" aria-label="閉じる">✕</button><div class="sub">🚌 ' + esc(k) + '</div><p>どこで降りる？<br><small style="color:#64748b">停留所の順（' + seq.length + 'か所' + (seq.src === 'odpt' ? '' : '・地図の並びからの推定') + '）。▲▼の数字は、いまのバス停からいくつ目か</small></p><div class="eq-bus-seq">' + seq.map(row).join('') + '</div>', bb => {
          xClose(bb);
          try{ const h = bb.querySelector('.eq-bus-here'); if(h) h.scrollIntoView({ block:'center' }); }catch(e){}
          bb.querySelectorAll('.opt[data-n]').forEach(oo => oo.onclick = () => {
            if(!pay(RIDE.bus)){ return toast('お金が足りない……'); }
            unmodal(); const q = stops[+oo.dataset.n], from = { lat:S.pos.lat, lng:S.pos.lng };
            askRideMini('🚌 バス移動中にミニゲームはいかがでしょうか？<br><small>（江戸川GoGoバス乗車・賞金と認知度がもらえます）</small>', async () => {
              await playMini('bus');
              await jumpArrive(from, { lat:q.lat, lng:q.lng }, '🚌', k + '　' + q.name + 'ゆき');
            }, () => {
              RIDING = true; holdStop(); goRide('🚌'); $('eq-drone').innerHTML = '<span>🚌 発車を待っています…</span>'; $('eq-drone').classList.add('show');
              roadPath(from, { lat:q.lat, lng:q.lng }).then(path => ride(path, '🚌', k + '　' + q.name + 'ゆき'));
            });
          });
        });
        });
      });
    });
  }
  // 系統の停留所の順番：中継（公共交通オープンデータ odpt:BusroutePattern）→ なければ地図上の並びから推定
  const BUS_SEQ = {};
  function busProxy(){ try{ return window.__EDO_BUS_PROXY_URL || (typeof HOTPEPPER_PROXY_URL !== 'undefined' ? HOTPEPPER_PROXY_URL : ''); }catch(e){ return window.__EDO_BUS_PROXY_URL || ''; } }
  async function busOrder(k, p){
    const all = (BUS_ALL || []).filter(q => q.bus && (q.bus.kei || []).includes(k));
    if(!all.some(q => q.name === p.name)) all.push(p);
    const key = k + '@' + p.name;
    if(BUS_SEQ[key]) return BUS_SEQ[key];
    let seq = null;
    const u = busProxy();
    if(u){
      try{
        const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => { try{ ac && ac.abort(); }catch(e){} }, 8000);
        const j = await (await fetch(u + (u.includes('?') ? '&' : '?') + 'route=' + encodeURIComponent(k), ac ? { signal:ac.signal } : {})).json();
        clearTimeout(tm);
        const pole = {}; all.forEach(q => (q.bus.pid || []).forEach(id => { pole[id] = q; }));
        const mine = new Set(p.bus.pid || []);
        const pats = (j && j.patterns || []).filter(x => x.poles.some(id => mine.has(id))).sort((a, b) => b.poles.length - a.poles.length);
        if(pats.length){
          const out = []; pats[0].poles.forEach(id => { const q = pole[id]; if(q && out[out.length - 1] !== q && !out.includes(q)) out.push(q); });   // 区外の停留所（データにないもの）ははぶきます
          if(out.length > 1 && out.includes(p)){ seq = out; seq.src = 'odpt'; }
        }
      }catch(e){}
    }
    if(!seq){   // 推定：いちばん離れた2つの停留所の片方から、近い順にたどります
      let a = all[0], far = -1;
      all.forEach(x => all.forEach(y => { const d = dist(x, y); if(d > far){ far = d; a = x; } }));
      const left = all.slice(), out = [];
      let c = a; left.splice(left.indexOf(c), 1); out.push(c);
      while(left.length){ left.sort((x, y) => dist(c, x) - dist(c, y)); c = left.shift(); out.push(c); }
      seq = out; seq.src = 'guess';
    }
    BUS_SEQ[key] = seq;
    return seq;
  }
  function trainMenu(p){
    const line = LINES.find(l => l.st.includes(p.name));
    const sts = line ? line.st.filter(n => n !== p.name).map(n => (POI_ALL || []).find(q => q.e === '🚉' && q.name === n)).filter(q => q && inArea(q)) : [];
    if(!sts.length) return modal('<p>🚉 ' + esc(p.name) + '</p><p>この駅から、いま行ける駅はないみたい（章が進むと行けるようになります）。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
    modal('<button type="button" class="eq-mx" id="eq-mx" aria-label="閉じる">✕</button><div class="sub">🚉 ' + esc(p.name) + '（' + esc(line.name) + '）</div><p>どの駅まで乗る？（運賃 ' + RIDE.train + '円・ゲームの中の運賃）</p>' + sts.map((q, i) => '<button type="button" class="opt" data-i="' + i + '">🚃 ' + esc(q.name) + '</button>').join(''), b => {
      xClose(b);
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => {
        if(!pay(RIDE.train)) return toast('お金が足りない……');
        unmodal(); const q = sts[+o.dataset.i], from = { lat:S.pos.lat, lng:S.pos.lng };
        const lk = /東西/.test(line.name) ? 'tozai' : /新宿/.test(line.name) ? 'shinjuku' : /総武/.test(line.name) ? 'sobu' : null;
        const go = () => ride([from, { lat:p.lat, lng:p.lng }, { lat:q.lat, lng:q.lng }], '🚃', line.name + '　' + q.name + 'まで', 16.6);
        if(!lk) return go();
        askRideMini('🚃 電車移動中にミニゲームはいかがでしょうか？<br><small>（電車シミュレーターで自分で運転・賞金と認知度がもらえます）</small>', async () => {
          await playMini('train', { line:lk, from:p.name.replace(/駅$/, ''), to:q.name.replace(/駅$/, '') });
          await jumpArrive(from, { lat:q.lat, lng:q.lng }, '🚃', line.name + '　' + q.name + 'まで');
        }, go);
      });
    });
  }
  function boatMenu(){
    const c = CH[S.ch];
    if(!S.unlocked.boat || !c.boatRoute || blocked()) return;
    const bw = c.boatRoute, near = bw.map((q, i) => ({ q, i, d:dist(q, S.pos) })).sort((a, b) => a.d - b.d)[0];
    if(near.d > 250) return toast('🛥️ 親方の船は、川（江戸川）の近くで呼べます');
    const end = near.i < bw.length / 2 ? bw[bw.length - 1] : bw[0];
    modal('<div class="sub">🛥️ 親方の船（特別）</div><p>親方「おう、乗ってけ！ 川を下れば、あっという間だ！」</p><button type="button" class="btn" id="eq-yes">' + (end === bw[bw.length - 1] ? 'なぎさまで<br>川を下る' : '小岩まで<br>川を上る') + '</button><button type="button" class="btn sec" id="eq-no">やめる</button>', b => {
      b.querySelector('#eq-no').onclick = unmodal;
      b.querySelector('#eq-yes').onclick = async () => {
        unmodal(); S.pos = { lat:near.q.lat, lng:near.q.lng }; ON = null;
        const seq = end === bw[bw.length - 1] ? bw.slice(near.i) : bw.slice(0, near.i + 1).reverse();
        await ride(seq.map(q => ({ lat:q.lat, lng:q.lng })), '🛥️', '親方の船で川を進む', 16.8);
      };
    });
  }
  // アイテム（双六のアイテムと同じアコーディオン。所持金は入れません）
  function bagItems(){
    const G = [];
    const add = (h, rows) => { rows = rows.filter(Boolean); if(rows.length) G.push({ h, rows }); };
    add('のりもの', [
      truckDay() ? { e:'🚚', n:'ヒロシの軽トラ', v:'ガソリン ' + Math.round(S.fuel) + '%', d:'占いのラッキーアイテムが🚗の日は、自動で軽トラに乗ります。いちばん速い（ガソリンは章ごとに満タン）。' } : null,
      bikeDay() ? { e:'🚲', n:'レンタサイクル', v:'今日', d:'占いのラッキーアイテムが🚲の日は、自動で自転車に乗ります。歩くより速い。' } : null
    ]);
    const tk = S.task;
    add('困っている人に渡す品', [
      waraOn() ? { e:waraCur()[0], n:waraCur()[1], c:1, d:(waraVisible().length ? WARA[S.wara.i][5] + 'がほしがっている（' + waraAr(S.wara.i).n + 'のあたり）。' : waraSkipped() ? waraHint().replace(/[「」]/g, '') + '。' : 'この品を求めている人が、どこかにいるはず。') + 'これまでに' + S.wara.i + '回、品を交換した。' } : { e:WARA_IT[WARA_IT.length - 1][0], n:WARA_IT[WARA_IT.length - 1][1], c:1, d:'1本の水から始まった50回の人助けを、すべてやりとげた！' },
      tk && tk.type === 'errand' && tk.step === 'bring' ? { e:'📦', n:tk.what, c:1, d:tk.who + 'に届けよう。' } : null
    ]);
    add('引換券', [ (S.coupons || []).length ? { e:'🍽', n:'タダ券', c:S.coupons.length, v:'', d:'', dh:'<div class="eq-chips">' + S.coupons.map(c => '<span>' + esc(c.name) + '</span>').join('') + '</div><div>このお店で、ただで食べられる（クエストのみ）。体力と運が上がる。</div>' } : null ].concat([ (S.items.autoTicket | 0) > 0 ? { e:'🎟️', n:'オートマチケット', c:S.items.autoTicket, d:'本編の目的地まで、自動運転で連れていってくれる（1回で1枚。本編のカードをタップして使います・クエストのみ）。' } : null ]));
    add('双六で使えるアイテム', [
      S.items.shinko ? { e:'🎫', n:'江戸川地域振興券', c:S.items.shinko, d:'クエストでもらった分。双六で1枚￥100,000として不動産の購入に使えます（双六のアイテムに入っています）。' } : null,
      S.items.lottery ? { e:'🎁', n:'江戸川ジャンボ宝くじ', c:S.items.lottery, d:'クエストでもらった分。双六の宝くじに入り、当たりは双六の抽選で決まります。' } : null
    ]);
    // 双六の本番プレーヤーが持っているアイテム（双六の🎒と同じもの）
    try{
      const pl = me(), IT = window.__EDOGAWA_ITEMS, defs = IT && IT.defs ? IT.defs() : [];
      if(pl && pl.items) add((pl.name || '') + 'の持ち物（双六）', Object.keys(pl.items).filter(k => pl.items[k] > 0).map(k => { const d = defs.find(x => x.id === k || x.key === k) || {}; return { e:d.ic || '🎒', n:d.n || k, c:pl.items[k], d:(d.d || '') + '（双六で使えます）' }; }));
    }catch(e){}
    add('物語', [
      S.allies.length ? { e:'🤝', n:'仲間', c:S.allies.length, d:S.allies.join('・') } : null,
      S.ev.length ? { e:'🧩', n:'手がかり', c:S.ev.length, d:S.ev.join('／') } : null
    ]);
    return G;
  }
  function bag(){
    if(blocked()) return;
    const G = bagItems();
    modal('<h3>🎒 アイテム</h3><div class="eq-acc">' + (G.length ? G.map(g => '<h4>' + esc(g.h) + '</h4>' + g.rows.map(r => '<div class="it"><button type="button"><span class="e">' + r.e + '</span><span class="n">' + esc(r.n) + (r.c ? '<b>×' + r.c + '</b>' : '') + '</span><span class="v">' + esc(r.v || '') + ' ▾</span></button><div class="d">' + (r.dh || esc(r.d || '')) + '</div></div>').join('')).join('') : '<p style="color:#cbd5e1">（まだ何もない）</p>') + '</div>' +
      '<button type="button" class="btn sec" id="eq-ft">🔯<br>今日の占い</button>' + (S.task ? '<button type="button" class="btn sec" id="eq-q">用事を<br>やめる</button>' : '') + '<button type="button" class="btn" id="eq-ok">閉じる</button>', b => {
      b.querySelectorAll('.eq-acc .it>button').forEach(x => x.onclick = () => x.parentNode.classList.toggle('op'));
      b.querySelector('#eq-ok').onclick = unmodal; b.querySelector('#eq-ft').onclick = () => showFortune();
      const q = b.querySelector('#eq-q'); if(q) q.onclick = () => { unmodal(); quitTask(); };
    });
  }
  // 小説：本編で進んだところまで読めます（いまの章は、目的地に着く前の書き出しまで）
  function chapterList(){
    const out = [], seen = new Set(), up = Math.max(S.ch, rmaxOf(PART));   // 「最初から遊ぶ」でやり直していても、前に進んだ章までは読めます
    for(let i = 0; i <= Math.min(up, CH.length - 1); i++){
      const c = CH[i], key = c.camp ? '最終章' : c.no; if(seen.has(key)) continue; seen.add(key);
      out.push({ i, key, title:c.camp ? '選挙戦' : c.title });
    }
    const top = CH[Math.min(up, CH.length - 1)] || {}, curKey = top.camp ? '最終章' : top.no;
    out.forEach(x => { x.now = x.key === curKey && !(S.done && up === S.ch); });
    return out;
  }
  // 選んだ章から、いまのところ（クリアした章）まで続けて読めます
  function chapterBlocks(x){
    const c = CH[x.i], parts = chapterParts(c), sec = NOVEL && NOVEL[x.key];
    const ia = PART === 2 ? null : INTRO_ART[x.key], art0 = ia || chArt(x.key);
    const A = parts.a.slice(); if(x.key === '第一章' && PART === 1) A.push(VEND_BLOCK);
    const B = parts.b.map((y, j) => j || !ia ? y : Object.assign({}, y, { art:chArt(x.key), brk:true }));
    let body = x.now ? A : A.concat(B);
    if(x.key === '最終章' && S.done && S.result && S.result.win){ body = (NOVEL['最終章'] || []).slice(1).concat((NOVEL['エピローグ'] || []).map((y, j) => j ? y : Object.assign({}, y, { art:chArt('エピローグ') }))); }
    const head = { tag:'h2', text:(sec && sec[0] && sec[0].text) || (x.key + '：' + x.title), art:art0 };
    const reg = parts.region ? [{ tag:'p', text:'【' + parts.region.name + '】' + parts.region.text, indent:false }] : [];
    return { parts, head, reg, body };
  }
  async function readChapter(x){
    await loadNovel();
    const L = chapterList(), k = L.findIndex(y => y.key === x.key);
    const first = chapterBlocks(x), sec = NOVEL && NOVEL[x.key];
    const t = sec && sec[0] ? /^(第[一二三四五六七八九十]+章|最終章)[：:]\s*(.+)$/.exec(sec[0].text) : null;
    let blocks = first.body.slice();
    L.slice(k + 1).forEach(y => { const o = chapterBlocks(y); blocks = blocks.concat([o.head], o.reg, o.body); });
    unmodal();
    openNovel({ art:(PART === 1 && INTRO_ART[x.key]) || chArt(x.key), closable:true, title:{ no:x.key, title:t ? t[2] : x.title }, region:first.parts.region, blocks, onEnd:() => { nearCheck(); } });
  }
  // ---------- 本：第一部（表紙・目次・本文）→ 第二部（表紙・目次・本文）。進んだ章まで ----------
  //   いちばん進んだ章（rmax）は「最初から遊ぶ」でやり直しても残ります。第一部をクリアしたら、第一部は全部（エピローグまで）
  function rmaxOf(p){ const r = S.rmax || {}; return Math.max(0, +r['p' + p] || 0); }
  function p1Clear(){ return !!(S.p1 || (S.part || 1) > 1 || (S.rmax && S.rmax.p1done) || ((S.part || 1) === 1 && S.done && S.result && S.result.win)); }
  function rmaxUp(){
    if(!S.rmax) S.rmax = {};
    const k = 'p' + PART; S.rmax[k] = Math.max(+S.rmax[k] || 0, S.ch || 0);
    if(p1Clear()) S.rmax.p1done = true;
    if(PART === 2 && S.done && S.result && S.result.win) S.rmax.p2done = true;
  }
  const BOOK = {}; let BOOKC = null;
  function loadBook(p){
    if(BOOK[p]) return BOOK[p];
    const f = p === 2 ? 'edogawa2.md' : 'edogawa.md', urls = ['../data/' + f, 'https://shulavan.github.io/data/' + f];
    BOOK[p] = (async () => {
      if(PART === p && NOVEL && Object.keys(NOVEL).length >= 5) return { secs:NOVEL, title:null };
      for(const u of urls){
        try{
          const r = await Promise.race([ fetch(u, { cache:'no-cache' }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 8000)) ]);
          if(r && r.ok){ const t = await r.text(); const sc = parseNovel(t); if(Object.keys(sc).length >= 5){ const m = /^#\s+(.+)$/m.exec(t); return { secs:sc, title:m ? m[1].trim() : null }; } }
        }catch(e){}
      }
      BOOK[p] = null; return { secs:{}, title:null };
    })();
    return BOOK[p];
  }
  // 部 p の、読める章（ブロック）を作ります。chapterBlocks などは「いまの部」の変数を使うので、一時的に切りかえます
  function bookPart(p, secs, upTo, full){
    const keep = { PART, CH, CUT, NOVEL };
    PART = p; CH = p === 2 ? CH2 : CH1; CUT = p === 2 ? CUT2 : CUT1; NOVEL = secs;
    try{
      const list = [], seen = new Set(), up = full ? CH.length - 1 : Math.min(upTo, CH.length - 1);
      for(let i = 0; i <= up; i++){ const c = CH[i], key = c.camp ? '最終章' : c.no; if(seen.has(key)) continue; seen.add(key); list.push({ i, key, title:c.camp ? '選挙戦' : c.title }); }
      const lastKey = list.length ? list[list.length - 1].key : null;
      const out = list.map(x => {
        x.now = !full && x.key === lastKey;
        let blocks;
        if(full && x.key === '最終章' && secs['最終章']){
          const sec = secs['最終章'];
          blocks = [{ tag:'h2', text:sec[0].text, art:chArt('最終章') }].concat(sec.slice(1), (secs['エピローグ'] || []).map((y, j) => j ? y : Object.assign({}, y, { art:chArt('エピローグ'), brk:true })));
        } else {
          const o = chapterBlocks(x);
          blocks = [o.head].concat(o.reg, o.body);
        }
        const sec = secs[x.key], t = sec && sec[0] ? /^(第[一二三四五六七八九十]+章|最終章)[：:]\s*(.+)$/.exec(sec[0].text) : null;
        return { key:x.key, title:t ? t[2] : x.title, now:x.now, blocks };
      });
      if(full && secs['エピローグ'] && !out.some(x => x.key === '最終章')) out.push({ key:'エピローグ', title:'', blocks:secs['エピローグ'].map((y, j) => j ? y : Object.assign({}, y, { art:chArt('エピローグ') })) });
      return out;
    } finally { PART = keep.PART; CH = keep.CH; CUT = keep.CUT; NOVEL = keep.NOVEL; }
  }
  function tocRender(hb, sg){
    hb.innerHTML = '<div class="eq-toc"><div class="eq-toc-h">' + esc(sg.label) + '</div><div class="eq-toc-t">目次</div>' +
      sg.items.map((x, j) => '<button type="button" data-j="' + j + '">' + esc(x.key) + (x.title ? '<small>' + esc(nm(x.title)) + (x.now ? '（目的地に着くまで）' : '') + '</small>' : '') + '</button>').join('') +
      (sg.more ? '<p class="eq-toc-m">この先は、クエストを進めると読めます。</p>' : '') + '</div>';
    hb.querySelectorAll('.eq-toc button').forEach(b => b.onclick = ev => { ev.stopPropagation(); const it = sg.items[+b.dataset.j]; if(!it || !it.seg) return; if(it.seg.at != null) showPage(it.seg.at); else if(NV){ NV.wantSeg = it.seg; $('eq-nv-pg').textContent = '読みこみ中…'; } });
  }
  async function readBook(){
    if(!RO && blocked()) return;
    rmaxUp();
    // 表紙はすぐに（小説のデータを読みこむあいだも）
    const two0 = (S.part || 1) > 1;
    const cover0 = { k:'title', s:{ no:two0 ? '第一部' : '', title:'水脈（みお）の記憶 ― 川が繋ぐ、七十万人の明日 ―' } };
    unmodal();
    const art0 = INTRO_ART['第一章'] || CH_ART['第一章'] || ['ch-yuin', '50% 35%'];   // 最初のページ（第一章の書き出し：西葛西駅）の絵を、表紙のあいだに読みこんでおきます
    openNovel({ art:art0, closable:true, seq:[cover0], onEnd:() => { if(OPEN) nearCheck(); } });
    const ref = NV;
    const two = (S.part || 1) > 1, c1 = p1Clear();
    const up1 = two ? 0 : Math.max(S.ch, rmaxOf(1)), up2 = Math.max(two ? S.ch : 0, rmaxOf(2));
    const [b1, b2] = await Promise.all([loadBook(1), two ? loadBook(2) : Promise.resolve(null)]);
    const seq = [];
    const addPart = (p, bk, upTo, full, label) => {
      const chs = bookPart(p, (bk && bk.secs) || {}, upTo, full);
      const tl = String((bk && bk.title) || (p === 2 ? '『水脈（みお）の記憶 第二部 ― 七十万人の四年、そして次の川へ ―』' : '『水脈（みお）の記憶 ― 川が繋ぐ、七十万人の明日 ―』')).replace(/^『|』$/g, '').replace(/\s*第二部\s*/, ' ');
      seq.push({ k:'title', s:{ no:label || '', title:tl } });
      const toc = { k:'toc', label:(label ? label + '　' : '') + '『' + tl.replace(/\s*―.*$/, '') + '』', items:[], more:!full };
      seq.push(toc);
      chs.forEach(ch => { const seg = { k:'v', part:p, blocks:ch.blocks }; seq.push(seg); toc.items.push({ key:ch.key, title:ch.title, now:ch.now, seg }); });
    };
    addPart(1, b1, up1, c1 && (two || S.done || up1 >= CH1.length - 1 || (S.rmax && S.rmax.p1done)), two ? '第一部' : '');
    if(two) addPart(2, b2, up2, !!(S.rmax && S.rmax.p2done), '第二部');
    if(NV !== ref) return;   // 表紙のまま閉じた
    cover0.s = seq[0].s; seq[0] = cover0; NV.spec.seq = seq;
    NV.pages.forEach(p => { if(p.sg0 === cover0) p.s = cover0.s; });
    // 前に開いたときと同じ中身・同じ画面の大きさなら、分けたページをそのまま使います（ページ分けをやり直しません）
    const key = JSON.stringify([up1, up2, two, c1, S.rmax || null, innerWidth, innerHeight, fontOk()]);
    NV.spec.cacheKey = key;
    if(BOOKC && BOOKC.key === key){ NV.spec.seq = BOOKC.seq; NV.pages = BOOKC.pages; NV.building = false; return showPage(0); }
    seqBuild(true);
    loadFont().then(() => { if(NV === ref){ NV.spec.cacheKey = JSON.stringify([up1, up2, two, c1, S.rmax || null, innerWidth, innerHeight, fontOk()]); seqBuild(false); } });
  }
  // ---------- トップページの「小説を読む」：3Dの地図や双六は開かず、小説だけを出します ----------
  let RO = false;
  function openRead(){
    if(OPEN || RO) return;
    RO = true; load();
    const o = el(); o.classList.add('show', 'eq-ro'); o.style.display = '';
    readBook();
  }
  function roClose(){
    RO = false;
    const o = $('edo-quest'); if(o && !OPEN){ o.classList.remove('show', 'eq-ro'); o.style.display = 'none'; }
  }
  function chapterButtons(){
    const L = chapterList().reverse();
    return '<div class="eq-chs">' + L.map((x, k) => '<button type="button" class="' + (x.now ? 'now' : '') + '" data-k="' + k + '">' + (x.now ? '📖 いまの章：' : '📘 ') + esc(x.key) + '<small>' + esc(nm(x.title)) + (x.now ? '（目的地に着くまでの書き出し）' : '') + '</small></button>').join('') + '</div>';
  }
  function bindChapters(b){ const L = chapterList().reverse(); b.querySelectorAll('.eq-chs button').forEach(o => o.onclick = () => readChapter(L[+o.dataset.k])); }
  function readMenu(){
    if(blocked()) return;
    return readBook();
    modal('<h3>📖 小説を読む</h3><p style="font-size:12px;color:#64748b">' + (PART === 2 ? '『水脈の記憶 第二部』' : '『水脈の記憶』') + '本編で進んだところまで読めます。</p>' + chapterButtons() + '<button type="button" class="btn" id="eq-ok">閉じる</button>', b => { bindChapters(b); b.querySelector('#eq-ok').onclick = unmodal; });
  }
  // マイページ：江戸川区の7つの地区ごとの認知度・物々交換の品の歩み・章の履歴
  const AREA7 = { kn:['小岩北', 60, 10.5], ks:['小岩南', 69, 29], to:['東部', 76, 44], hi:['平井', 13.5, 55], ch:['中央', 45, 52], kk:['葛西北', 42, 73.5], kz:['葛西南', 42, 91] };
  function area7(p){
    if(!p) return 'kz';
    if(p.lng < 139.849 && p.lat > 35.683) return 'hi';
    if(p.lat >= 35.733 && p.lng >= 139.868) return 'kn';
    if(p.lat >= 35.722 && p.lng >= 139.872) return 'ks';
    if(p.lng >= 139.876 && p.lat >= 35.68) return 'to';
    if(p.lat >= 35.683) return 'ch';
    return p.lat >= 35.659 ? 'kk' : 'kz';
  }
  function myPage(){
    if(blocked()) return;
    const f = fortune(), r7 = S.recog7 || {};
    const hist = [], LP = waraLap();   // 新しい順に最大50件（2周目からは前の周の品が古い順に消えていきます）
    for(let lp = LP; lp >= 1 && hist.length < 50; lp--) for(let k = lp === LP ? (S.wara ? Math.min(S.wara.i, WARA_IT.length - 1) : 0) : WARA_IT.length - 1; k >= 0 && hist.length < 50; k--){ const it = WARA_IT[k]; hist.push('<p>' + it[0] + ' ' + esc(it[1]) + '<small>' + (LP > 1 ? lp + '周目・' : '') + (k === 0 ? 'はじめに持っていた品' : esc(WARA_AR[WARA[k - 1][0]].n) + ' ' + WARA[k - 1][5] + 'から') + '</small></p>'); }
    modal('<button type="button" class="eq-mx" id="eq-mx" aria-label="閉じる">✕</button><div class="sub">👤 マイページ' + (f && f.dir ? '<button type="button" class="eq-ftb" id="eq-ftb">🧭 ラッキー方角：' + esc(f.dir) + '</button>' : '') + '</div>' +
      (() => { const st = (me() || {}).stats || {}, v = k => Math.round(Number(st[k]) || 0), c = (k, lb) => '<span>' + lb + '：<b>' + v(k) + '</b></span>';
        return '<div class="eq-mps"><div class="m"><small>💴 所持金</small><b>￥' + Math.round(money()).toLocaleString() + '</b></div><div class="s">' + c('intelligence', '知力') + c('stamina', '体力') + c('wealth', '財力') + c('luck', '運\u3000') + '</div></div>'; })() + '<div class="eq-mp"><div class="wl" id="eq-mp-wl">' + hist.join('') + '</div><div><div class="st"><span>🧭' + S.hint + '/3</span><span>🤝' + S.helped + '</span></div><div class="ar7" id="eq-mp-ar"><img src="https://shulavan.github.io/img/area.png" alt="江戸川区の地区">' + Object.keys(AREA7).map(k => '<i style="left:' + AREA7[k][1] + '%;top:' + AREA7[k][2] + '%">' + (r7[k] || 0) + '</i>').join('') + '<div class="tot">認知<b>' + RECOG_ALL().toLocaleString() + '</b></div></div></div></div>' +
      '<h4 style="margin:10px 0 0;font-size:13px">📖 本編のあゆみ（タップで小説）</h4>' + chapterButtons() +
      '<div class="eq-mpf"><button type="button" id="eq-gsb">📿 御朱印' + gsCount() + '個</button><button type="button" id="eq-bdb">🏅 バッジ ' + bdCount() + '</button></div>', b => {
      bindChapters(b);
      b.querySelector('#eq-gsb').onclick = () => extOpen(() => app.openGoshuinBook(), 'edo-goshuin');
      b.querySelector('#eq-bdb').onclick = () => extOpen(() => window.__EDOGAWA_BADGES ? window.__EDOGAWA_BADGES.open() : app.openBadgeScreen(), 'edo-badge-screen'); b.querySelector('#eq-mx').onclick = unmodal; { const fb = b.querySelector('#eq-ftb'); if(fb) fb.onclick = () => showFortune(true); } $('eq-md').dataset.out = '1';   // 枠の外をタップしても閉じます
      const fit = () => { const a = b.querySelector('#eq-mp-ar'), w = b.querySelector('#eq-mp-wl'); if(a && w) w.style.maxHeight = Math.max(120, a.getBoundingClientRect().height + 30) + 'px'; };
      const im = b.querySelector('#eq-mp-ar img'); if(im){ im.onload = fit; } fit(); setTimeout(fit, 300);
    });
  }

  // ---------- 全体の縮小マップ（双六と同じ江戸川区の地図を、ズームせずに区全体で。歩ける範囲・目的地のあたり・いまの場所） ----------
  const MINI_IMG = 'https://shulavan.github.io/img/map.png';
  // 枠の大きさと位置は、双六の縮小マップと同じ（右上の道具ボタン3つ分の幅・そのすぐ下）
  function layoutMini(){
    const m = $('eq-minimap'); if(!m) return;
    let L = null;
    try{
      const F = document.getElementById('game-header-tools'), r = F && F.getBoundingClientRect();
      if(r && r.width > 20){
        let W = r.left;
        const vis = [...F.children].filter(i => { const z = i.getBoundingClientRect(); return z.width > 0 && z.height > 0 && getComputedStyle(i).display !== 'none'; });
        if(vis.length > 3) W = vis[vis.length - 3].getBoundingClientRect().left;
        if(r.right - W > 60) L = { left:Math.round(W), width:Math.round(r.right - W), top:Math.round(r.bottom + 6) };
      }
    }catch(e){}
    if(L){ m.style.left = L.left + 'px'; m.style.right = 'auto'; m.style.width = L.width + 'px'; m.style.top = L.top + 'px'; }
    const left = L ? L.left : m.getBoundingClientRect().left;
    if(left > 0){ $('eq-hud').style.right = Math.max(10, Math.round(innerWidth - left + 8)) + 'px'; $('eq-navt').style.maxWidth = Math.max(110, Math.round(left - 92)) + 'px'; }
  }
  const MB = { west:139.830741, east:139.925727, south:35.633603, north:35.749442 };   // 地図の画像の範囲（双六の縮小マップと同じ）
  // 小さいときは自分のまわりを拡大（双六の縮小マップと同じ）。タップで大きくすると区全体
  function drawMini(){
    const cv = $('eq-mc'), box = $('eq-minimap'), img = $('eq-mimg'); if(!cv || !box || !S.pos) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), BW = box.clientWidth, BH = box.clientHeight, W = Math.max(10, Math.round(BW * dpr)), H = Math.max(10, Math.round(BH * dpr));
    if(cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
    const big = box.classList.contains('big'), Z = big ? 1 : 4.5;
    const IW = BW * Z, IH = BH * Z;
    const nu = lng => (lng - MB.west) / (MB.east - MB.west), nv = lat => (MB.north - lat) / (MB.north - MB.south);
    const ox = Math.min(0, Math.max(BW - IW, BW / 2 - nu(S.pos.lng) * IW)), oy = Math.min(0, Math.max(BH - IH, BH / 2 - nv(S.pos.lat) * IH));
    if(img){ img.style.width = IW + 'px'; img.style.height = IH + 'px'; img.style.left = ox + 'px'; img.style.top = oy + 'px'; }
    $('eq-mzl').textContent = big ? '区全体' : '拡大';
    const X = lng => (ox + nu(lng) * IW) * dpr, Y = lat => (oy + nv(lat) * IH) * dpr;
    const g = cv.getContext('2d'), u = Math.min(W, 260 * dpr) / 92;
    g.clearRect(0, 0, W, H);
    if(box.classList.contains('noimg')){   // 画像が読めないときは区の形だけ
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, H);
      try{ (typeof EDOGAWA_WARD_POLYGONS !== 'undefined' ? EDOGAWA_WARD_POLYGONS : []).forEach(poly => { g.beginPath(); (poly || []).forEach((pt, i) => { i ? g.lineTo(X(pt[0]), Y(pt[1])) : g.moveTo(X(pt[0]), Y(pt[1])); }); g.closePath(); g.fillStyle = '#fef08a'; g.fill(); }); }catch(e){}
    }
    const mx = IW * dpr / ((MB.east - MB.west) * 111000 * Math.cos(rad(35.69))), my = IH * dpr / ((MB.north - MB.south) * 111000);
    const ell = (p, r) => { g.beginPath(); g.ellipse(X(p.lng), Y(p.lat), r * mx, r * my, 0, 0, Math.PI * 2); };
    const a = area();
    // 点線の丸は、この章で行ける範囲。物々交換の2周目からは範囲の制限がないので出しません
    if(!window.__EQ_NOAREA && waraLap() < 2){ ell(a.c, a.r); g.fillStyle = 'rgba(15,23,42,.08)'; g.fill(); g.strokeStyle = 'rgba(194,65,12,.9)'; g.setLineDash([4 * u, 3 * u]); g.lineWidth = 1.4 * u; g.stroke(); g.setLineDash([]); }
    // 印（白い丸に絵文字）
    const pin = (p, e, ring) => { const x = X(p.lng), y = Y(p.lat), r = 6.2 * u; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); g.lineWidth = 1.3 * u; g.strokeStyle = ring || '#334155'; g.stroke(); g.font = Math.round(8 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, x, y + .5 * u); };
    const c = CH[S.ch];
    if(S.found || S.hint >= 1) pin(c.to, '🏁', '#16a34a');
    else { ell(hintTarget(), Math.max(HINT_ERR[Math.min(3, S.hint)], 120)); g.fillStyle = 'rgba(22,163,74,.35)'; g.fill(); pin(hintTarget(), '❓', '#16a34a'); }
    (S.coupons || []).forEach(c => pin(c, '🍽', '#ea580c'));
    if(waraVisible().length) pin(waraPos(S.wara.i), WARA[S.wara.i][5], '#7c3aed');
    const t = S.task;
    if(t){ if(t.type === 'errand' && t.step === 'bring') pin(t.home, t.who, '#ea580c'); else pin(t.at, t.kind || '📍', '#ea580c'); if(t.type === 'errand' && t.step === 'buy' && t.home) pin(t.home, t.who, '#94a3b8'); }
    const px = X(S.pos.lng), py = Y(S.pos.lat);
    g.save(); g.translate(px, py); g.rotate(rad(S.head || 0)); g.beginPath(); g.moveTo(0, -7 * u); g.lineTo(4.8 * u, 4.8 * u); g.lineTo(-4.8 * u, 4.8 * u); g.closePath(); g.fillStyle = '#dc2626'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.3 * u; g.stroke(); g.restore();
  }

  // ---------- 目的地の建物を赤く（双六のドローン撮影と同じ。建物が見つからないときは赤い箱） ----------
  // 行き先の建物を赤く（本編の目的地・困りごとの病院やお店・タダ券のお店。双六のドローン撮影と同じ赤）
  //   建物が見つからないときは赤い箱。歩いているあいだも、ずっと赤いまま
  let DEST = null, RED_KEY = '', RED_BUSY = false;
  const RED_IDS = new Map();
  function redList(){
    const L = [], c = CH[S.ch], t = S.task;
    if(c) L.push(c.to);
    if(t && t.at && !(t.type === 'errand' && t.step === 'bring')) L.push(t.at);
    (S.coupons || []).forEach(c => L.push(c));
    return L.filter(p => p && isFinite(p.lat) && isFinite(p.lng));
  }
  function clearDest(){
    if(!MAP) return;
    ['eq-dest', 'eq-destc'].forEach(l => { try{ MAP.getLayer(l) && MAP.removeLayer(l); }catch(e){} });
    try{ MAP.getSource('eq-destcube') && MAP.removeSource('eq-destcube'); }catch(e){}
    try{ MAP.getLayer('b') && MAP.setFilter('b', null); }catch(e){}
    DEST = null; RED_KEY = '';
  }
  async function paintRed(){
    if(!MAP || RED_BUSY) return; RED_BUSY = true;
    try{
      const col = app.__edoDestColor ? app.__edoDestColor() : '#dc2626';
      let ready = false; try{ ready = !!(MAP.getSource('plateau') && app.__edoFindBuilding && MAP.isSourceLoaded('plateau')); }catch(e){}
      const ids = [], cubes = [];
      redList().forEach(p => {
        const k = p.lat.toFixed(6) + ',' + p.lng.toFixed(6);
        let id = RED_IDS.get(k);
        if(!id && ready){ try{ id = app.__edoFindBuilding(MAP, { lat:p.lat, lng:p.lng, c:col }) || null; }catch(e){ id = null; } if(id) RED_IDS.set(k, id); }
        if(id){ if(!ids.includes(id)) ids.push(id); } else if(app.__edoCube) cubes.push(app.__edoCube({ lat:p.lat, lng:p.lng, c:col }));
      });
      const key = ids.join('|') + '#' + JSON.stringify(cubes.map(f => f && f.geometry && f.geometry.coordinates && f.geometry.coordinates[0] && f.geometry.coordinates[0][0]));
      if(key === RED_KEY) return;
      clearDest(); RED_KEY = key;
      if(ids.length && MAP.getLayer('b')){
        MAP.setFilter('b', ['match', ['get', '建物ID'], ids, false, true]);
        MAP.addLayer({ id:'eq-dest', type:'fill-extrusion', source:'plateau', 'source-layer':'bldg', filter:['match', ['get', '建物ID'], ids, true, false], paint:{ 'fill-extrusion-color':col, 'fill-extrusion-opacity':1, 'fill-extrusion-height':['coalesce', ['get', 'measuredHeight'], 10] } });
      }
      if(cubes.length){
        MAP.addSource('eq-destcube', { type:'geojson', data:{ type:'FeatureCollection', features:cubes } });
        MAP.addLayer({ id:'eq-destc', type:'fill-extrusion', source:'eq-destcube', paint:{ 'fill-extrusion-color':['get', 'c'], 'fill-extrusion-opacity':1, 'fill-extrusion-height':['get', 'h'] } });
      }
      DEST = ids.length ? 'bldg' : cubes.length ? 'cube' : null;
    }catch(e){ console.warn('[quest] red', e); }
    finally{ RED_BUSY = false; }
  }
  async function showDest(to){
    if(!MAP) return;
    for(let i = 0; i < 20; i++){   // 建物のタイルが読みこまれるまで待ちます
      if(DRONE_SKIP) break;
      let ready = false; try{ ready = MAP.isSourceLoaded('plateau'); }catch(e){ ready = true; }
      if(ready) break;
      await new Promise(r => setTimeout(r, window.__EQ_FAST ? 10 : 150));
    }
    RED_KEY = ''; await paintRed();
  }
  setInterval(() => { if(OPEN && MAP && !NV) paintRed(); }, 2000);

  // ---------- ドローン撮影（目的地の赤い建物を中心に、空からぐるっと） ----------
  // ドローン撮影中は、赤い◯が「スキップ」になります
  let DRONING = false, DRONE_SKIP = false;
  async function drone(c){
    if(!MAP){ return; }
    $('edo-quest').classList.add('eq-droning');
    DRONING = true; DRONE_SKIP = false; $('eq-go').textContent = 'スキップ';
    const W = ms => new Promise(r => { if(window.__EQ_FAST) return setTimeout(r, 1); const t0 = Date.now(); const iv = setInterval(() => { if(DRONE_SKIP || Date.now() - t0 >= ms){ clearInterval(iv); r(); } }, 50); });
    try{
      MAP.jumpTo({ center:[c.to.lng, c.to.lat], zoom:17.4, pitch:62, bearing:0 });
      await showDest(c.to);
      for(let k = 1; k <= 4 && !DRONE_SKIP; k++){ MAP.easeTo({ center:[c.to.lng, c.to.lat], bearing:k * 90, duration:window.__EQ_FAST ? 0 : 1700, easing:t => t }); await W(1700); }
      if(DRONE_SKIP){ try{ MAP.stop(); }catch(e){} MAP.jumpTo({ center:[S.pos.lng, S.pos.lat], zoom:CAM.walk, pitch:CAM.pitch, bearing:S.head || 0 }); }
      else { MAP.flyTo({ center:[S.pos.lng, S.pos.lat], zoom:CAM.walk, pitch:CAM.pitch, bearing:S.head || 0, duration:window.__EQ_FAST ? 0 : 2200 }); await W(2300); if(DRONE_SKIP){ try{ MAP.stop(); }catch(e){} MAP.jumpTo({ center:[S.pos.lng, S.pos.lat], zoom:CAM.walk, pitch:CAM.pitch, bearing:S.head || 0 }); } }
    }catch(e){}
    DRONING = false; DRONE_SKIP = false; goLabel();
    $('edo-quest').classList.remove('eq-droning');
  }

  // ---------- 章の流れ ----------
  async function intro(){
    const c = CH[S.ch];
    if(!(S.fuel > 0)) S.fuel = 100;
    save(); hud();
    const first = c.camp && CH.findIndex(x => x.camp) === S.ch;
    if(c.camp && !first){ return startMap(c); }
    await loadNovel();
    const parts = chapterParts(c);
    const key = c.camp ? '最終章' : c.no, sec = NOVEL && NOVEL[key];
    const t = sec && sec[0] ? /^(第[一二三四五六七八九十]+章|最終章)[：:]\s*(.+)$/.exec(sec[0].text) : null;
    const blocks = parts.a.slice();
    if(key === '第一章' && PART === 1) blocks.push(VEND_BLOCK);   // 最初から持っている水（人助けの物々交換のはじまり）
    openNovel({ art:(PART === 1 && INTRO_ART[key]) || chArt(c.camp ? '最終章' : c.no), title:{ no:key, title:t ? t[2] : c.title }, region:parts.region, blocks, onEnd:async () => {
      await startMap(c);
    } });
  }
  async function startMap(c){
    routeAdd(S.pos, c.to, true); needRoads(S.pos, 2); needRoads(c.to, 1);
    ON = null; paintMe(0); await rebuild(true); hud();
    await drone(c);
    for(let i = 0; i < 40 && !snapRoad(); i++){ needRoads(S.pos, 1); if(tilesReady(S.pos) === 'ng') break; await new Promise(r => setTimeout(r, window.__EQ_FAST ? 20 : 150)); }
    await ensureOnRoad(); alignHead();
    // はじめの一歩：最初の困りごとの人（水を求めるおばあさん）は、西葛西駅の自分のすぐ目の前に（使い方を覚えるため）
    if(S.ch === 0 && S.wara && S.wara.i === 0 && !S.waraStart && S.pos){
      const q = offsetP(S.pos, S.head || 0, 14), sq = RN.nodes.length ? rnSnap(q, 25) : null;
      S.waraStart = sq && dist(sq, S.pos) > 6 ? { lat:sq.lat, lng:sq.lng } : q; save();
    }
    paintMe(0); BUILT_AT = null; await rebuild(true); nearCheck();
    smoke(c);
  }
  // スモーク：「◯◯へ向かおう！」
  function smoke(c){
    const s = $('eq-smoke');
    const name = c.to.name.replace(/『(.+?)』/g, '「$1」');
    const m = /^(.+?)[（(](.+)[）)]$/.exec(name), main = m ? m[1] : name, sub = m ? m[2] : '';
    const fs = Math.max(19, Math.min(26, Math.floor(Math.min(innerWidth * .86, 420) / Math.max(6, main.length + 1))));
    s.innerHTML = '<div class="w"><div class="a" style="font-size:' + fs + 'px">' + esc(main) + '</div>' + (sub ? '<div class="s">（' + esc(sub) + '）</div>' : '') + '<div class="b">へ向かおう！</div><div class="c">歩いていると出会う町の人から、場所のヒントを集めよう</div></div>';
    s.classList.add('show');
    clearTimeout(s._t);
    const off = () => { s.classList.remove('show'); s.onclick = null; nearCheck(); { const f = fortune(), td = new Date().toDateString(); if(f && S.fortuneDay !== td && !$('eq-md').classList.contains('show')){ S.fortuneDay = td; save(); showFortune(); } } const h = $('eq-swipe'); h.classList.remove('off'); clearTimeout(h._t); h._t = setTimeout(() => h.classList.add('off'), 7000); };
    s.onclick = off; s._t = setTimeout(off, window.__EQ_FAST ? 1 : 3200);
  }
  async function arrive(){
    const c = CH[S.ch], ar = areaOf(c.to);
    holdStop();
    if(c.final) return election();
    if(c.camp){
      const gv = addRecog(ar, 4); save(); hud();
      SCENE = { img:'https://shulavan.github.io/img/quest/ch-speech.svg', face:'', x:50 };   // 演説の絵（最終章と同じ）
      return modal('<div class="sub">' + esc(c.no) + '</div><h3>' + esc(c.title) + '</h3>' + c.story.map(t => '<p>' + esc(t) + '</p>').join('') + '<p>📣 演説で認知度（' + esc(AREA_NAME[ar]) + '）' + rtxt(gv) + '</p><button type="button" class="btn" id="eq-next">次へ</button>', b => b.querySelector('#eq-next').onclick = next);
    }
    await loadNovel();
    const q = c.quiz, parts = chapterParts(c);
    let tries = 0;
    // 続きを読んで、最後のページで次へ送ると、真ん中に謎解きのウィンドウ（横書き）
    openNovel({ art:chArt(c.no), blocks:parts.b, onLast:() => {
      win('<div class="ws">' + hText(c.no + '・謎解き') + '</div><h3>' + hText(q.q) + '</h3>', q.a.map((a, i) => ({ t:a, f:o => {
        if(i !== q.ok){ o.classList.add('ng'); tries++; return; }
        o.classList.add('ok');
        const gain = tries ? 3 : 6;
        const sl = statLine([stat('intelligence', tries ? 1 : 3)]);
        const gv = addRecog(ar, gain);
        if(!S.ev.includes(q.ev)) S.ev.push(q.ev);
        (c.allies || []).forEach(x => { if(!S.allies.includes(x)) S.allies.push(x); });
        if(c.unlockAfter === 'boat') S.unlocked.boat = true;
        let dogMsg = '';   // 第二部「篠崎公園ドッグラン」の章をクリア → 双六の★マスでも「ドッグ・らんらんらん♫」
        if(c.unlockDog){ try{ if(localStorage.getItem('edogawa_dogrun_unlock_v1') !== '1'){ localStorage.setItem('edogawa_dogrun_unlock_v1', '1'); dogMsg = '<p>🐶 ' + hText('双六モードの★マスでも「**ドッグ・らんらんらん♫**」が出るようになった。') + '</p>'; } }catch(e){} }
        save(); hud();
        const html = '<div class="ws">' + hText(c.no + '・謎解き成功！') + '</div><p>' + hText(q.exp) + '</p>' +
          '<p>🧩 ' + hText('手がかり「**' + q.ev + '**」を手に入れた。' + AREA_NAME[ar] + 'の認知度 ' + rtxt(gv)) + '</p>' + sl +
          ((c.allies || []).length ? '<p>🤝 ' + hText('仲間：**' + c.allies.join('・') + '**') + '</p>' : '') +
          (c.unlockAfter === 'boat' ? '<p>🛥️ ' + hText('親方の**船**を呼べるようになった（川のある章で、川の近くで）。') + '</p>' : '') + dogMsg;
        const btns = [];
        if(c.mini) btns.push({ t:c.mini.label + '\n（ミニゲーム）', cls:'mini', f:() => { unwin(); closeNovel(); mini(c.mini.k); } });
        btns.push({ t:'次の章へ', cls:'go', f:() => { unwin(); closeNovel(); next(); } });
        setTimeout(() => win(html, btns), 450);
      } })));
    } });
  }
  function mini(k){
    if(typeof app.__edoRunMiniTest !== 'function'){ alert('この版ではミニゲームを開けません'); return next(); }
    unmodal();
    const o = $('edo-quest'); o.style.display = 'none';
    try{
      app.__edoRunMiniTest(k, { practice:true, onEnd:() => { o.style.display = ''; const gv = addRecog(areaOf(CH[S.ch].to), 2); save(); hud(); modal('<p>🎮 ミニゲームおつかれさま！ 認知度 ' + rtxt(gv) + '</p><button type="button" class="btn" id="eq-next">次の章へ</button>', b => b.querySelector('#eq-next').onclick = next); } });
    }catch(e){ o.style.display = ''; alert('ミニゲームを開けませんでした'); next(); }
  }
  async function next(){
    unmodal(); unwin(); closeNovel();
    S.ch++; S.hint = 0; S.found = false; S.truckOn = false; S.bikeOn = false;   // 手持ちの困りごと（S.task）は、章が変わっても持ちこします
    S.fuel = 100;
    if(S.ch >= CH.length) return election();
    const st = startOf(S.ch); S.pos = { lat:st.lat, lng:st.lng }; S.head = bearing(st, CH[S.ch].to); ON = null;
    if(CH[S.ch].camp){ S.found = true; if(truckDay()) S.truckOn = true; }
    clearDest(); save(); paintGoal(); BUILT_AT = null;
    await intro();
  }

  // ---------- 区長選（開票） ----------
  function election(){
    const r = S.recog, A = S.allies.length, E = S.ev.length, Hp = S.helped;
    const per = { north:38000, center:42000, south:36000 };
    let ak = 0, mt = 0; const rows = [];
    // 票数は、エリアごとの有権者の多さ・投票率のゆらぎで端数まで出します（同じ保存データなら毎回同じ数字）
    const seed = (heroName() + '|' + PART + '|' + (S.ch || 0) + '|' + Math.round(RECOG_ALL())).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    let rs = seed || 1; const rnd = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
    const W = { north:.96, center:1.08, south:1.01 };
    Object.keys(per).forEach(k => {
      const sc = 1 - Math.exp(-r[k] / 45);
      const a = (23000 + 15000 * sc + A * 250 + E * 200 + Hp * 300) * W[k] * (.93 + rnd() * .14), m = (per[k] - 3000 * sc) * (.94 + rnd() * .12);
      ak += Math.round(a); mt += Math.round(m); rows.push([AREA_NAME[k], Math.round(a), Math.round(m)]);
    });
    const p = 1 / (1 + Math.exp(-(ak - mt) / 12000));
    // 当選は運ではなく、がんばりで決まります（見込み50%以上で当選）。足りないときは、応援演説をもう一周
    const win_ = p >= .5;
    S.done = true; S.result = { win:win_, ak, mt, p:Math.round(p * 100) }; save();
    const f = n => Math.round(n), me = heroName(), opp = PART === 2 ? 'ニーヅマ' : 'マツモト';
    SCENE = { img:'https://shulavan.github.io/img/quest/ch-altar.svg', face:'', x:50 };   // 選対本部（必勝の神棚）の絵
    modal('<div class="sub">' + (PART === 2 ? '二度目の選挙・' : '') + '投開票の夜</div><h3>江戸川区長選挙 開票結果</h3>' +
      '<p>当選の見込み（認知度・人助け・仲間・手がかりから）：<b>' + Math.round(p * 100) + '%</b></p><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div>' +
      '<table class="eq-vote"><tr><th></th><th>' + esc(me) + '</th><th>' + opp + '</th></tr>' + rows.map(x => '<tr><td>' + esc(x[0]) + '</td><td class="' + (x[1] >= x[2] ? 'w' : '') + '">' + f(x[1]).toLocaleString() + '票</td><td class="' + (x[2] > x[1] ? 'w' : '') + '">' + f(x[2]).toLocaleString() + '票</td></tr>').join('') + '</table>' +
      '<p style="font-size:18px"><b>' + (win_ ? '🎉 ' + esc(me) + '　' + f(ak).toLocaleString() + '票 ― 当選！' : '😢 あと一歩……' + opp + '　' + f(mt).toLocaleString() + '票') + '</b></p>' +
      (win_ ? '<button type="button" class="btn" id="eq-epi">📖 最終章とエピローグを読む</button>' + '<button type="button" class="btn" id="eq-rollbtn">🎬 エンドロール' + (PART === 1 ? '・第二部へ' : '') + '</button>'
        : '<p>街の声が、まだ届ききらなかった。もう一度、北・中央・南の陣をまわって応援演説を続けよう。町の人と話したり、困りごとを助けたりするほど、見込みが上がります（50%で当選）。</p><button type="button" class="btn" id="eq-retry">📣 応援演説を続ける（北の陣から）</button>') +
      '<button type="button" class="btn sec" id="eq-close">閉じる</button>', b => {
        const ep = b.querySelector('#eq-epi'); if(ep) ep.onclick = async () => {
          await loadNovel(); unmodal();
          const fin = NOVEL['最終章'] || [], k = fin.findIndex(x => x.tag === 'h3');
          const epi = (NOVEL['エピローグ'] || []).map((x, j) => j ? x : Object.assign({}, x, { art:chArt('エピローグ') }));   // エピローグの絵
          const blocks = (k > 0 ? fin.slice(k) : fin.slice(1)).concat(epi);
          const title = PART === 2 ? '『水脈（みお）の記憶 第二部 ― 七十万人の四年、そして次の川へ ―』' : '『水脈の記憶 ― 川が繋ぐ、七十万人の明日 ―』';
          openNovel({ art:chArt('最終章'), blocks:blocks.length ? blocks : [{ tag:'p', text:'乾杯――江戸川区の新しい朝と、二人の新しい一歩に！' }], onLast:() => { S.read = true; save(); win('<div class="ws">（完）</div><h3>' + hText(title) + '</h3>', [{ t:'結果にもどる', f:() => { unwin(); closeNovel(); election(); } }, { t:'🎬 エンドロールへ', cls:'go', f:() => { unwin(); closeNovel(); endRoll(); } }]); } });
        };
        const rl = b.querySelector('#eq-rollbtn'); if(rl) rl.onclick = () => { unmodal(); endRoll(); };
        const rt = b.querySelector('#eq-retry'); if(rt) rt.onclick = async () => { S.done = false; S.result = null; S.ch = CH.findIndex(c => c.camp) - 1; unmodal(); await next(); };
        b.querySelector('#eq-close').onclick = () => { unmodal(); nearCheck(); };   // クエストの地図にもどります（双六にはもどりません）
      });
  }

  // ---------- エンドロール → 第二部へ ----------
  const P2_NEED = [
    { k:'wara', ic:'🤝', n:'人助け（物々交換）をコンプリート', need:1 },
    { k:'goals', ic:'🏁', n:'双六モードのゴール', need:20, u:'回' },
    { k:'stamp', ic:'㊞', n:'散歩モードのスタンプ', need:20, u:'個' },
    { k:'goshuin', ic:'📿', n:'御朱印', need:20, u:'個' },
    { k:'mini', ic:'🎮', n:'ミニゲームで遊んだ回数', need:50, u:'回' }
  ];
  function p2Status(){
    const B = window.__EDOGAWA_BADGES, val = k => { try{ B && B.check && B.check(); }catch(e){} try{ return Math.max(0, Math.floor(Number(B && B.value(k)) || 0)); }catch(e){ return 0; } };
    return P2_NEED.map(x => {
      let cur = 0;
      if(x.k === 'wara') cur = waraLap() >= 2 ? 1 : 0;
      else if(x.k === 'goshuin') cur = Math.max(gsCount(), val('goshuin'));
      else cur = val(x.k);
      if(window.__EQ_P2_FORCE) cur = x.need;
      return Object.assign({ cur, ok:cur >= x.need }, x);
    });
  }
  const CAST1 = [['アキラ','アナタ'],['ヒロシ','西葛西の八百屋'],['アーシャ','ITエンジニア'],['『ゆう』のママ','カラオケ酔処『ゆう』'],['親方','小岩の船大工'],['ショーン','小松菜スパイスの店'],['ケイコ','葛西臨海公園のガイド'],['アキバ亭ニシやん','落語家'],['ミツキ','鹿骨の花農家'],['イワサキ','元・区議'],['マツモト','タカババ開発'],['アライ','タカババ開発の顧問'],['ヨネクラ','謎の日本人']];
  const CAST2 = [['アキラ','江戸川区長（アナタ）'],['マメ','相棒の犬'],['ユースケ','新庁舎推進課'],['ユーキ','江戸扇子の職人'],['ヒロシ','西葛西の八百屋'],['アーシャ','ITエンジニア'],['ショーン','小松菜スパイスの店'],['親方','小岩の船大工'],['ミツキ','鹿骨の花農家'],['ケイコ','葛西臨海公園のガイド'],['アキバ亭ニシやん','落語家'],['イワサキ','元・区議'],['マツモト','タカババ開発の前社長'],['アライ','ミオ・プランニング'],['タテノ','小岩の印刷所'],['ニーヅマ','対立候補'],['ヨネクラ','元・防災担当'],['『ゆう』のママ','ユースケとユーキの母']];
  function endRoll(){
    holdStop(); unmodal();
    let o = $('eq-roll'); if(o) o.remove();
    o = document.createElement('div'); o.id = 'eq-roll'; $('edo-quest').appendChild(o);
    const cast = PART === 2 ? CAST2 : CAST1;
    const places = CH.filter(c => !c.camp).map(c => c.to.name).concat(PART === 2 ? ['小岩駅・船堀駅・葛西駅', 'カラオケ酔処『ゆう』'] : ['小岩駅・船堀駅・葛西駅']);
    const title = PART === 2 ? '水脈（みお）の記憶 第二部<br><small>― 七十万人の四年、そして次の川へ ―</small>' : '水脈（みお）の記憶<br><small>― 川が繋ぐ、七十万人の明日 ―</small>';
    const sec = (h, rows) => '<div class="sc"><div class="h">' + h + '</div>' + rows.map(r => '<div class="r"><span>' + esc(r[0]) + '</span><span>' + esc(r[1] || '') + '</span></div>').join('') + '</div>';
    o.innerHTML = '<div class="roll"><div class="t">' + title + '</div>' +
      sec('登場人物', cast.map(x => [x[0] === 'アキラ' ? heroName() : x[0], x[1]])) +
      sec('舞台', places.map(n => [n, ''])) +
      sec('地図・データ', [['地理院タイル', '国土地理院'], ['3D都市モデル（PLATEAU）', '国土交通省'], ['オープンデータ', '江戸川区'], ['道のデータ', 'OpenStreetMap']]) +
      sec('江戸川双六', [['企画・制作', 'M.Tsuda'], ['遊んでくれた人', heroName()]]) +
      '<div class="end">' + (PART === 2 ? 'おしまい' : 'そして、物語は次の川へ――') + '</div></div><button type="button" class="skip">スキップ ≫</button>';
    const roll = o.querySelector('.roll');
    o.classList.add('show');
    const H = () => roll.scrollHeight + innerHeight;
    const dur = window.__EQ_FAST ? 300 : Math.min(60000, Math.max(30000, H() * 22));
    // テーマの色の置きかえ・「動きを減らす」設定に左右されないよう、色は直接、動きは Web Animations で
    o.style.setProperty('background', '#0b0a08', 'important'); o.style.setProperty('color', '#f5eedc', 'important'); o.style.setProperty('opacity', '1', 'important');
    const y0 = Math.round(innerHeight * .55);   // 題名は最初から画面の下のほうに見えるように
    roll.style.transform = 'translateY(' + y0 + 'px)';
    try{ roll.animate([{ transform:'translateY(' + y0 + 'px)' }, { transform:'translateY(' + (-roll.scrollHeight) + 'px)' }], { duration:dur, easing:'linear', fill:'forwards' }); }catch(e){}
    let done = false;
    const fin = () => { if(done) return; done = true; o.classList.remove('show'); setTimeout(() => { o.remove(); if(PART === 1) part2Gate(); else { election(); } }, 500); };
    o.querySelector('.skip').onclick = fin; setTimeout(fin, dur + 300);
  }
  function part2Gate(){
    const st = p2Status(), ok = st.every(x => x.ok);
    SCENE = null;
    modal('<div class="sub">第二部</div><h3>水脈（みお）の記憶 第二部<br><span style="font-size:14px">― 七十万人の四年、そして次の川へ ―</span></h3>' +
      '<p style="font-size:13px">区長になったアキラの四年間。新しい仲間と、相棒の🐶といっしょに、次の水脈を掘りにいこう。</p>' +
      '<div class="eq-p2">' + st.map(x => '<div class="' + (x.ok ? 'ok' : '') + '"><span>' + (x.ok ? '✅' : x.ic) + ' ' + esc(x.n) + '</span><b>' + (x.k === 'wara' ? (x.ok ? 'クリア' : 'まだ') : Math.min(x.cur, x.need) + '/' + x.need + (x.u || '')) + '</b></div>').join('') + '</div>' +
      (ok ? '<button type="button" class="btn" id="eq-p2go">📘 第二部をはじめる</button>' : '<p style="font-size:13px;color:#b45309">すべての条件をそろえると、第二部がはじまります。そろったら、この画面（クエストを開いたときの結果の画面の「🎬 エンドロール・第二部へ」）から始められます。</p>') +
      '<button type="button" class="btn sec" id="eq-close">閉じる</button>', b => {
        b.querySelector('#eq-close').onclick = () => { unmodal(); nearCheck(); };
        const g = b.querySelector('#eq-p2go'); if(g) g.onclick = startPart2;
      });
  }
  async function startPart2(){
    unmodal();
    // 第一部の結果は残して、第二部の最初の章から（認知度・持ちもの・クーポン・人助けの周回などは引きつぎます）
    S.p1 = { result:S.result, ev:S.ev, allies:S.allies, read:true };
    S.part = 2; setPart(2);
    S.ch = 0; S.done = false; S.result = null; S.read = false; S.ev = []; S.allies = []; S.hint = 0; S.found = false; S.task = null; S.truckOn = false; S.bikeOn = false; S.fuel = 100;
    S.pos = { lat:P.yu.lat, lng:P.yu.lng }; S.head = bearing(P.yu, CH[0].to); ON = null;
    clearDest(); save(); paintGoal(); BUILT_AT = null; hud();
    await intro();
  }

  // ---------- 開く・閉じる ----------
  // 双六の保存データ（前回の続き）があれば、それを開いて本番のプレーヤー（所持金・能力値・アイテム）とつなげます
  const hasSave = () => { try{ return !!(app._hasSave && app._hasSave(typeof SOLO_SAVE_KEY !== 'undefined' ? SOLO_SAVE_KEY : 'edogawa_sugoroku_state')); }catch(e){ return false; } };
  async function resumeSugoroku(){
    if(me() || !hasSave() || !app.resumeSoloFromLobby) return false;
    try{ await app.resumeSoloFromLobby(); }catch(e){ return false; }
    for(let i = 0; i < 60 && !me(); i++) await new Promise(r => setTimeout(r, 150));
    return !!me();
  }
  app.__edoQuestRecog = () => { try{ return OPEN && S ? RECOG_ALL() : null; }catch(e){ return null; } };   // バッジ「認知」（開いていないときは保存データから）
  app.__edoQuestHelped = () => { try{ return OPEN && S ? (S.helped || 0) : null; }catch(e){ return null; } };   // バッジ「人助け」
  // 続きから：前回の場所・章から
  async function contGo(){ unmodal(); paintGoal(); if(S.found) showDest(CH[S.ch].to); ON = null; routeAdd(S.pos, CH[S.ch].to, true); needRoads(S.pos, 2); if(snapRoad()) alignHead(); paintMe(0); await rebuild(true); hud(); nearCheck(); await ensureOnRoad(); if(!ON) snapRoad(); alignHead(); paintMe(400); }
  // 最初から（今の状態を引き継ぎます）：いまの部の第一章からやり直し。認知度・持ちもの・タダ券・人助け・物々交換の進み具合・所持金はそのまま
  async function newKeep(){
    rmaxUp();   // やり直す前に、いちばん進んだ章を控えます（小説はそこまで読めます）
    if(PART === 1 && S.done && S.result && S.result.win && !S.p1) S.p1 = { result:S.result, ev:S.ev, allies:S.allies, read:true };   // 区長になった記録（👑）は残します
    S.ch = 0; S.done = false; S.result = null; S.read = false; S.ev = []; S.allies = []; S.hint = 0; S.found = false; S.task = null; S.truckOn = false; S.bikeOn = false; S.fuel = 100; S.sento = {}; S.unlocked = {};
    const st = PART === 2 ? P.yu : P.nishikasaiSta;
    S.pos = { lat:st.lat, lng:st.lng }; S.head = bearing(st, CH[0].to); ON = null;
    clearDest(); save(); unmodal(); paintGoal(); BUILT_AT = null; hud();
    await intro();
  }
  // mode：'cont'＝続きから／'new'＝最初から（引き継ぎ）／'read'＝小説を読む（トップページのボタンから）
  async function open(mode){
    if(OPEN) return; OPEN = true; app.__edoQuestOpen = true;   // 双六側のペット（自分の番に1回）は、クエストを開いているあいだ止めます
    const linked = await resumeSugoroku();
    load();
    try{ const t = bgmHook(); BGM_PREV = t && t.currentBgmType !== 'quest' && t.currentBgmType !== 'sampo' ? t.currentBgmType : BGM_PREV; bgm(NV ? 'sampo' : 'quest'); }catch(e){}
    if(!linked && !me()) setTimeout(() => toast('双六の保存データがないため、クエストだけの所持金で遊びます'), 1200);
    const o = el(); try{ hud(); syncHead(); }catch(e){}   // 前回の表示（章の題など）が一瞬見えないよう、中身を今の状態にしてから出します
    o.classList.add('show'); o.style.display = '';
    document.body.classList.add('edo-quest-open');
    try{ app.tryFullscreen && app.tryFullscreen(); }catch(e){}   // 双六と同じ全画面に
    clockTick(); syncHead(); setTimeout(syncHead, 400); setTimeout(syncHead, 1500);
    try{ const bg = localStorage.getItem('edogawa_quest_title_bg'); if(bg) o.style.setProperty('--eq-title-bg', bg); const fg = localStorage.getItem('edogawa_quest_title_fg'); if(fg) o.style.setProperty('--eq-title-fg', fg); }catch(e){}
    try{ app.hideTutorialHands && app.hideTutorialHands(); }catch(e){}
    if(!S.pos){ const st = startOf(S.ch); S.pos = { lat:st.lat, lng:st.lng }; S.head = bearing(st, CH[S.ch].to); }
    hud(); layoutMini();
    loadNovel(); loadWara(); poiAll();
    setTimeout(() => { try{ Object.keys(SCENES).forEach(k => preArt ? (new Image().src = sceneImg(k)) : 0); }catch(e){} }, 4000);   // 出会いの場面の絵を先に読みこんでおきます（ウィンドウを開いたときに絵が遅れて出ないように）
    await ensureMap();
    const has = S.ch > 0 || S.talked > 0 || S.hint > 0 || (S.part || 1) > 1;
    if(mode === 'read'){ if(!has){ S.pos = { lat:P.nishikasaiSta.lat, lng:P.nishikasaiSta.lng }; S.head = bearing(P.nishikasaiSta, CH[0].to); save(); } await contGo(); return readBook(); }
    if(mode === 'new' && has) return modal('<h3>最初から遊ぶ</h3><p>' + (PART === 2 ? '第二部の' : '') + '第一章から、物語をやり直しますか？</p><p style="font-size:13px;color:#475569">認知度・持ちもの・タダ券・人助けの数・所持金は、今の状態を引き継ぎます。</p><div class="eq-row2"><button type="button" class="btn" id="eq-yes">最初から遊ぶ</button><button type="button" class="btn sec" id="eq-no">続きから遊ぶ</button></div>', b => { b.querySelector('#eq-yes').onclick = newKeep; b.querySelector('#eq-no').onclick = contGo; });
    if(S.done && S.result) return election();
    if(mode === 'cont' && has) return contGo();
    if(S.ch > 0 || S.talked > 0 || S.hint > 0){
      modal('<h3>江戸川クエスト</h3><p>前回の続き：' + esc((CH[S.ch] || {}).no || '') + '「' + esc((CH[S.ch] || {}).title || '') + '」</p><button type="button" class="btn" id="eq-cont">続きから</button><button type="button" class="btn sec" id="eq-new">最初から</button>', b => {
        b.querySelector('#eq-cont').onclick = contGo;
        b.querySelector('#eq-new').onclick = async () => { S = fresh(); S.pos = { lat:P.nishikasaiSta.lat, lng:P.nishikasaiSta.lng }; S.head = bearing(P.nishikasaiSta, CH[0].to); save(); unmodal(); paintGoal(); BUILT_AT = null; await intro(); };
      });
      return;
    }
    S.pos = { lat:P.nishikasaiSta.lat, lng:P.nishikasaiSta.lng }; S.head = bearing(P.nishikasaiSta, CH[0].to); save();
    await intro();
  }
  function close(){
    holdStop(); unmodal(); unwin(); closeNovel();
    try{ const t = bgmHook(); EQ_BGM_OUT = true; if(t && (t.currentBgmType === 'quest' || t.currentBgmType === 'sampo')){ if(BGM_PREV) t.playBGM(BGM_PREV); else { t.stopBGM(); t.currentBgmType = null; } } }catch(e){} EQ_BGM_OUT = false;   // 双六のBGMにもどします
    const o = $('edo-quest'); if(o){ o.classList.remove('show'); o.style.display = 'none'; }
    document.body.classList.remove('edo-quest-open');
    OPEN = false; app.__edoQuestOpen = false; save();
  }
  app.openEdoQuest = open;
  // 届ける用事は、歩くたびに確かめます

  // ---------- 検証用メニューに「江戸川クエスト」 ----------
  function addMenu(){
    const t = $('edo-dev-menu-modal'); if(!t) return;
    const box = t.querySelector('.edo-dev-box') || t;
    if(box.querySelector('#edo-dev-quest')) return;
    const ttl = box.querySelector('.edo-dev-ttl'); if(!ttl || !/検証用メニュー/.test(ttl.textContent)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edo-dev-btn'; b.id = 'edo-dev-quest';
    b.innerHTML = '🗺 江戸川クエスト（試作）<span class="sub">物語『水脈の記憶』を読みながら、町の人に聞いて目的地を探す街歩き（検証中・本番前）</span>';
    b.onclick = () => { t.classList.remove('show'); open(); };
    const after = box.querySelector('#edo-dev-sampo') || ttl;
    after.insertAdjacentElement('afterend', b);
  }
  setInterval(addMenu, 800);

  // ---------- トップページ：「江戸川すごろく」「江戸川クエスト」「江戸川さんぽ」を横並び（左右スワイプで横スクロール） ----------
  //   すごろく：前回の続き／最初から／👥マルチプレイ4人対戦（これまで右側の丸いボタン）
  //   クエスト：前回の続き（第◯章・認知）／最初から（今の状態を引き継ぎます）／📖 小説を読む
  //   さんぽ：散歩モードが使えるようになっている人だけ（イベントへGo！・おでかけフリー探索・江戸川さんぽモード・👥みんなでマルチプレイ）
  function qSaved(){ try{ const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === 2 && typeof o.ch === 'number' ? o : null; }catch(e){ return null; } }
  function qStatus(){
    const o = qSaved(); if(!o) return null;
    const part = o.part || 1, L = part === 2 ? CH2 : CH1, c = L[Math.min(o.ch, L.length - 1)] || {};
    const has = o.ch > 0 || o.talked > 0 || o.hint > 0 || part > 1; if(!has) return null;
    const r = o.recog || {}, rc = Math.round((+r.north || 0) + (+r.center || 0) + (+r.south || 0));
    const no = c.camp ? '最終章' : (c.no || '第一章');
    return { no:(part === 2 ? '第二部 ' : '') + no, rc };
  }
  function lobbyCss(){
    if($('eq-lobby-css')) return;
    const st = document.createElement('style'); st.id = 'eq-lobby-css';
    st.textContent = `
#eq-lobby{padding-top:2px}
#eq-lobby .eqlb-sc{display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x pan-y;padding-bottom:2px}
#eq-lobby .eqlb-sc::-webkit-scrollbar{display:none}
#eq-lobby .eqlb-card{flex:0 0 var(--eqlb-w,calc((100% - 12px) / 2));width:var(--eqlb-w,auto);scroll-snap-align:start;display:flex;flex-direction:column;gap:8px;min-width:0}
#eq-lobby .eqlb-card:first-child{margin-left:auto}#eq-lobby .eqlb-card:last-of-type{margin-right:auto}
#eq-lobby.eqlb-ms .eqlb-card{flex:0 0 auto!important;width:max-content!important}
#eq-lobby.eqlb-ms .eqlb-card button{width:auto!important}
#eq-lobby.eqlb-ms #resume-save-dest{display:none!important}
#eq-lobby .eqlb-card button,#eq-lobby .eqlb-card button *{white-space:nowrap}
#eq-lobby .eqlb-h{font-weight:900;font-size:16px;letter-spacing:.04em;text-align:center;color:#fcd34d;text-shadow:0 1px 0 rgba(0,0,0,.5);line-height:1.2;white-space:nowrap}
#eq-lobby .eqlb-body{display:flex;flex-direction:column;gap:8px;min-height:0}
#eq-lobby .eqlb-body > .flex.flex-col{gap:8px}
#eq-lobby #resume-save-btn,#eq-lobby #start-game-btn{min-height:118px;flex:0 0 auto!important}
#eq-lobby #restart-new-btn{flex:0 0 auto}
#eq-lobby .eqlb-dots{display:flex;justify-content:center;gap:6px;margin-top:10px}
#eq-lobby .eqlb-dots i{width:6px;height:6px;border-radius:50%;background:#475569;transition:background .2s}
#eq-lobby .eqlb-dots i.on{background:#fbbf24}
/* すごろく：マルチプレイの枠を「最初から遊ぶ」と同じ大きさのボタンに */
#eq-lobby #edo-mp-panel{background:none!important;border:0!important;padding:0!important;gap:0!important;display:block!important}
#eq-lobby #edo-mp-panel > span:not(#room-status-badge),#eq-lobby #edo-mp-panel > p,#eq-lobby #room-status-badge{display:none!important}
#eq-lobby #recruit-btn,#eq-lobby .spl-rb{width:100%!important;height:auto!important;height:var(--eqlb-subh,44px)!important;border-radius:.75rem!important;display:flex!important;flex-direction:column!important;align-items:center;justify-content:center;gap:1px!important;padding:5px 4px!important;box-shadow:none!important;--tw-ring-shadow:0 0 #0000!important}
#eq-lobby #recruit-btn-emoji,#eq-lobby .spl-rb > .text-lg{display:none!important}
#eq-lobby .eqlb-mt{font-size:12px;font-weight:900;line-height:1.15;white-space:nowrap}
#eq-lobby #recruit-btn-label,#eq-lobby .spl-rl{font-size:10px!important;font-weight:800;line-height:1.15;opacity:.95;padding:0!important}
#eq-lobby #recruit-btn-label br,#eq-lobby .spl-rl br{display:none}
#eq-lobby #recruit-btn-label::before,#eq-lobby .spl-rl::before{content:'（'}
#eq-lobby #recruit-btn-label::after,#eq-lobby .spl-rl::after{content:'）'}
#eq-lobby .edo-mp-off #recruit-btn,#eq-lobby .edo-mp-off.spl-mp .spl-rb,#eq-lobby #recruit-btn:disabled,#eq-lobby .spl-rb:disabled{filter:grayscale(1);opacity:.75}
/* さんぽ：いまの散歩の枠を、カードの中に */
#eq-lobby #edo-sp-lobby{background:none!important;border:0!important;padding:0!important;margin:0!important;box-shadow:none!important;backdrop-filter:none!important;max-width:none!important;display:flex;flex-direction:column}
#eq-lobby #edo-sp-lobby > .grid{display:flex!important;flex-direction:column;gap:8px!important;padding:0!important}
#eq-lobby #edo-sp-lobby .spl-col{display:flex;flex-direction:column;gap:8px;height:calc(var(--eqlb-h1,118px) + 8px + var(--eqlb-subh,44px))}
#eq-lobby #edo-sp-lobby .spl-col .spl-b{flex:1 1 0;min-height:0;padding-top:0!important;padding-bottom:0!important}
#eq-lobby #edo-sp-lobby .spl-mp{background:none!important;border:0!important;padding:0!important;display:block!important}
#eq-lobby #edo-sp-lobby .spl-mp > span,#eq-lobby #edo-sp-lobby .spl-mp > p{display:none!important}
body.eqlb-on #edo-sp-h-game,body.eqlb-on #edo-sp-h-sampo{display:none!important}
/* クエスト */
#eq-lobby .eqlb-qres{width:100%;flex:0 0 auto;height:var(--eqlb-h1,118px);border:0;border-radius:1rem;color:#fff;font-weight:700;padding:12px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;line-height:1.25;background:linear-gradient(#8b5cf6,#6d28d9);box-shadow:0 4px 10px rgba(0,0,0,.25);cursor:pointer}
#eq-lobby .eqlb-qres:active,#eq-lobby .eqlb-sub:active{transform:scale(.98)}
#eq-lobby .eqlb-qres .i{font-size:30px;line-height:1.1}
#eq-lobby .eqlb-qres .t{font-size:13px;font-weight:900}
#eq-lobby .eqlb-qres .s{font-size:11px;font-weight:800;color:#ede9fe;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#eq-lobby .eqlb-qres .r{font-size:11px;font-weight:900;color:#fde68a}
#eq-lobby .eqlb-sub{width:100%;height:var(--eqlb-subh,44px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px 4px;cursor:pointer}
#eq-lobby .eqlb-read{border:0;border-radius:.75rem;background:#334155;color:#f8fafc;font-weight:900;font-size:13px}
`;
    document.head.appendChild(st);
  }
  function lobbyTick(){
    const lb = $('lobby-screen'); if(!lb || lb.classList.contains('hidden') || getComputedStyle(lb).display === 'none') return;
    lobbyCss();
    // トップページの3枚のカードは sugoroku.html に書いてあります（前の版のトップページは出しません）。ここではボタンの動きを付けるだけ
    const W = $('eq-lobby'); if(!W) return;
    if(!W.__bound){
      W.__bound = true;
      const go = mode => { try{ open(mode); }catch(e){ console.warn('[quest lobby]', e); } };
      W.querySelector('#eqlb-qres').onclick = () => go(qStatus() ? 'cont' : 'start');
      W.querySelector('#eqlb-qnew').onclick = () => go('new');
      W.querySelector('#eqlb-qread').onclick = () => { try{ openRead(); }catch(e){ console.warn('[quest read]', e); } };
      W.querySelector('.eqlb-sc').addEventListener('scroll', () => lobbyDots(), { passive:true });
      document.body.classList.add('eqlb-on');
    }
    // さんぽ（使えるようになっている人だけ）：いまの散歩の枠を3枚目のカードに
    const sp = $('edo-sp-lobby');
    if(sp && !W.contains(sp)){
      const card = document.createElement('div'); card.className = 'eqlb-card'; card.dataset.k = 'sampo';
      card.innerHTML = '<div class="eqlb-h">江戸川さんぽ</div><div class="eqlb-body"></div>';
      card.querySelector('.eqlb-body').appendChild(sp);
      W.querySelector('.eqlb-sc').appendChild(card);
    }
    { const cd = W.querySelector('.eqlb-card[data-k="sampo"]'), on = document.body.classList.contains('edo-sampo-top'); if(cd && cd.style.display !== (on ? '' : 'none')) cd.style.display = on ? '' : 'none'; }
    // マルチプレイのボタンの題（双六側がボタンの中身を書きかえても、付けなおします）
    [[$('recruit-btn'), '👥マルチプレイ4人対戦'], [W.querySelector('.spl-rb'), '👥みんなでマルチプレイ']].forEach(([rb, tx]) => { if(rb && !rb.querySelector('.eqlb-mt')){ const t = document.createElement('span'); t.className = 'eqlb-mt'; t.textContent = tx; rb.insertBefore(t, rb.firstChild); } });
    // クエストの前回の続き
    const q = qStatus(), b = $('eqlb-qres');
    if(b){
      const s = b.querySelector('.s'), r = b.querySelector('.r'), t = b.querySelector('.t'), i = b.querySelector('.i');
      const T = q ? '前回の続きから遊ぶ' : 'クエストをはじめる', Sx = q ? q.no : '第一章から', Rx = q ? '認知 ' + q.rc.toLocaleString() : '';
      if(t.textContent !== T) t.textContent = T; if(s.textContent !== Sx) s.textContent = Sx; if(r.textContent !== Rx) r.textContent = Rx; i.textContent = q ? '💾' : '🗺';
      const nw = $('eqlb-qnew'); if(nw) nw.style.display = q ? '' : 'none';
    }
    // ここから下（見た目のコピー・横幅と高さの測りなおし）は、文字・画面の幅・背景色が変わったときだけ（ふだんは何もしません）
    const sig = [...W.querySelectorAll('.eqlb-card')].map(c => getComputedStyle(c).display === 'none' ? '' : c.textContent).join('|') + '|' + innerWidth + '|' + (document.body.getAttribute('data-edo-theme') || '') + '|' + (($('restart-new-btn') || {}).offsetHeight || 0);
    if(W.__sig === sig){ return; }
    W.__sig = sig;
    // 「最初から遊ぶ」と同じ見た目・高さに
    const rn = $('restart-new-btn'), nw = $('eqlb-qnew');
    if(rn && nw && rn.offsetHeight){
      W.style.setProperty('--eqlb-subh', rn.offsetHeight + 'px');
      try{ const cs = getComputedStyle(rn); ['background-color', 'background-image', 'color', 'border', 'border-radius', 'box-shadow', 'font-weight'].forEach(k => nw.style.setProperty(k, cs.getPropertyValue(k))); ['.rn-t', '.rn-s'].forEach(sel => { const a = rn.querySelector(sel), c = nw.querySelector(sel); if(a && c){ const x = getComputedStyle(a); ['font-size', 'line-height', 'color', 'font-weight', 'display'].forEach(k => c.style.setProperty(k, x.getPropertyValue(k))); } }); }catch(e){}
    } else if(nw) W.style.setProperty('--eqlb-subh', '44px');
    // 「前回の続きから遊ぶ」の文字の大きさも、すごろくと同じに
    const rs = $('resume-save-btn'), qb = $('eqlb-qres');
    if(rs && qb && rs.offsetHeight){ try{ const src = [rs.children[0], $('resume-save-label'), $('resume-save-dest'), $('resume-save-stats')], dst = ['.i', '.t', '.s', '.r'].map(k => qb.querySelector(k)); src.forEach((a, j) => { if(!a || !dst[j]) return; const x = getComputedStyle(a); ['font-size', 'line-height', 'font-weight'].forEach(k => dst[j].style.setProperty(k, x.getPropertyValue(k))); }); }catch(e){} }
    // 3枚の横幅：どのボタンも改行しない、いちばん小さい幅にそろえます（中身が変わったときだけ測りなおし）
    {
      W.classList.add('eqlb-ms');
      let mw = 0; W.querySelectorAll('.eqlb-card').forEach(c => { if(c.style.display !== 'none') mw = Math.max(mw, c.getBoundingClientRect().width); });
      W.classList.remove('eqlb-ms');
      if(mw > 0) W.style.setProperty('--eqlb-w', Math.ceil(Math.max(mw + 2, 120)) + 'px');
    }
    // 縦：1段目＝すごろくの「前回の続き」、2段目以降＝「最初から遊ぶ」と同じ高さ
    const r1 = $('resume-save-btn') && $('resume-save-btn').offsetHeight ? $('resume-save-btn') : $('start-game-btn');
    if(r1 && r1.offsetHeight) W.style.setProperty('--eqlb-h1', r1.offsetHeight + 'px');
    lobbyDots();
  }
  function lobbyDots(){
    const W = $('eq-lobby'); if(!W) return;
    const sc = W.querySelector('.eqlb-sc'), d = W.querySelector('.eqlb-dots'), n = [...sc.children].filter(x => x.style.display !== 'none').length;
    const pages = Math.max(1, n - 1);   // 2枚ずつ見えるので、ページは（枚数−1）
    if(d.children.length !== (n > 2 ? pages : 0)) d.innerHTML = n > 2 ? '<i></i>'.repeat(pages) : '';
    const mx = sc.scrollWidth - sc.clientWidth, k = mx > 0 ? Math.round(sc.scrollLeft / mx * (pages - 1)) : 0;
    [...d.children].forEach((x, j) => x.classList.toggle('on', j === k));
  }
  setInterval(() => { try{ lobbyTick(); }catch(e){ console.warn('[quest lobby]', e); } }, 700);
  // テスト用
  window.__EDOGAWA_QUEST_TEST = { finishTask, boatMenu, askRideMini, ride, bagItems, nvPrev, riding:() => RIDING, endRoll, part2Gate, startPart2, p2Status, setPart, part:() => PART, petFetch, petStep, sceneHtml, isFace, bag, autoGo, autoStop, auto:() => AUTO, cardTap, giveTicket, cpNear, QBLUES, bgm, lottoShop, lottoDraw, lotCount, runMini, playMini, mgTalk, jugeGame, greenwayEnds, greenwayRide, goshuinAsk, gsOk, jumpArrive, busMenu, trainMenu, myPage, readChapter, chapterList, ensureOnRoad, ferries:() => FERRIES, ferryLines:() => FERRY_LINES, boatRide, landPoint, open, close, state:() => S, chapters:CH, walk, setHead:h => { S.head = h; }, warp:(lat, lng) => { S.pos = { lat, lng }; ON = null; needRoads(S.pos, 1); snapRoad(); paintMe(0); return rebuild(true); }, addRoads:lines => { lines.forEach(rnAdd); }, road:() => ({ nodes:RN.nodes.length, on:ON, ok:RT.ok, fail:RT.fail, pos:S.pos && tilesReady(S.pos) }), act, roadPath, rnRoute, people:() => PEOPLE_NOW, pois:() => POI_NOW, talk, tapPoi, arrive, election, next, novel:() => NV, nvNext, loadNovel, heroName, nearCheck, near:() => NEAR, errandCheck, hintTarget, area, encounter, showFortune, luckyDir, farEnough, smoke, giveShinko, giveLottery, dest:() => DEST, showDest, turn:() => TURN, doTurn, turnUI, me, isHot, taskHot, map:() => MAP, paintRed, wara:() => S.wara, waraData:() => ({ WARA, WARA_IT }), loadWara, parseWara, waraTalk, waraVisible, waraPos, waraHint, waraSkipped, WARA, WARA_AR };
})();
