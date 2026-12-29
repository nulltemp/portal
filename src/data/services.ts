// トップの Service 欄・Game 欄と「このサイトについて」（/about/）で共有するデータ。
// kind が "game" のものは、サービスとは分けてゲームとして並べる（#6）。
// ライフゲームは、遊ぶものではなくシミュレーターなのでサービスに入れる（#29）。
// id はブログの記事の service（関連するサービス）で使う。
export type ServiceKind = "service" | "game";

export interface Service {
  id: string;
  kind: ServiceKind;
  title: string;
  url: string;
  description: string;
}

const services: Service[] = [
  {
    id: "coin-catching-game",
    kind: "game",
    title: "コインキャッチゲーム",
    url: "https://coin-catching-game.nulltemp.com/",
    description:
      "矢印キーやタッチでプレイヤーを操作し、上から降ってくるコインをキャッチしてスコアを競う、Phaser製のシンプルなアクションゲームです。"
  },
  {
    id: "life-game",
    kind: "service",
    title: "ライフゲーム",
    url: "https://life-game-vue.nulltemp.com/",
    description:
      "Conwayのライフゲーム（セルオートマトン）をVue 3 + Vuetifyで実装したシミュレーターです。セルを描いたり、グライダー銃などのパターンを置いたりして動きを観察でき、端をつなげた盤面や、盤面を共有するリンクにも対応しています。"
  },
  {
    id: "dev-tools",
    kind: "service",
    title: "デベロッパーツール",
    url: "https://dev-tools.nulltemp.com/",
    description:
      "JSON整形、JWTデコーダー、Base64・URLエンコード、UUID生成、ハッシュ生成、テキスト差分など、開発時に役立つツールをまとめたNext.js製のWebアプリです。"
  },
  {
    id: "jinro",
    kind: "game",
    title: "だまって人狼",
    url: "https://jinro.nulltemp.com/",
    description:
      "自由入力のチャットを使わず、ボタンで選ぶ「定型宣言」（CO・占い結果の報告など）だけで遊ぶ、ブラウザ向けのオンライン人狼ゲームです。日本語・英語・中国語（簡体字）で遊べます。"
  },
  {
    id: "proc-quest",
    kind: "game",
    title: "proc-quest",
    url: "https://proc-quest.nulltemp.com/",
    description:
      "遊ぶたびに自動生成されるグラフ状のマップを進み、戦闘・町・ダンジョン・選択肢のあるイベントを経てボスを倒す、コマンド選択式のブラウザRPGです。英語と日本語で遊べます。"
  },
  {
    id: "itineos",
    kind: "service",
    title: "Itineos",
    url: "https://itineos.nulltemp.com/",
    description:
      "行きたい場所と移動手段から、Googleマップで開ける観光ルートを作るWebアプリです。気分を入力すると、AIがおすすめのスポットも提案します。日本語・英語・中国語（簡体字・繁体字）で使えます。"
  }
];

export default services;

export const servicesOf = (kind: ServiceKind) =>
  services.filter(service => service.kind === kind);
