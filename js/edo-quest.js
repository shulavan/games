/* 江戸川クエスト（試作・検証用メニューから開きます）ver1.8.6 2026-12-28
   物語『水脈の記憶』を縦書きの小説として読みながら、章の順番に3Dの街を歩いて目的地へ向かいます。
   ・✜キーで進む（▲進む・▼戻る・◀▶見回す。押しているあいだ動く。キーボードの矢印キーも可）
     徒歩／ヒロシの軽トラ🚚／親方の船🛥️。カメラは街の中を進む近さと角度（ピッチ78°）
   ・道路標識のようなナビ（この先 100m 左方向 ◯◯方面です）
   ・通りすがりの人と話すと「認知度」（北・中央東部・南）が上がり、最後の区長選の票につながる
   ・章の始まりと到着で、data/edogawa.md の本文を縦書き（ルビ・太字つき）で読む → 最後のページで謎解き
   ・主人公「アキラ」は、プロフィールのニックネームに置きかえます
   ・ミニゲーム（これまでのミニゲームを練習モードで）
   ・章の順番どおりにしか進めない（ほかのエリアには行けない）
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
  const CH = [
    { no:'第一章', title:'西葛西の夜と、消えた水脈の噂', to:P.yu, dir:'西葛西8丁目', intro:'秋の長雨が上がった夜。西葛西駅を降りて、行きつけの『ゆう』へ向かおう。',
      story:['カウンターには、区のハザードマップと、タカババ開発のピカピカのパンフレット。','パンフレットに地図はない。あるのは完成予想図が4枚だけ。アーシャのタブレットには、師匠から届いた昔の江戸川区の空中写真。','ママ「気になるなら、まずは自分の足で歩いてみることね」'],
      quiz:{ q:'予想図の背景に描かれているのは？ 建つ場所を割り出す手がかりになるものを選ぼう', a:['タワーホール船堀・観覧車・荒川の鉄橋・東西線の高架','富士山・東京タワー・海','雲・夕焼け・鳥'], ok:0, ev:'予想図の背景（計画地は昔の水路の上）', exp:'背景の建物の向きと大きさから場所を割り出すと、計画地は昔の水路の上・浸水しやすい土地に重なっていた。' },
      allies:['ヒロシ','アーシャ','ママ'] },
    { no:'第二章', title:'親水公園の記憶 ― 蓋をされた川の呼吸 ―', to:P.gyosen, dir:'行船公園', unlock:'truck', intro:'週末。ヒロシの軽トラ🚚で親水公園をめぐろう（🚚ボタンで軽トラに乗れます）。',
      story:['道のカーブ、周りより低い空き地、「雨水」のマンホール。昔の水路は、街にちゃんと残っている。','公園の外れに『開発調査区域　株式会社タカババ開発』の看板。','低い土地に立つと、子どものころの雨の夜――膝まで来た水と、だれかの大きな手を思い出した。'],
      quiz:{ q:'昔の水路の「名残り」でないものは？', a:['不自然にカーブした道','周りより低い空き地','新しいコンビニの看板'], ok:2, ev:'水路の名残り（調査区域は水が集まる場所）', exp:'道のカーブ・低い土地・「雨水」のマンホールが、昔の水路の名残り。調査区域は水が集まる曲がり角だった。' },
      mini:{ k:'fishing', label:'🎣 行船公園の釣り池で釣りをする' } },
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
      story:['カリーム「……もしかして、アーシャ？」ヒロシ「な、なんだとー！？ 元カレ！？」','同意書の細かい字に「※新しい建物への入居は、当社が定める審査に通った店舗に限ります」','親方「俺も今からあんたたちに同行する！」――親方の船🛥️に乗れるようになった。'],
      quiz:{ q:'同意書の問題の一行は？', a:['審査に通った店舗に限る（基準は書かれていない）','建物は10階建て','工事は来年から'], ok:0, ev:'同意書の一行', exp:'小さな店や外国人の店が、新しいビルに戻れなくなる仕組みだった。' },
      unlockAfter:'boat', allies:['親方','カリーム'] },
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
    { no:'最終章', title:'選挙戦（北の陣）', to:P.koiwaSta, dir:'小岩', camp:true, intro:'告示日。水脈号🚚で北の小岩駅へ。通りの人と話すほど、北の票が増える。', story:['親方、カリーム、篠崎ポニーランドの親子たちが、手作りの旗を振って迎えてくれた。'] },
    { no:'最終章', title:'選挙戦（中央・東部の陣）', to:P.funaboriSta, dir:'船堀', camp:true, intro:'中央・東部の陣、船堀駅へ。', story:['ミツキと大幟の若い衆が、軽トラの荷台を季節の花で飾ってくれた。'] },
    { no:'最終章', title:'選挙戦（南の陣）', to:P.kasaiSta, dir:'葛西', camp:true, intro:'南の陣、葛西駅へ。', story:['「Our Edogawa!」アーシャとカリームが並んでビラを配っている。'] },
    { no:'最終章', title:'マイク納め ― 水脈の記憶、そして新しい朝へ ―', to:P.yu, dir:'西葛西8丁目', camp:true, final:true, intro:'最終日、午後七時過ぎ。物語が始まった『ゆう』の前へ。',
      story:['アキラ「わたし自身の足で、この江戸川区の水脈と、ここに生きる人たちの笑顔を守っていきたいです」','アキバ亭ニシやん「元気ーモンキーウッキッキー！」'] }
  ];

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


  // ---------- 保存 ----------
  const fresh = () => ({ ch:0, d:0, pos:null, mode:'walk', recog:{ north:0, center:0, south:0 }, allies:[], ev:[], talked:0, unlocked:{}, done:false, result:null });
  let S = fresh();
  function load(){ try{ const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if(o && typeof o.ch === 'number') S = Object.assign(fresh(), o); }catch(e){} }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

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
    const urls = ['../data/edogawa.md', 'https://shulavan.github.io/data/edogawa.md'];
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
  const CUT = { '第一章':3, '第二章':1, '第三章':1, '第四章':1, '第五章':1, '第六章':1, '第七章':1, '第八章':2, '第九章':2, '第十章':2, '第十一章':2, '第十二章':3, '第十三章':3, '第十四章':1, '第十五章':1, '第十六章':3, '第十七章':2, '最終章':2 };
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
      out.push({ h:esc(full === false ? ch : toFull(ch)), b:bold }); i += ch.length;
    }
    return out;
  }
  function atomsHtml(a){ let h = '', b = false; a.forEach(x => { if(x.b !== b){ h += x.b ? '<strong>' : '</strong>'; b = x.b; } h += x.h; }); if(b) h += '</strong>'; return h; }
  const blockHtml = (blk, a, cont) => '<' + blk.tag + (blk.indent && !cont ? ' class="ind"' : '') + '>' + atomsHtml(a) + '</' + blk.tag + '>';
  const vText = t => atomsHtml(atoms(t));          // 縦書き用（英数字は全角）
  const hText = t => atomsHtml(atoms(t, false));   // 横書き用
  let FONT_P = null;
  function loadFont(){
    if(FONT_P) return FONT_P;
    try{
      if(!document.getElementById('eq-font')){ const l = document.createElement('link'); l.id = 'eq-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;700;800&display=swap'; document.head.appendChild(l); }
    }catch(e){}
    FONT_P = Promise.race([
      (async () => { try{ await new Promise(r => setTimeout(r, 50)); if(document.fonts){ await document.fonts.load('19px "Shippori Mincho"'); await document.fonts.load('bold 19px "Shippori Mincho"'); } }catch(e){} })(),
      new Promise(r => setTimeout(r, 2500))
    ]);
    return FONT_P;
  }
  // 縦書きのページに分けます
  function paginate(blocks){
    const vc = $('eq-nv-vc'), ms = $('eq-nv-ms');
    const W = Math.max(120, vc.clientWidth - 4), H = Math.max(120, vc.clientHeight);
    ms.style.height = H + 'px';
    const fits = html => { ms.innerHTML = html; return ms.scrollWidth <= W; };
    const pages = []; let cur = '';
    blocks.forEach(blk => {
      if(blk.tag === 'h2' && cur){ pages.push(cur); cur = ''; }
      let a = atoms(blk.text), cont = false;
      if(fits(cur + blockHtml(blk, a, cont))){ cur += blockHtml(blk, a, cont); return; }
      while(a.length){
        let lo = 1, hi = a.length, best = 0;
        while(lo <= hi){ const mid = (lo + hi) >> 1; if(fits(cur + blockHtml(blk, a.slice(0, mid), cont))){ best = mid; lo = mid + 1; } else hi = mid - 1; }
        if(best === 0){ if(cur){ pages.push(cur); cur = ''; continue; } best = 1; }
        cur += blockHtml(blk, a.slice(0, best), cont);
        a = a.slice(best); cont = true;
        if(a.length){ pages.push(cur); cur = ''; }
      }
    });
    if(cur) pages.push(cur);
    return pages;
  }
  // spec：{ title:{no,title}, region:{name,text}, blocks:[…], tail:(box)=>{}, onEnd:()=>{} }
  //   title … 扉（黒い画面・横書き） region … 地域の説明だけのページ（縦書き） blocks … 本文（縦書き）
  //   tail … 最後のページ（横書き：謎解き・結果） onEnd … 最後のページで次へ送ったとき
  let NV = null;
  function openNovel(spec){
    const nv = $('eq-nv'); nv.classList.add('show'); nv.classList.remove('t', 'hz');   // 前の小説の「横書き」の状態を外してから、ページの大きさを測ります
    NV = { pages:[], i:0, spec };
    $('eq-nv-vc').innerHTML = ''; $('eq-nv-pg').textContent = '';
    const ref = NV;
    loadFont().then(() => requestAnimationFrame(() => {
      if(NV !== ref) return;
      const pages = [];
      if(spec.title) pages.push({ k:'title' });
      if(spec.region) pages.push({ k:'v', html:'<h2>' + vText('【' + spec.region.name + '】') + '</h2><p class="ind">' + vText(spec.region.text) + '</p>' });
      if(spec.blocks && spec.blocks.length) paginate(spec.blocks).forEach(h => pages.push({ k:'v', html:h }));
      if(spec.tail) pages.push({ k:'h' });
      NV.pages = pages.length ? pages : [{ k:'v', html:'' }];
      showPage(0);
    }));
  }
  function closeNovel(){ $('eq-nv').classList.remove('show', 't', 'hz'); NV = null; }
  function showPage(i){
    if(!NV) return;
    i = Math.max(0, Math.min(NV.pages.length - 1, i)); NV.i = i;
    const pg = NV.pages[i], nv = $('eq-nv'), vc = $('eq-nv-vc'), hb = $('eq-nv-h'), tt = $('eq-nv-title');
    nv.classList.toggle('t', pg.k === 'title'); nv.classList.toggle('hz', pg.k === 'h');
    vc.innerHTML = ''; hb.innerHTML = ''; tt.innerHTML = '';
    if(pg.k === 'title'){
      const s = NV.spec.title;
      tt.innerHTML = '<div class="bx"><div class="no">' + hText(s.no) + '</div>' + titleLines(nm(s.title)).map(x => '<div class="ln">' + hText(x) + '</div>').join('') + '</div>';
    } else if(pg.k === 'h'){ NV.spec.tail(hb); }
    else vc.innerHTML = pg.html;
    $('eq-nv-pg').textContent = pg.k === 'title' ? '' : (i + 1) + ' / ' + NV.pages.length;
  }
  function nvNext(){
    if(!NV) return;
    if(NV.i < NV.pages.length - 1) return showPage(NV.i + 1);
    if(NV.pages[NV.i].k !== 'h' && NV.spec.onEnd){ const f = NV.spec.onEnd; closeNovel(); f(); }
  }
  const nvPrev = () => { if(NV && NV.i > 0) showPage(NV.i - 1); };
  // 横書きの最後のページ（謎解き・結果）
  function hPage(box, html, buttons){
    box.innerHTML = html + '<div class="nh-btns">' + buttons.map((b, i) => '<button type="button" class="nh-opt' + (b.cls ? ' ' + b.cls : '') + '" data-i="' + i + '">' + hText(b.t) + '</button>').join('') + '</div>';
    box.querySelectorAll('.nh-opt').forEach(o => o.onclick = ev => { ev.stopPropagation(); buttons[+o.dataset.i].f(o); });
  }
  // 地図にスモークをかけて「◯◯へ向かおう！」
  function smoke(c){
    const s = $('eq-smoke');
    const name = c.to.name.replace(/『(.+?)』/g, '「$1」');
    s.innerHTML = '<div><div class="a">' + esc(name) + '</div><div class="b">へ向かおう！</div></div>';
    s.classList.add('show');
    clearTimeout(s._t);
    const off = () => { s.classList.remove('show'); s.onclick = null; };
    s.onclick = off; s._t = setTimeout(off, 2800);
  }

  // ---------- 画面 ----------
  let MAP = null, ME = null, GOAL = null, NPCM = [], ROUTE = null, BUSY = false, OPEN = false, tries = 0, LOOK = 0, HOLD = null, TICK = 0;
  function css(){
    if($('edo-quest-css')) return;
    const st = document.createElement('style'); st.id = 'edo-quest-css';
    st.textContent = `
#edo-quest{position:fixed;inset:0;z-index:2147482000;background:#0b1530;display:none;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;touch-action:none}
#edo-quest.show{display:block}
#eq-map{position:absolute;inset:0}
#eq-map.nomap{background:linear-gradient(#0b1530,#1e3a8a 60%,#e2e8f0)}
.eq-top{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);display:flex;gap:8px;align-items:flex-start;pointer-events:none}
.eq-tt{flex:1;background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.4);border-radius:14px;padding:7px 11px;pointer-events:auto}
.eq-tt small{display:block;color:#fde68a;font-size:11px;font-weight:800}.eq-tt b{font-size:14px}
.eq-x{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.4);background:rgba(15,23,42,.82);color:#fff;font-size:20px}
.eq-sign{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 66px);background:#0f7a3a;border:3px solid #fff;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;gap:10px;padding:8px 12px}
.eq-sign .ar{font-size:34px;line-height:1;width:40px;text-align:center}
.eq-sign .t1{font-size:16px;font-weight:900}.eq-sign .t2{font-size:13px;font-weight:700;color:#dcfce7}.eq-sign .t3{margin-left:auto;font-size:13px;font-weight:900;text-align:right;white-space:nowrap}
.eq-hud{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 142px);display:flex;gap:5px;flex-wrap:wrap;pointer-events:none}
.eq-hud span{background:rgba(15,23,42,.75);border:1px solid rgba(148,163,184,.4);border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:700}
.eq-hud b{color:#fde68a}
.eq-modes{position:absolute;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-direction:column;gap:7px}
.eq-modes button{width:92px;height:44px;border-radius:14px;border:0;font-size:14px;font-weight:900;color:#fff;background:#2563eb;box-shadow:0 3px 0 #1e40af;white-space:nowrap}
.eq-modes button.on{background:#0ea5e9;box-shadow:0 3px 0 #0369a1;outline:3px solid #fff}
.eq-modes button:disabled{opacity:.4}
.eq-joy{position:absolute;left:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);width:122px;height:122px;border-radius:50%;background:#121c26a3;border:2px solid rgba(255,255,255,.3);box-shadow:0 12px 35px #0000004d;display:flex;align-items:center;justify-content:center;z-index:6;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer}
.eq-joy:before{content:"✜";font-size:56px;line-height:1;color:#eef7fb;text-shadow:0 2px 8px rgba(0,0,0,.55);pointer-events:none}
.eq-joy.on{background:#1e3a5fd0}
.eq-joy i{position:absolute;font-style:normal;font-size:10px;font-weight:800;color:#e2e8f0;opacity:.8;pointer-events:none}
.eq-joy i.u{top:6px}.eq-joy i.d{bottom:6px}.eq-joy i.l{left:7px}.eq-joy i.r{right:7px}
#eq-smoke{position:absolute;inset:0;z-index:7;display:none;align-items:center;justify-content:center;background:rgba(10,14,24,.58);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);color:#fff;font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;text-align:left;opacity:0;transition:opacity .5s}
#eq-smoke.show{display:flex;opacity:1}
#eq-smoke .a{font-size:26px;font-weight:800;letter-spacing:.06em;text-shadow:0 2px 10px rgba(0,0,0,.6)}#eq-smoke .b{font-size:26px;font-weight:800;letter-spacing:.06em;padding-left:2em;margin-top:.3em;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.eq-me{width:54px;height:54px;border-radius:50%;border:4px solid #fff;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:30px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.eq-me img{width:100%;height:100%;object-fit:cover}
.eq-goal{display:flex;flex-direction:column;align-items:center}.eq-goal i{font-style:normal;font-size:34px}.eq-goal b{background:#fff;color:#0f172a;border-radius:8px;padding:2px 8px;font-size:12px;white-space:nowrap}
.eq-npc{font-size:34px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}.eq-npc.done{opacity:.45}
.eq-md{position:absolute;inset:0;background:rgba(2,6,23,.55);display:none;align-items:flex-end;justify-content:center;padding:10px;z-index:5}
.eq-md.show{display:flex}
.eq-bx{width:100%;max-width:520px;max-height:82vh;overflow:auto;background:#fff;color:#0f172a;border-radius:18px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.eq-bx h3{margin:0 0 6px;font-size:17px}.eq-bx .sub{color:#b45309;font-size:12px;font-weight:800}
.eq-bx p{margin:8px 0;line-height:1.7;font-size:14.5px}
.eq-bx .say{display:flex;gap:10px;align-items:flex-start}.eq-bx .say i{font-style:normal;font-size:40px}
.eq-bx .opt{display:block;width:100%;text-align:left;margin-top:8px;padding:11px 12px;border-radius:12px;border:2px solid #cbd5e1;background:#f8fafc;font-size:14.5px;font-weight:700;color:#0f172a}
.eq-bx .btn{display:block;width:100%;margin-top:12px;padding:12px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:900}
.eq-bx .btn.sec{background:#e2e8f0;color:#0f172a}
.eq-bx .bar{height:12px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin:4px 0 10px}.eq-bx .bar i{display:block;height:100%;background:#f59e0b}
/* 縦書きの小説 */
#eq-nv{position:absolute;inset:0;z-index:8;display:none;background:#f7f4ed;color:#2b2723;font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS PMincho",serif}
#eq-nv.show{display:block}
#eq-nv .nv-sheet{position:absolute;left:18px;right:18px;top:calc(env(safe-area-inset-top,0px) + 30px);bottom:calc(env(safe-area-inset-bottom,0px) + 160px)}
#eq-nv-vc,#eq-nv-ms{writing-mode:vertical-rl;-webkit-writing-mode:vertical-rl;text-orientation:upright;font-size:19px;line-height:1.9;letter-spacing:.04em;word-break:break-word;overflow-wrap:break-word}
#eq-nv-vc{width:100%;height:100%;overflow:hidden;position:relative;z-index:3;pointer-events:none}
#eq-nv-ms{position:fixed;left:-99999px;top:0;visibility:hidden;width:auto}
#eq-nv h2{font-size:1.18em;font-weight:700;margin:0 0 0 .9em;border-right:2px solid #7c5c3e;padding-right:.35em;color:#7c5c3e}
#eq-nv h3{font-size:1.05em;font-weight:700;margin:0 0 0 .6em;color:#7c5c3e}
#eq-nv p{margin:0 0 0 .45em}#eq-nv p.ind{text-indent:1em}
#eq-nv rt{font-size:.5em;line-height:1;letter-spacing:0}
#eq-nv strong{font-weight:700}
#eq-nv-title{display:none;position:absolute;inset:0;z-index:3;align-items:center;justify-content:center;background:var(--eq-title-bg,#000);color:var(--eq-title-fg,#fff);font-weight:800;pointer-events:none;writing-mode:horizontal-tb}
#eq-nv-title .bx{text-align:left;max-width:88%}
#eq-nv.t #eq-nv-title{display:flex}
#eq-nv-title .no{font-size:30px;letter-spacing:.2em;margin-bottom:.9em}
#eq-nv-title .ln{font-size:24px;letter-spacing:.08em;line-height:1.8;padding-left:2em}
#eq-nv.t{background:var(--eq-title-bg,#000)}#eq-nv.t #eq-nv-pg{display:none}
#eq-nv-h{display:none;position:absolute;left:18px;right:18px;top:calc(env(safe-area-inset-top,0px) + 34px);bottom:calc(env(safe-area-inset-bottom,0px) + 160px);overflow:auto;z-index:4;writing-mode:horizontal-tb;font-size:17px;line-height:1.85}
#eq-nv.hz #eq-nv-h{display:block}#eq-nv.hz .nv-sheet{display:none}
#eq-nv-h h3{font-size:19px;font-weight:700;margin:.4em 0 .8em;line-height:1.6}
#eq-nv-h p{margin:.5em 0}
#eq-nv-h .nh-sub{color:#7c5c3e;font-size:13px;font-weight:700;letter-spacing:.08em}
#eq-nv-h .nh-btns{display:flex;flex-direction:column;gap:10px;margin-top:14px}
#eq-nv-h .nh-opt{text-align:left;font-family:inherit;font-size:16px;line-height:1.6;padding:12px 14px;border:1.5px solid #7c5c3e;border-radius:10px;background:rgba(124,92,62,.08);color:#4a3726;font-weight:700}
#eq-nv-h .nh-opt.ok{background:#dcfce7;border-color:#16a34a;color:#166534}#eq-nv-h .nh-opt.ng{background:#fee2e2;border-color:#dc2626;color:#991b1b}
#eq-nv-h .nh-opt.go{background:#7c5c3e;color:#f7f4ed;text-align:center}#eq-nv-h .nh-opt.mini{background:#f59e0b;border-color:#b45309;color:#1e293b;text-align:center}
#eq-nv .eq-joy{z-index:6}
#eq-nv .nv-z{position:absolute;top:0;bottom:0;z-index:2}
#eq-nv .nv-zl{left:0;width:50%}#eq-nv .nv-zr{right:0;width:50%}
#eq-nv-pg{position:absolute;right:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);font-size:12px;opacity:.55;z-index:4;pointer-events:none}
#eq-nv-hint{display:none;position:absolute;left:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);font-size:12px;opacity:.55;z-index:4;pointer-events:none;font-family:-apple-system,BlinkMacSystemFont,sans-serif}
#eq-nv-x{position:absolute;right:10px;top:calc(env(safe-area-inset-top,0px) + 2px);z-index:5;border:0;background:transparent;color:#7c5c3e;font-size:13px;font-weight:700;padding:6px}
body.edo-quest-open .edo-hand{display:none!important}`;
    document.head.appendChild(st);
  }
  function el(){
    let o = $('edo-quest'); if(o) return o;
    css();
    o = document.createElement('div'); o.id = 'edo-quest';
    o.innerHTML = `<div id="eq-map"></div>
<div class="eq-top"><div class="eq-tt" id="eq-tt"></div><button type="button" class="eq-x" id="eq-x" aria-label="閉じる">✕</button></div>
<div class="eq-sign" id="eq-sign"></div>
<div class="eq-hud" id="eq-hud"></div>
<div class="eq-modes"><button type="button" id="eq-walk">👣徒歩</button><button type="button" id="eq-truck">🚚軽トラ</button><button type="button" id="eq-boat">🛥️船</button></div>
<div class="eq-joy" id="eq-joy" aria-label="✜ 上：進む 下：戻る 左右：見回す"><i class="u">進む</i><i class="d">戻る</i><i class="l">見回す</i><i class="r">見回す</i></div>
<div id="eq-smoke"></div>
<div class="eq-md" id="eq-md"><div class="eq-bx" id="eq-bx"></div></div>
<div id="eq-nv"><div id="eq-nv-title"></div><div class="nv-sheet"><div id="eq-nv-vc"></div></div><div id="eq-nv-h"></div><div class="nv-z nv-zl" id="eq-nv-l"></div><div class="nv-z nv-zr" id="eq-nv-r"></div><div id="eq-nv-pg"></div><div id="eq-nv-hint"></div><div class="eq-joy" id="eq-nv-joy" aria-label="✜ 左：次のページ 右：前のページ"><i class="l">次へ</i><i class="r">前へ</i></div><div id="eq-nv-ms"></div></div>`;
    document.body.appendChild(o);
    $('eq-x').onclick = close;
    $('eq-walk').onclick = () => setMode('walk');
    $('eq-truck').onclick = () => setMode('truck');
    $('eq-boat').onclick = () => setMode('boat');
    $('eq-nv-l').onclick = nvNext; $('eq-nv-r').onclick = nvPrev;
    let sx = 0, sy = 0;
    $('eq-nv').addEventListener('touchstart', e => { if(e.touches.length === 1){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive:true });
    $('eq-nv').addEventListener('touchend', e => { const t = e.changedTouches[0]; if(!t) return; const dx = t.clientX - sx, dy = t.clientY - sy; if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)){ dx > 0 ? nvNext() : nvPrev(); } }, { passive:true });
    // ✜（「区長を探せ！」と同じ形）：押した場所の向きで、上＝進む・下＝戻る・左右＝見回す（押しているあいだ）
    const dirOf = (j, e) => { const r = j.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); if(Math.hypot(dx, dy) < 10) return null; return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); };
    const joy = $('eq-joy'); let jd = null;
    joy.addEventListener('pointerdown', e => { e.preventDefault(); try{ joy.setPointerCapture(e.pointerId); }catch(_){} jd = dirOf(joy, e); joy.classList.add('on'); if(jd) holdStart(jd); });
    joy.addEventListener('pointermove', e => { if(!joy.classList.contains('on')) return; const d = dirOf(joy, e); if(d && d !== jd){ jd = d; holdStart(d); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => joy.addEventListener(t, () => { joy.classList.remove('on'); jd = null; holdStop(); }));
    joy.addEventListener('contextmenu', e => e.preventDefault());
    // 小説の✜：左＝次のページ・右＝前のページ
    const nj = $('eq-nv-joy');
    nj.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const d = dirOf(nj, e); nj.classList.add('on'); if(d === 'left') nvNext(); else if(d === 'right') nvPrev(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => nj.addEventListener(t, () => nj.classList.remove('on')));
    nj.addEventListener('click', e => e.stopPropagation());
    return o;
  }
  const KEYS = { ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right' };
  window.addEventListener('keydown', e => {
    if(!OPEN) return;
    if(NV){ if(e.key === 'ArrowLeft'){ nvNext(); e.preventDefault(); } else if(e.key === 'ArrowRight'){ nvPrev(); e.preventDefault(); } return; }
    const k = KEYS[e.key]; if(!k || e.repeat) return; e.preventDefault(); holdStart(k);
  });
  window.addEventListener('keyup', e => { if(OPEN && KEYS[e.key]) holdStop(); });
  function modal(html, bind){
    const m = $('eq-md'), b = $('eq-bx'); b.innerHTML = nm(html); m.classList.add('show'); b.scrollTop = 0;
    if(bind) bind(b);
  }
  const unmodal = () => $('eq-md').classList.remove('show');
  const blocked = () => BUSY || !ROUTE || $('eq-md').classList.contains('show') || !!NV;
  function avatarHtml(){
    let v = '🧑'; try{ const p = app.getUserProfile && app.getUserProfile(); v = (p && (p.avatarValue || p.avatar)) || v; }catch(e){}
    v = String(v);
    if(ROUTE && segAt(S.d) === 'boat') return '🛥️';
    if(S.mode === 'truck') return '🚚';
    return /^(https?:|data:|blob:|\.?\/)/.test(v) ? '<img src="' + esc(v) + '" alt="">' : esc(v);
  }
  function hud(){
    const c = CH[S.ch] || CH[CH.length - 1];
    $('eq-tt').innerHTML = '<small>江戸川クエスト（試作）・' + esc(c.no) + '</small><b>' + esc(nm(c.title)) + '</b>';
    const r = S.recog;
    $('eq-hud').innerHTML = '<span>認知度 北 <b>' + r.north + '</b>・中央東部 <b>' + r.center + '</b>・南 <b>' + r.south + '</b></span><span>仲間 <b>' + S.allies.length + '</b></span><span>手がかり <b>' + S.ev.length + '</b></span><span>話した人 <b>' + S.talked + '</b></span>';
    $('eq-truck').disabled = !S.unlocked.truck;
    $('eq-boat').disabled = !(S.unlocked.boat && c.boatRoute);
    ['walk', 'truck', 'boat'].forEach(k => $('eq-' + k).classList.toggle('on', S.mode === k));
  }

  // ---------- 道順 ----------
  async function roadPath(a, b){
    try{
      if(typeof app.fetchStreetRouteOSRM === 'function'){
        const r = await Promise.race([ app.fetchStreetRouteOSRM(a, b), new Promise(res => setTimeout(() => res(null), 8000)) ]);
        if(Array.isArray(r) && r.length > 1) return r.map(p => ({ lat:+p.lat, lng:+p.lng }));
      }
    }catch(e){}
    const n = Math.max(2, Math.ceil(dist(a, b) / 60)), o = [];
    for(let i = 0; i <= n; i++) o.push(lerp(a, b, i / n));
    return o;
  }
  async function buildRoute(useBoat){
    const c = CH[S.ch], from = S.ch === 0 ? P.nishikasaiSta : CH[S.ch - 1].to;
    let pts = [];
    if(useBoat && c.boatRoute){
      const bw = c.boatRoute, first = bw[0], last = bw[bw.length - 1];
      (await roadPath(from, first)).forEach(p => pts.push(Object.assign(p, { seg:'walk' })));
      bw.forEach(p => pts.push({ lat:p.lat, lng:p.lng, seg:'boat' }));
      (await roadPath(last, c.to)).forEach(p => pts.push(Object.assign(p, { seg:'walk' })));
    } else {
      (await roadPath(from, c.to)).forEach(p => pts.push(Object.assign(p, { seg:'walk' })));
    }
    const cum = [0]; for(let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    const total = cum[cum.length - 1] || 1;
    const npcs = [], n = c.camp ? 7 : Math.min(6, Math.max(2, Math.round(total / 450)));
    for(let i = 1; i <= n; i++){
      const d = total * i / (n + 1); const p = at(pts, cum, d);
      if(p.seg === 'boat') continue;
      const ar = areaOf(p), pool = TALK.any.concat(TALK[ar] || []);
      npcs.push({ d, p:{ lat:p.lat + 0.00006, lng:p.lng + 0.00006 }, e:PEOPLE[(S.ch * 7 + i * 3) % PEOPLE.length], talk:pool[(S.ch * 5 + i) % pool.length], area:ar, done:false });
    }
    ROUTE = { pts, cum, total, npcs };
    S.d = 0; S.pos = { lat:from.lat, lng:from.lng }; LOOK = 0;
    save();
  }
  function at(pts, cum, d){
    if(d <= 0) return Object.assign({}, pts[0]);
    for(let i = 1; i < pts.length; i++){
      if(cum[i] >= d){ const t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); const q = lerp(pts[i - 1], pts[i], t); q.seg = pts[i].seg; return q; }
    }
    return Object.assign({}, pts[pts.length - 1]);
  }
  const segAt = d => ROUTE ? (at(ROUTE.pts, ROUTE.cum, d).seg || 'walk') : 'walk';
  function headingAt(d){ const a = at(ROUTE.pts, ROUTE.cum, Math.max(0, d - 5)), b = at(ROUTE.pts, ROUTE.cum, Math.min(ROUTE.total, d + 30)); return dist(a, b) < 1 ? 0 : bearing(a, b); }

  // ---------- 標識 ----------
  function sign(){
    if(!ROUTE) return;
    const c = CH[S.ch], left = Math.max(0, ROUTE.total - S.d);
    const h0 = headingAt(S.d);
    let turn = null, tdist = 0;
    for(let d = S.d + 20; d < Math.min(ROUTE.total, S.d + 300); d += 15){
      const df = ((headingAt(d) - h0 + 540) % 360) - 180;
      if(Math.abs(df) > 35){ turn = df > 0 ? 'right' : 'left'; tdist = d - S.d; break; }
    }
    const seg = segAt(S.d);
    const ar = left < 30 ? '🏁' : seg === 'boat' ? '🛥️' : turn === 'right' ? '➡️' : turn === 'left' ? '⬅️' : '⬆️';
    const t1 = left < 30 ? 'まもなく目的地です' : seg === 'boat' ? 'この先 川を進みます' : turn ? 'この先 ' + Math.max(10, Math.round(tdist / 10) * 10) + 'm ' + (turn === 'right' ? '右方向' : '左方向') : 'しばらく直進';
    $('eq-sign').innerHTML = '<div class="ar">' + ar + '</div><div><div class="t1">' + t1 + '</div><div class="t2">' + esc(c.dir) + '方面です</div></div><div class="t3">' + esc(c.to.name) + '<br>あと ' + (left >= 1000 ? (left / 1000).toFixed(1) + 'km' : Math.round(left) + 'm') + '</div>';
  }

  // ---------- 地図（街の中を進む近さと角度） ----------
  const CAM = { pitch:78, walk:18.4, truck:18.0, boat:17.3 };
  async function ensureMap(){
    if(MAP) return true;
    const box = $('eq-map');
    try{ if(!window.maplibregl && window.EdoLib) await EdoLib.load('maplibre'); }catch(e){}
    if(!window.maplibregl){ box.classList.add('nomap'); return false; }
    try{
      const base = app.__edoBasemapUrl ? app.__edoBasemapUrl() : 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png';
      const src = { base:{ type:'raster', tiles:[base], tileSize:256, maxzoom:18 }, route:{ type:'geojson', data:{ type:'FeatureCollection', features:[] } } };
      const lay = [{ id:'base', type:'raster', source:'base' }];
      if(app.__edoBldgTiles && (!app.buildings3dEnabled || app.buildings3dEnabled())){
        src.plateau = { type:'vector', tiles:[app.__edoBldgTiles], minzoom:10, maxzoom:16 };
        lay.push({ id:'b', type:'fill-extrusion', source:'plateau', 'source-layer':'bldg', minzoom:13, paint:{ 'fill-extrusion-color':app.__edoBldgColor ? app.__edoBldgColor() : '#64748b', 'fill-extrusion-opacity':.85, 'fill-extrusion-height':['coalesce', ['get', 'measuredHeight'], 0] } });
      }
      lay.push({ id:'r-halo', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':'#0f172a', 'line-width':12, 'line-opacity':.55 } });
      lay.push({ id:'r', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':['match', ['get', 'seg'], 'boat', '#38bdf8', '#22d3ee'], 'line-width':8, 'line-dasharray':[1.4, .8] } });
      const c = S.pos || P.nishikasaiSta;
      MAP = new maplibregl.Map({ container:box, center:[c.lng, c.lat], zoom:CAM.walk, pitch:CAM.pitch, bearing:0, maxPitch:85, attributionControl:false, fadeDuration:0, renderWorldCopies:false, style:{ version:8, sources:src, layers:lay }, pixelRatio:window.EdoQ && EdoQ.mapPR ? EdoQ.mapPR() : undefined });
      await new Promise(res => { MAP.on('load', res); setTimeout(res, 6000); });
      return true;
    }catch(e){ console.warn('[quest] map', e); MAP = null; box.classList.add('nomap'); return false; }
  }
  function paintRoute(){
    if(!MAP || !ROUTE) return;
    const f = []; let cur = null;
    ROUTE.pts.forEach(p => { if(!cur || cur.seg !== p.seg){ if(cur) cur.c.push([p.lng, p.lat]); cur = { seg:p.seg, c:[] }; f.push(cur); } cur.c.push([p.lng, p.lat]); });
    try{ MAP.getSource('route').setData({ type:'FeatureCollection', features:f.filter(x => x.c.length > 1).map(x => ({ type:'Feature', properties:{ seg:x.seg }, geometry:{ type:'LineString', coordinates:x.c } })) }); }catch(e){}
    try{ GOAL && GOAL.remove(); }catch(e){}
    NPCM.forEach(m => { try{ m.remove(); }catch(e){} }); NPCM = [];
    const c = CH[S.ch];
    const g = document.createElement('div'); g.className = 'eq-goal'; g.innerHTML = '<i>🏁</i><b>' + esc(c.to.name) + '</b>';
    GOAL = new maplibregl.Marker({ element:g, anchor:'bottom' }).setLngLat([c.to.lng, c.to.lat]).addTo(MAP);
    ROUTE.npcs.forEach(n => { const d = document.createElement('div'); d.className = 'eq-npc' + (n.done ? ' done' : ''); d.textContent = n.e; n.el = d; NPCM.push(new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([n.p.lng, n.p.lat]).addTo(MAP)); });
  }
  function paintMe(ease){
    if(!MAP || !ROUTE) return;
    const p = at(ROUTE.pts, ROUTE.cum, S.d);
    if(!ME){ const d = document.createElement('div'); d.className = 'eq-me'; ME = new maplibregl.Marker({ element:d, anchor:'center' }).setLngLat([p.lng, p.lat]).addTo(MAP); }
    const h = avatarHtml(); if(ME.__h !== h){ ME.getElement().innerHTML = h; ME.__h = h; }
    ME.setLngLat([p.lng, p.lat]);
    const z = segAt(S.d) === 'boat' ? CAM.boat : S.mode === 'truck' ? CAM.truck : CAM.walk;
    try{ MAP.easeTo({ center:[p.lng, p.lat], bearing:(headingAt(S.d) + LOOK + 360) % 360, pitch:CAM.pitch, zoom:z, duration:ease || 0, easing:t => t }); }catch(e){}
  }

  // ---------- ✜キーで進む ----------
  const speed = () => segAt(S.d) === 'boat' ? 32 : S.mode === 'truck' ? 20 : 7;   // 0.1秒あたりの m
  function holdStart(k, b){
    holdStop();
    if(blocked()) return;
    $('eq-smoke').classList.remove('show');
    if(b) b.classList.add('on');
    HOLD = { k, b, t:setInterval(() => act(k), 100) };
    act(k);
  }
  function holdStop(){
    if(!HOLD) return;
    clearInterval(HOLD.t); if(HOLD.b) HOLD.b.classList.remove('on'); HOLD = null;
    save();
  }
  function act(k){
    if(blocked()){ holdStop(); return; }
    if(k === 'left' || k === 'right'){ LOOK = Math.max(-90, Math.min(90, LOOK + (k === 'left' ? -8 : 8))); paintMe(100); return; }
    move(k === 'up' ? speed() : -speed());
  }
  // 道に沿って m だけ進む（マイナスで戻る）。途中の人・目的地で止まります
  function move(m){
    if(!ROUTE) return;
    let nd = Math.max(0, Math.min(ROUTE.total, S.d + m));
    let npc = null;
    if(m > 0){ npc = ROUTE.npcs.find(x => !x.done && x.d > S.d && x.d <= nd); if(npc) nd = npc.d; }
    if(m > 0 && LOOK) LOOK = LOOK * 0.85;   // 進むと、見回した向きは前に戻っていく
    S.d = nd; S.pos = at(ROUTE.pts, ROUTE.cum, S.d);
    paintMe(110); sign(); hud();
    if(++TICK % 10 === 0) save();
    if(npc){ holdStop(); return talk(npc); }
    if(ROUTE.total - S.d < 2){ holdStop(); return arrive(); }
  }
  async function setMode(m){
    if(BUSY) return;
    if(m === 'truck' && !S.unlocked.truck) return;
    if(m === 'boat' && !(S.unlocked.boat && CH[S.ch].boatRoute)) return;
    if(m === S.mode) return;
    const wasBoat = S.mode === 'boat';
    S.mode = m;
    if((m === 'boat') !== wasBoat && S.d < 1){ BUSY = true; await buildRoute(m === 'boat'); BUSY = false; paintRoute(); }
    hud(); paintMe(300); sign(); save();
  }

  // ---------- 会話 ----------
  function talk(n){
    const t = n.talk;
    modal('<div class="sub">通りすがりの人（' + esc(AREA_NAME[n.area]) + '）</div><div class="say"><i>' + esc(n.e) + '</i><p>「' + esc(t.s) + '」</p></div>' +
      t.c.map((c, i) => '<button type="button" class="opt" data-i="' + i + '">' + esc(c[0]) + '</button>').join('') +
      '<button type="button" class="btn sec" id="eq-skip">あとで（通りすぎる）</button>', b => {
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => {
        const c = t.c[+o.dataset.i];
        n.done = true; if(n.el) n.el.classList.add('done');
        S.recog[n.area] += c[1]; S.talked++; save(); hud();
        modal('<div class="say"><i>' + esc(n.e) + '</i><p>「' + esc(c[2]) + '」</p></div><p>' + (c[1] >= 3 ? '👍 気持ちが伝わった！' : c[1] >= 1 ? '🙂 少し伝わった' : '😶 あまり伝わらなかった') + '　認知度（' + esc(AREA_NAME[n.area]) + '）+' + c[1] + '</p><button type="button" class="btn" id="eq-ok">先へ進む</button>', bb => bb.querySelector('#eq-ok').onclick = () => { unmodal(); if(ROUTE.total - S.d < 2) arrive(); });
      });
      b.querySelector('#eq-skip').onclick = () => { n.done = true; if(n.el) n.el.classList.add('done'); unmodal(); };
    });
  }

  // ---------- 章の始まり（扉 → 地域の説明 → 書き出し → スモークの地図）・到着（続き → 横書きの謎解き） ----------
  async function intro(){
    const c = CH[S.ch];
    const unlockTruck = c.unlock === 'truck' && !S.unlocked.truck;
    if(c.unlock === 'truck') S.unlocked.truck = true;
    save(); hud();
    const first = c.camp && CH.findIndex(x => x.camp) === S.ch;
    if(c.camp && !first){ smoke(c); return; }
    await loadNovel();
    const parts = chapterParts(c);
    const key = c.camp ? '最終章' : c.no, sec = NOVEL && NOVEL[key];
    const t = sec && sec[0] ? /^(第[一二三四五六七八九十]+章|最終章)[：:]\s*(.+)$/.exec(sec[0].text) : null;
    openNovel({ title:{ no:key, title:t ? t[2] : c.title }, region:parts.region, blocks:parts.a, onEnd:() => {
      smoke(c);
      if(unlockTruck) setTimeout(() => modal('<p>🚚 <b>ヒロシの軽トラ</b>に乗れるようになりました（左下の「🚚軽トラ」で速く進めます）。</p><button type="button" class="btn" id="eq-ok">OK</button>', b => b.querySelector('#eq-ok').onclick = unmodal), 2900);
    } });
  }
  async function arrive(){
    const c = CH[S.ch], ar = areaOf(c.to);
    if(c.final) return election();
    if(c.camp){
      S.recog[ar] += 4; save(); hud();
      return modal('<div class="sub">' + esc(c.no) + '</div><h3>' + esc(c.title) + '</h3>' + c.story.map(t => '<p>' + esc(t) + '</p>').join('') + '<p>📣 演説で認知度（' + esc(AREA_NAME[ar]) + '）+4</p><button type="button" class="btn" id="eq-next">次へ</button>', b => b.querySelector('#eq-next').onclick = next);
    }
    await loadNovel();
    const q = c.quiz, parts = chapterParts(c);
    tries = 0;
    openNovel({ blocks:parts.b, tail:function quiz(box){
      hPage(box, '<div class="nh-sub">' + hText(c.no + '・謎解き') + '</div><h3>' + hText(q.q) + '</h3>', q.a.map((a, i) => ({ t:a, f:o => {
        if(i !== q.ok){ o.classList.add('ng'); tries++; return; }
        o.classList.add('ok');
        const gain = tries ? 3 : 6;
        S.recog[ar] += gain;
        if(!S.ev.includes(q.ev)) S.ev.push(q.ev);
        (c.allies || []).forEach(x => { if(!S.allies.includes(x)) S.allies.push(x); });
        if(c.unlockAfter === 'boat') S.unlocked.boat = true;
        save(); hud();
        const html = '<div class="nh-sub">' + hText(c.no + '・謎解き成功！') + '</div><p>' + hText(q.exp) + '</p>' +
          '<p>🧩 ' + hText('手がかり「**' + q.ev + '**」を手に入れた。' + AREA_NAME[ar] + 'の認知度 +' + gain) + '</p>' +
          ((c.allies || []).length ? '<p>🤝 ' + hText('仲間：**' + c.allies.join('・') + '**') + '</p>' : '') +
          (c.unlockAfter === 'boat' ? '<p>🛥️ ' + hText('親方の**船**に乗れるようになった（川のある章で使えます）。') + '</p>' : '');
        const btns = [];
        if(c.mini) btns.push({ t:c.mini.label + '（ミニゲーム）', cls:'mini', f:() => { closeNovel(); mini(c.mini.k); } });
        btns.push({ t:'次の章へ', cls:'go', f:() => { closeNovel(); next(); } });
        setTimeout(() => hPage(box, html, btns), 450);
      } })));
    } });
  }
  function mini(k){
    if(typeof app.__edoRunMiniTest !== 'function'){ alert('この版ではミニゲームを開けません'); return next(); }
    unmodal();
    const o = $('edo-quest'); o.style.display = 'none';
    try{
      app.__edoRunMiniTest(k, { practice:true, onEnd:() => { o.style.display = ''; S.recog[areaOf(CH[S.ch].to)] += 2; save(); hud(); modal('<p>🎮 ミニゲームおつかれさま！ 認知度 +2</p><button type="button" class="btn" id="eq-next">次の章へ</button>', b => b.querySelector('#eq-next').onclick = next); } });
    }catch(e){ o.style.display = ''; alert('ミニゲームを開けませんでした'); next(); }
  }
  async function next(){
    unmodal(); closeNovel();
    S.ch++; S.d = 0;
    if(S.mode === 'boat') S.mode = 'walk';
    if(CH[S.ch] && CH[S.ch].camp && S.unlocked.truck) S.mode = 'truck';
    save();
    await startChapter();
  }
  async function startChapter(keepD){
    if(S.ch >= CH.length) return election();
    BUSY = true; $('eq-sign').innerHTML = '<div class="ar">⏳</div><div><div class="t1">道を調べています…</div></div>';
    await buildRoute(S.mode === 'boat' && CH[S.ch].boatRoute);
    BUSY = false;
    if(keepD){ S.d = Math.min(keepD, ROUTE.total); ROUTE.npcs.forEach(n => { if(n.d <= S.d) n.done = true; }); S.pos = at(ROUTE.pts, ROUTE.cum, S.d); }
    paintRoute(); paintMe(0); sign(); hud(); save();
    if(!keepD) await intro();
  }

  // ---------- 区長選（開票） ----------
  function election(){
    const r = S.recog, A = S.allies.length, E = S.ev.length;
    // マツモトの固い票（業界・駅前の再開発への期待）。主人公の票は、エリアの認知度（話すほど増えるが、だんだん頭打ち）と仲間・手がかりで決まる
    const per = { north:38000, center:42000, south:36000 };
    let ak = 0, mt = 0; const rows = [];
    Object.keys(per).forEach(k => {
      const sc = 1 - Math.exp(-r[k] / 40);
      const a = 24000 + 16000 * sc + A * 250 + E * 200, m = per[k] - 3000 * sc;
      ak += a; mt += m; rows.push([AREA_NAME[k], a, m]);
    });
    const p = 1 / (1 + Math.exp(-(ak - mt) / 12000));
    const win = S.result ? S.result.win : Math.random() < p;
    S.done = true; S.result = { win, ak, mt, p:Math.round(p * 100) }; save();
    const f = n => Math.round(n / 100) * 100, me = heroName();
    modal('<div class="sub">投開票の夜</div><h3>江戸川区長選挙 開票結果</h3>' +
      '<p>当選の見込み（認知度・仲間・手がかりから）：<b>' + Math.round(p * 100) + '%</b></p><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div>' +
      rows.map(x => '<p>' + esc(x[0]) + '：' + esc(me) + ' ' + f(x[1]).toLocaleString() + '票　マツモト ' + f(x[2]).toLocaleString() + '票</p>').join('') +
      '<p style="font-size:18px"><b>' + (win ? '🎉 ' + esc(me) + ' ' + f(ak).toLocaleString() + '票 ― 当選！' : '😢 あと一歩……マツモト ' + f(mt).toLocaleString() + '票') + '</b></p>' +
      (win ? '<button type="button" class="btn" id="eq-epi">📖 最終章とエピローグを読む</button>' : '<p>街の声が、まだ届ききらなかった。もう一度、通りの人と話してみよう。</p><button type="button" class="btn" id="eq-retry">選挙戦をやり直す（北の陣から）</button>') +
      '<button type="button" class="btn sec" id="eq-reset">最初から遊ぶ</button><button type="button" class="btn sec" id="eq-close">閉じる</button>', b => {
        const ep = b.querySelector('#eq-epi'); if(ep) ep.onclick = async () => {
          await loadNovel(); unmodal();
          const fin = NOVEL['最終章'] || [], k = fin.findIndex(x => x.tag === 'h3');
          const blocks = (k > 0 ? fin.slice(k) : fin).concat(NOVEL['エピローグ'] || []);
          openNovel({ blocks:blocks.length ? blocks : [{ tag:'h2', text:'エピローグ' }, { tag:'p', text:'乾杯――江戸川区の新しい朝と、二人の新しい一歩に！' }], tail:box => hPage(box, '<div class="nh-sub">（完）</div><h3>' + hText('『水脈の記憶 ― 川が繋ぐ、七十万人の明日 ―』') + '</h3>', [{ t:'結果にもどる', f:() => { closeNovel(); election(); } }, { t:'閉じる', cls:'go', f:() => { closeNovel(); close(); } }]) });
        };
        const rt = b.querySelector('#eq-retry'); if(rt) rt.onclick = async () => { S.done = false; S.result = null; S.ch = CH.findIndex(c => c.camp); S.mode = S.unlocked.truck ? 'truck' : 'walk'; save(); unmodal(); await startChapter(); };
        b.querySelector('#eq-reset').onclick = async () => { S = fresh(); save(); unmodal(); await startChapter(); };
        b.querySelector('#eq-close').onclick = close;
      });
  }

  // ---------- 開く・閉じる ----------
  async function open(){
    if(OPEN) return; OPEN = true;
    load();
    const o = el(); o.classList.add('show'); o.style.display = '';
    document.body.classList.add('edo-quest-open');
    try{ const bg = localStorage.getItem('edogawa_quest_title_bg'); if(bg) o.style.setProperty('--eq-title-bg', bg); const fg = localStorage.getItem('edogawa_quest_title_fg'); if(fg) o.style.setProperty('--eq-title-fg', fg); }catch(e){}
    try{ app.hideTutorialHands && app.hideTutorialHands(); }catch(e){}
    hud();
    loadNovel();
    await ensureMap();
    if(S.done && S.result) return election();
    if(S.ch > 0 || S.d > 0){
      modal('<h3>江戸川クエスト（試作）</h3><p>前回の続き：' + esc((CH[S.ch] || {}).no || '') + '「' + esc((CH[S.ch] || {}).title || '') + '」</p><button type="button" class="btn" id="eq-cont">続きから</button><button type="button" class="btn sec" id="eq-new">最初から</button>', b => {
        b.querySelector('#eq-cont').onclick = async () => { unmodal(); const keep = S.d; await startChapter(Math.max(0.01, keep)); if(ROUTE.total - S.d < 2) arrive(); };
        b.querySelector('#eq-new').onclick = async () => { S = fresh(); save(); unmodal(); await startChapter(); };
      });
      return;
    }
    await startChapter();
  }
  function close(){
    holdStop(); unmodal(); closeNovel();
    const o = $('edo-quest'); if(o){ o.classList.remove('show'); o.style.display = 'none'; }
    document.body.classList.remove('edo-quest-open');
    OPEN = false; save();
  }
  app.openEdoQuest = open;

  // ---------- 検証用メニューに「江戸川クエスト」 ----------
  function addMenu(){
    const t = $('edo-dev-menu-modal'); if(!t) return;
    const box = t.querySelector('.edo-dev-box') || t;
    if(box.querySelector('#edo-dev-quest')) return;
    const ttl = box.querySelector('.edo-dev-ttl'); if(!ttl || !/検証用メニュー/.test(ttl.textContent)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edo-dev-btn'; b.id = 'edo-dev-quest';
    b.innerHTML = '🗺 江戸川クエスト（試作）<span class="sub">物語『水脈の記憶』を縦書きで読みながら、章の順番に3Dの街を歩いて進みます（検証中・本番前）</span>';
    b.onclick = () => { t.classList.remove('show'); open(); };
    const after = box.querySelector('#edo-dev-sampo') || ttl;
    after.insertAdjacentElement('afterend', b);
  }
  setInterval(addMenu, 800);
  // テスト用：adv(m) は道に沿って m 進む（途中の人・目的地で止まる）
  window.__EDOGAWA_QUEST_TEST = { open, close, state:() => S, chapters:CH, route:() => ROUTE, adv:m => move(m), setMode, arrive, election, next, talk, novel:() => NV, nvNext, loadNovel, heroName };
})();
