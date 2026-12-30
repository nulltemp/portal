// トップの「つくったもの」・記事の「関連するサービス」・「このサイトについて」（/about/）で共有するデータ。トップにはこの順に並ぶ。
// 1 つ足すときは、絵（src/assets/services/{id}.svg、420×250）も足す。background と color は、絵の地とその上の文字の色。
// kind が "game" のものは、サービスとは分けてゲームと示す（#6）。
// ライフゲームは、遊ぶものではなくシミュレーターなのでサービスに入れる（#29）。
// id はブログの記事の service（関連するサービス）で使う。
export type ServiceKind = "service" | "game";

export interface Service {
  id: string;
  kind: ServiceKind;
  title: string;
  url: string;
  summary: string;
  background: string;
  color: string;
  description: string;
}

const services: Service[] = [
  {
    id: "itineos",
    kind: "service",
    title: "Itineos",
    url: "https://itineos.nulltemp.com/",
    summary: "行きたい場所から、観光ルートを作る",
    background: "#8fd3ee",
    color: "#10243a",
    description:
      "行きたい場所と移動手段から、Googleマップで開ける観光ルートを作るWebアプリです。気分を入力すると、AIがおすすめのスポットも提案します。日本語・英語・中国語（簡体字・繁体字）で使えます。"
  },
  {
    id: "jinro",
    kind: "game",
    title: "だまって人狼",
    url: "https://jinro.nulltemp.com/",
    summary: "チャットなし、ボタンの宣言だけで遊ぶ",
    background: "#2a2350",
    color: "#fff",
    description:
      "自由入力のチャットを使わず、ボタンで選ぶ「定型宣言」（CO・占い結果の報告など）だけで遊ぶ、ブラウザ向けのオンライン人狼ゲームです。日本語・英語・中国語（簡体字）で遊べます。"
  },
  {
    id: "proc-quest",
    kind: "game",
    title: "proc-quest",
    url: "https://proc-quest.nulltemp.com/",
    summary: "毎回地図が変わる、コマンド選択式RPG",
    background: "#eb9f16",
    color: "#2b1b02",
    description:
      "遊ぶたびに自動生成されるグラフ状のマップを進み、戦闘・町・ダンジョン・選択肢のあるイベントを経てボスを倒す、コマンド選択式のブラウザRPGです。英語と日本語で遊べます。"
  },
  {
    id: "coin-catching-game",
    kind: "game",
    title: "コインキャッチゲーム",
    url: "https://coin-catching-game.nulltemp.com/",
    summary: "降ってくるコインを受け止める",
    background: "#101014",
    color: "#fff",
    description:
      "矢印キーやタッチでプレイヤーを操作し、上から降ってくるコインをキャッチしてスコアを競う、Phaser製のシンプルなアクションゲームです。"
  },
  {
    id: "life-game",
    kind: "service",
    title: "ライフゲーム",
    url: "https://life-game-vue.nulltemp.com/",
    summary: "セルを置いて、増えて動く様子を眺める",
    background: "#8fddb0",
    color: "#0b2e20",
    description:
      "Conwayのライフゲーム（セルオートマトン）をVue 3 + Vuetifyで実装したシミュレーターです。セルを描いたり、グライダー銃などのパターンを置いたりして動きを観察でき、端をつなげた盤面や、盤面を共有するリンクにも対応しています。"
  },
  {
    id: "dev-tools",
    kind: "service",
    title: "デベロッパーツール",
    url: "https://dev-tools.nulltemp.com/",
    summary: "JSON整形やハッシュ生成などをまとめて",
    background: "#1f5fd0",
    color: "#fff",
    description:
      "JSON整形、JWTデコーダー、Base64・URLエンコード、UUID生成、ハッシュ生成、テキスト差分など、開発時に役立つツールをまとめたNext.js製のWebアプリです。"
  }
];

export default services;

export const servicesOf = (kind: ServiceKind) =>
  services.filter(service => service.kind === kind);
