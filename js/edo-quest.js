/* 江戸川クエスト（試作・検証用メニューから開きます）ver1.8.6 2026-12-28
   物語『水脈の記憶』の章の順番に、3Dの街を歩いて目的地へ向かいます。
   ・サイコロで進む（徒歩／ヒロシの軽トラ🚚／親方の船🛥️）
   ・道路標識のようなナビ（この先 右方向 ◯◯方面です）
   ・通りすがりの人と話すと「認知度」（北・中央東部・南）が上がり、最後の区長選の票につながる
   ・目的地で物語・謎解き・ミニゲーム（これまでのミニゲームを練習モードで）
   ・章の順番どおりにしか進めない（ほかのエリアには行けない）
   進み具合は端末に保存（edogawa_quest_proto_v1）。 */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const KEY = 'edogawa_quest_proto_v1';
  const $ = id => document.getElementById(id);
  const W = ms => new Promise(r => setTimeout(r, window.__EQ_FAST ? 1 : ms));   // 待ち時間（テストでは短く）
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
    yu:{ name:'カラオケ酔処『ゆう』', lat:35.65702, lng:139.86179 },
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

  // ---------- 画面 ----------
  let MAP = null, ME = null, GOAL = null, NPCM = [], ROUTE = null, BUSY = false, OPEN = false, tries = 0;
  function css(){
    if($('edo-quest-css')) return;
    const st = document.createElement('style'); st.id = 'edo-quest-css';
    st.textContent = `
#edo-quest{position:fixed;inset:0;z-index:2147482000;background:#0b1530;display:none;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif}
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
.eq-hud{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 82px);display:flex;gap:6px;flex-wrap:wrap}
.eq-hud span{background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.4);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700}
.eq-hud b{color:#fde68a}
.eq-ctrl{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;gap:8px}
.eq-ctrl button{flex:1;height:60px;border-radius:16px;border:0;font-size:14px;white-space:nowrap;padding:0 4px;font-weight:900;color:#fff;background:#2563eb;box-shadow:0 4px 0 #1e40af}
.eq-ctrl button.go{flex:2;background:#f59e0b;color:#1e293b;box-shadow:0 4px 0 #b45309;font-size:18px}
.eq-ctrl button.on{background:#0ea5e9;box-shadow:0 4px 0 #0369a1;outline:3px solid #fff}
.eq-ctrl button:disabled{opacity:.4}
.eq-me{width:54px;height:54px;border-radius:50%;border:4px solid #fff;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:30px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.eq-me img{width:100%;height:100%;object-fit:cover}
.eq-goal{display:flex;flex-direction:column;align-items:center}.eq-goal i{font-style:normal;font-size:34px}.eq-goal b{background:#fff;color:#0f172a;border-radius:8px;padding:2px 8px;font-size:12px;white-space:nowrap}
.eq-npc{font-size:30px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}.eq-npc.done{opacity:.45}
.eq-md{position:absolute;inset:0;background:rgba(2,6,23,.55);display:none;align-items:flex-end;justify-content:center;padding:10px;z-index:5}
.eq-md.show{display:flex}
.eq-bx{width:100%;max-width:520px;max-height:82vh;overflow:auto;background:#fff;color:#0f172a;border-radius:18px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.eq-bx h3{margin:0 0 6px;font-size:17px}.eq-bx .sub{color:#b45309;font-size:12px;font-weight:800}
.eq-bx p{margin:8px 0;line-height:1.7;font-size:14.5px}
.eq-bx .say{display:flex;gap:10px;align-items:flex-start}.eq-bx .say i{font-style:normal;font-size:40px}
.eq-bx .opt{display:block;width:100%;text-align:left;margin-top:8px;padding:11px 12px;border-radius:12px;border:2px solid #cbd5e1;background:#f8fafc;font-size:14.5px;font-weight:700;color:#0f172a}
.eq-bx .opt.ok{border-color:#16a34a;background:#dcfce7}.eq-bx .opt.ng{border-color:#dc2626;background:#fee2e2}
.eq-bx .btn{display:block;width:100%;margin-top:12px;padding:12px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-size:15px;font-weight:900}
.eq-bx .btn.sec{background:#e2e8f0;color:#0f172a}.eq-bx .btn.mini{background:#f59e0b;color:#1e293b}
.eq-bx .bar{height:12px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin:4px 0 10px}.eq-bx .bar i{display:block;height:100%;background:#f59e0b}
.eq-dice{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:70px;font-weight:900;background:#fff;color:#dc2626;width:110px;height:110px;border-radius:22px;display:none;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.5);z-index:4}
.eq-dice.show{display:flex}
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
<div class="eq-dice" id="eq-dice"></div>
<div class="eq-hud" id="eq-hud"></div>
<div class="eq-ctrl"><button type="button" id="eq-walk">👣徒歩</button><button type="button" id="eq-truck">🚚軽トラ</button><button type="button" id="eq-boat">🛥️船</button><button type="button" class="go" id="eq-go">🎲 進む</button></div>
<div class="eq-md" id="eq-md"><div class="eq-bx" id="eq-bx"></div></div>`;
    document.body.appendChild(o);
    $('eq-x').onclick = close;
    $('eq-go').onclick = roll;
    $('eq-walk').onclick = () => setMode('walk');
    $('eq-truck').onclick = () => setMode('truck');
    $('eq-boat').onclick = () => setMode('boat');
    return o;
  }
  function modal(html, bind){
    const m = $('eq-md'), b = $('eq-bx'); b.innerHTML = html; m.classList.add('show'); b.scrollTop = 0;
    if(bind) bind(b);
  }
  const unmodal = () => $('eq-md').classList.remove('show');
  function avatarHtml(){
    let v = '🧑'; try{ const p = app.getUserProfile && app.getUserProfile(); v = (p && (p.avatarValue || p.avatar)) || v; }catch(e){}
    v = String(v);
    if(S.mode === 'truck') return '🚚';
    if(S.mode === 'boat' && ROUTE && segAt(S.d) === 'boat') return '🛥️';
    return /^(https?:|data:|blob:|\.?\/)/.test(v) ? '<img src="' + esc(v) + '" alt="">' : esc(v);
  }
  function hud(){
    const c = CH[S.ch] || CH[CH.length - 1];
    $('eq-tt').innerHTML = '<small>江戸川クエスト（試作）・' + esc(c.no) + '</small><b>' + esc(c.title) + '</b>';
    const r = S.recog;
    $('eq-hud').innerHTML = '<span>認知度 北 <b>' + r.north + '</b>・中央東部 <b>' + r.center + '</b>・南 <b>' + r.south + '</b></span><span>仲間 <b>' + S.allies.length + '</b></span><span>手がかり <b>' + S.ev.length + '</b></span><span>話した人 <b>' + S.talked + '</b></span>';
    $('eq-truck').disabled = !S.unlocked.truck;
    $('eq-boat').disabled = !(S.unlocked.boat && c.boatRoute);
    ['walk', 'truck', 'boat'].forEach(k => $('eq-' + k).classList.toggle('on', S.mode === k));
  }

  // ---------- 道順 ----------
  // ROUTE = { pts:[{lat,lng,seg}], cum:[m], total, npcs:[{d,p,e,talk,done}] }
  async function roadPath(a, b){
    try{
      if(typeof app.fetchStreetRouteOSRM === 'function'){
        const r = await Promise.race([ app.fetchStreetRouteOSRM(a, b), new Promise(res => setTimeout(() => res(null), 8000)) ]);
        if(Array.isArray(r) && r.length > 1) return r.map(p => ({ lat:+p.lat, lng:+p.lng }));
      }
    }catch(e){}
    // つながらないときは、まっすぐの線を細かく分けて
    const n = Math.max(2, Math.ceil(dist(a, b) / 60)), o = [];
    for(let i = 0; i <= n; i++) o.push(lerp(a, b, i / n));
    return o;
  }
  async function buildRoute(useBoat){
    const c = CH[S.ch], from = S.pos || (S.ch === 0 ? P.nishikasaiSta : CH[S.ch - 1].to);
    let pts = [];
    if(useBoat && c.boatRoute){
      const bw = c.boatRoute, first = bw[0], last = bw[bw.length - 1];
      (await roadPath(from, first)).forEach(p => pts.push(Object.assign(p, { seg:'walk' })));
      bw.forEach(p => pts.push({ lat:p.lat, lng:p.lng, seg:'boat' }));
      (await roadPath(last, c.to)).forEach(p => pts.push(Object.assign(p, { seg:'walk' })));
    } else {
      (await roadPath(from, c.to)).forEach(p => pts.push(Object.assign(p, { seg:S.mode === 'truck' ? 'truck' : 'walk' })));
    }
    const cum = [0]; for(let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    const total = cum[cum.length - 1] || 1;
    // 通りの人：道のりに沿って（船の上には出しません）
    const npcs = [], n = c.camp ? 7 : Math.min(6, Math.max(2, Math.round(total / 450)));
    for(let i = 1; i <= n; i++){
      const d = total * i / (n + 1); const p = at(pts, cum, d);
      if(p.seg === 'boat') continue;
      const ar = areaOf(p), pool = TALK.any.concat(TALK[ar] || []);
      npcs.push({ d, p:{ lat:p.lat + 0.00008, lng:p.lng + 0.00008 }, e:PEOPLE[(S.ch * 7 + i * 3) % PEOPLE.length], talk:pool[(S.ch * 5 + i) % pool.length], area:ar, done:false });
    }
    ROUTE = { pts, cum, total, npcs };
    S.d = 0; S.pos = { lat:from.lat, lng:from.lng };
    save();
  }
  function at(pts, cum, d){
    if(d <= 0) return Object.assign({}, pts[0]);
    for(let i = 1; i < pts.length; i++){
      if(cum[i] >= d){ const t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); const q = lerp(pts[i - 1], pts[i], t); q.seg = pts[i].seg; q.i = i; return q; }
    }
    const l = pts[pts.length - 1]; return Object.assign({ i:pts.length - 1 }, l);
  }
  const segAt = d => ROUTE ? (at(ROUTE.pts, ROUTE.cum, d).seg || 'walk') : 'walk';
  function headingAt(d){ const a = at(ROUTE.pts, ROUTE.cum, d), b = at(ROUTE.pts, ROUTE.cum, Math.min(ROUTE.total, d + 25)); return dist(a, b) < 1 ? 0 : bearing(a, b); }

  // ---------- 標識 ----------
  function sign(){
    if(!ROUTE) return;
    const c = CH[S.ch], left = Math.max(0, ROUTE.total - S.d);
    const h0 = headingAt(S.d);
    let turn = null, tdist = 0;
    for(let d = S.d + 20; d < Math.min(ROUTE.total, S.d + 300); d += 15){
      let df = ((headingAt(d) - h0 + 540) % 360) - 180;
      if(Math.abs(df) > 35){ turn = df > 0 ? 'right' : 'left'; tdist = d - S.d; break; }
    }
    const seg = segAt(S.d);
    const ar = left < 40 ? '🏁' : seg === 'boat' ? '🛥️' : turn === 'right' ? '➡️' : turn === 'left' ? '⬅️' : '⬆️';
    const t1 = left < 40 ? 'まもなく目的地です' : seg === 'boat' ? 'この先 川を進みます' : turn ? 'この先 ' + Math.round(tdist / 10) * 10 + 'm ' + (turn === 'right' ? '右方向' : '左方向') : 'しばらく直進';
    $('eq-sign').innerHTML = '<div class="ar">' + ar + '</div><div><div class="t1">' + t1 + '</div><div class="t2">' + esc(c.dir) + '方面です</div></div><div class="t3">' + esc(c.to.name) + '<br>あと ' + (left >= 1000 ? (left / 1000).toFixed(1) + 'km' : Math.round(left) + 'm') + '</div>';
  }

  // ---------- 地図 ----------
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
      lay.push({ id:'r-halo', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':'#0f172a', 'line-width':12, 'line-opacity':.6 } });
      lay.push({ id:'r', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':['match', ['get', 'seg'], 'boat', '#38bdf8', '#22d3ee'], 'line-width':7, 'line-dasharray':[1.4, .8] } });
      const c = S.pos || P.nishikasaiSta;
      MAP = new maplibregl.Map({ container:box, center:[c.lng, c.lat], zoom:17.2, pitch:62, bearing:0, maxPitch:85, attributionControl:false, fadeDuration:0, renderWorldCopies:false, style:{ version:8, sources:src, layers:lay }, pixelRatio:window.EdoQ && EdoQ.mapPR ? EdoQ.mapPR() : undefined });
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
    ME.getElement().innerHTML = avatarHtml();
    ME.setLngLat([p.lng, p.lat]);
    try{ MAP.easeTo({ center:[p.lng, p.lat], bearing:headingAt(S.d), pitch:62, zoom:S.mode === 'truck' || segAt(S.d) === 'boat' ? 16.4 : 17.2, duration:ease || 0 }); }catch(e){}
  }

  // ---------- 進む ----------
  function stepM(){
    const seg = segAt(S.d), base = Math.max(25, ROUTE.total / 42);
    return seg === 'boat' ? base * 3 : S.mode === 'truck' ? base * 2.5 : base;
  }
  async function setMode(m){
    if(BUSY) return;
    if(m === 'truck' && !S.unlocked.truck) return;
    if(m === 'boat' && !(S.unlocked.boat && CH[S.ch].boatRoute)) return;
    if(m === S.mode) return;
    const rebuild = (m === 'boat') !== (S.mode === 'boat');
    S.mode = m;
    if(rebuild && S.d < 1){ BUSY = true; await buildRoute(m === 'boat'); BUSY = false; paintRoute(); }
    hud(); paintMe(300); sign(); save();
  }
  async function roll(){
    if(BUSY || !ROUTE) return;
    BUSY = true; $('eq-go').disabled = true;
    const n = 1 + Math.floor(Math.random() * 6), dc = $('eq-dice');
    dc.textContent = '⚀⚁⚂⚃⚄⚅'[n - 1]; dc.classList.add('show');
    await W(700); dc.classList.remove('show');
    let goal = Math.min(ROUTE.total, S.d + n * stepM());
    // 途中に、まだ話していない人がいたら、そこで止まる
    const npc = ROUTE.npcs.find(x => !x.done && x.d > S.d && x.d <= goal);
    if(npc) goal = npc.d;
    const from = S.d, frames = 18;
    for(let i = 1; i <= frames; i++){ S.d = from + (goal - from) * i / frames; paintMe(window.__EQ_FAST ? 0 : 90); sign(); await W(90); }
    S.pos = at(ROUTE.pts, ROUTE.cum, S.d); save();
    BUSY = false; $('eq-go').disabled = false; hud();
    if(npc) return talk(npc);
    if(ROUTE.total - S.d < 3) return arrive();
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
        modal('<div class="say"><i>' + esc(n.e) + '</i><p>「' + esc(c[2]) + '」</p></div><p>' + (c[1] >= 3 ? '👍 気持ちが伝わった！' : c[1] >= 1 ? '🙂 少し伝わった' : '😶 あまり伝わらなかった') + '　認知度（' + esc(AREA_NAME[n.area]) + '）+' + c[1] + '</p><button type="button" class="btn" id="eq-ok">先へ進む</button>', bb => bb.querySelector('#eq-ok').onclick = () => { unmodal(); if(ROUTE.total - S.d < 3) arrive(); });
      });
      b.querySelector('#eq-skip').onclick = () => { n.done = true; if(n.el) n.el.classList.add('done'); unmodal(); };
    });
  }

  // ---------- 章の始まり・到着 ----------
  function intro(){
    const c = CH[S.ch];
    const unlock = c.unlock === 'truck' && !S.unlocked.truck ? '<p>🚚 <b>ヒロシの軽トラ</b>に乗れるようになりました（速く進めます）。</p>' : '';
    if(c.unlock === 'truck') S.unlocked.truck = true;
    save(); hud();
    modal('<div class="sub">' + esc(c.no) + '</div><h3>' + esc(c.title) + '</h3><p>' + esc(c.intro) + '</p>' + unlock +
      '<p style="font-size:12.5px;color:#475569">🎲「進む」で目的地へ。途中の人と話すと、そのエリアの認知度が上がります。ほかのエリアへは、章の順番どおりにしか行けません。</p><button type="button" class="btn" id="eq-ok">出発する</button>', b => b.querySelector('#eq-ok').onclick = unmodal);
  }
  function arrive(){
    const c = CH[S.ch], ar = areaOf(c.to);
    const story = c.story.map(t => '<p>' + esc(t) + '</p>').join('');
    if(c.final) return election();
    if(c.camp){
      S.recog[ar] += 4; save();
      return modal('<div class="sub">' + esc(c.no) + '</div><h3>' + esc(c.title) + '</h3>' + story + '<p>📣 演説で認知度（' + esc(AREA_NAME[ar]) + '）+4</p><button type="button" class="btn" id="eq-next">次へ</button>', b => b.querySelector('#eq-next').onclick = next);
    }
    const q = c.quiz;
    modal('<div class="sub">' + esc(c.no) + '・到着：' + esc(c.to.name) + '</div><h3>' + esc(c.title) + '</h3>' + story +
      '<hr><p><b>🔍 謎解き</b>　' + esc(q.q) + '</p>' + q.a.map((a, i) => '<button type="button" class="opt" data-i="' + i + '">' + esc(a) + '</button>').join(''), b => {
      tries = 0;
      b.querySelectorAll('.opt').forEach(o => o.onclick = () => {
        const i = +o.dataset.i;
        if(i !== q.ok){ o.classList.add('ng'); tries++; return; }
        o.classList.add('ok');
        const gain = tries ? 3 : 6;
        S.recog[ar] += gain;
        if(!S.ev.includes(q.ev)) S.ev.push(q.ev);
        (c.allies || []).forEach(a => { if(!S.allies.includes(a)) S.allies.push(a); });
        if(c.unlockAfter === 'boat') S.unlocked.boat = true;
        save(); hud();
        setTimeout(() => modal('<div class="sub">謎解き成功！</div><p>' + esc(q.exp) + '</p><p>🧩 手がかり「' + esc(q.ev) + '」を手に入れた　認知度（' + esc(AREA_NAME[ar]) + '）+' + gain + '</p>' +
          ((c.allies || []).length ? '<p>🤝 仲間：' + esc(c.allies.join('・')) + '</p>' : '') +
          (c.unlockAfter === 'boat' ? '<p>🛥️ <b>親方の船</b>に乗れるようになりました（川のある章で使えます）。</p>' : '') +
          (c.mini ? '<button type="button" class="btn mini" id="eq-mini">' + esc(c.mini.label) + '（練習）</button>' : '') +
          '<button type="button" class="btn" id="eq-next">次の章へ</button>', bb => {
            const m = bb.querySelector('#eq-mini'); if(m) m.onclick = () => mini(c.mini.k);
            bb.querySelector('#eq-next').onclick = next;
          }), 500);
      });
    });
  }
  function mini(k){
    if(typeof app.__edoRunMiniTest !== 'function'){ alert('この版ではミニゲームを開けません'); return; }
    unmodal();
    const o = $('edo-quest'); o.style.display = 'none';
    try{
      app.__edoRunMiniTest(k, { practice:true, onEnd:() => { o.style.display = ''; S.recog[areaOf(CH[S.ch].to)] += 2; save(); hud(); modal('<p>🎮 ミニゲームおつかれさま！ 認知度 +2</p><button type="button" class="btn" id="eq-next">次の章へ</button>', b => b.querySelector('#eq-next').onclick = next); } });
    }catch(e){ o.style.display = ''; alert('ミニゲームを開けませんでした'); }
  }
  async function next(){
    unmodal();
    S.pos = { lat:CH[S.ch].to.lat, lng:CH[S.ch].to.lng };
    S.ch++; S.d = 0;
    if(S.mode === 'boat') S.mode = 'walk';
    if(CH[S.ch] && CH[S.ch].camp && S.unlocked.truck) S.mode = 'truck';
    save();
    await startChapter();
  }
  async function startChapter(){
    if(S.ch >= CH.length){ return election(); }
    BUSY = true; $('eq-sign').innerHTML = '<div class="ar">⏳</div><div><div class="t1">道を調べています…</div></div>';
    await buildRoute(S.mode === 'boat' && CH[S.ch].boatRoute);
    BUSY = false;
    paintRoute(); paintMe(0); sign(); hud();
    intro();
  }

  // ---------- 区長選（開票） ----------
  function election(){
    const r = S.recog, A = S.allies.length, E = S.ev.length;
    // マツモトの固い票（業界・駅前の再開発への期待）。アキラの票は、エリアの認知度（話すほど増えるが、だんだん頭打ち）と仲間・手がかりで決まる
    const per = { north:38000, center:42000, south:36000 };
    let ak = 0, mt = 0; const rows = [];
    Object.keys(per).forEach(k => {
      const sc = 1 - Math.exp(-r[k] / 40);
      const a = 24000 + 16000 * sc + A * 250 + E * 200, m = per[k] - 3000 * sc;
      ak += a; mt += m; rows.push([AREA_NAME[k], a, m]);
    });
    const p = 1 / (1 + Math.exp(-(ak - mt) / 12000));
    const win = Math.random() < p;
    S.done = true; S.result = { win, ak, mt, p:Math.round(p * 100) }; save();
    const f = n => Math.round(n / 100) * 100;
    modal('<div class="sub">投開票の夜</div><h3>江戸川区長選挙 開票結果</h3>' +
      '<p>当選の見込み（認知度・仲間・手がかりから）：<b>' + Math.round(p * 100) + '%</b></p><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div>' +
      rows.map(x => '<p>' + esc(x[0]) + '：アキラ ' + f(x[1]).toLocaleString() + '票　マツモト ' + f(x[2]).toLocaleString() + '票</p>').join('') +
      '<p style="font-size:18px"><b>' + (win ? '🎉 アキラ ' + f(ak).toLocaleString() + '票 ― 当選！' : '😢 あと一歩……マツモト ' + f(mt).toLocaleString() + '票') + '</b></p>' +
      (win ? '<p>ミツキ「ほら、約束の鹿骨の春の花よ！」　カリーム「今夜はみんなに小松菜ナンを振る舞うよ！」</p><p>エピローグ：『ゆう』でカリームがハートの小松菜ナンを差し出す。アーシャ「……はい」。乾杯――江戸川区の新しい朝と、二人の新しい一歩に！</p>'
           : '<p>街の声が、まだ届ききらなかった。もう一度、通りの人と話してみよう（選挙戦をやり直せます）。</p>') +
      (win ? '' : '<button type="button" class="btn" id="eq-retry">選挙戦をやり直す（北の陣から）</button>') +
      '<button type="button" class="btn sec" id="eq-reset">最初から遊ぶ</button><button type="button" class="btn sec" id="eq-close">閉じる</button>', b => {
        const rt = b.querySelector('#eq-retry'); if(rt) rt.onclick = async () => { S.done = false; S.result = null; S.ch = CH.findIndex(c => c.camp); S.pos = { lat:P.hq.lat, lng:P.hq.lng }; S.mode = 'truck'; save(); unmodal(); await startChapter(); };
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
    try{ app.hideTutorialHands && app.hideTutorialHands(); }catch(e){}
    hud();
    await ensureMap();
    if(S.done && S.result) return election();
    if(S.ch > 0 || S.d > 0){
      modal('<h3>江戸川クエスト（試作）</h3><p>前回の続き：' + esc((CH[S.ch] || {}).no || '') + '「' + esc((CH[S.ch] || {}).title || '') + '」</p><button type="button" class="btn" id="eq-cont">続きから</button><button type="button" class="btn sec" id="eq-new">最初から</button>', b => {
        b.querySelector('#eq-cont').onclick = async () => { unmodal(); const keep = S.d; await startChapterKeep(keep); };
        b.querySelector('#eq-new').onclick = async () => { S = fresh(); save(); unmodal(); await startChapter(); };
      });
      return;
    }
    await startChapter();
  }
  async function startChapterKeep(keepD){
    const pos = S.pos;
    S.pos = S.ch === 0 ? P.nishikasaiSta : { lat:CH[S.ch - 1].to.lat, lng:CH[S.ch - 1].to.lng };
    BUSY = true; await buildRoute(S.mode === 'boat' && CH[S.ch].boatRoute); BUSY = false;
    S.d = Math.min(keepD || 0, ROUTE.total); S.pos = pos || S.pos;
    ROUTE.npcs.forEach(n => { if(n.d <= S.d) n.done = true; });
    paintRoute(); paintMe(0); sign(); hud(); save();
  }
  function close(){
    unmodal();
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
    b.innerHTML = '🗺 江戸川クエスト（試作）<span class="sub">物語『水脈の記憶』の章の順番に、3Dの街を歩いて進みます（検証中・本番前）</span>';
    b.onclick = () => { t.classList.remove('show'); open(); };
    const after = box.querySelector('#edo-dev-sampo') || ttl;
    after.insertAdjacentElement('afterend', b);
  }
  setInterval(addMenu, 800);
  window.__EDOGAWA_QUEST_TEST = { open, close, state:() => S, chapters:CH, route:() => ROUTE, roll, setMode, arrive, election, next, talk };
})();
