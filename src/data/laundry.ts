import { LaundryItem } from "../types";

export const LAUNDRY_ITEMS: LaundryItem[] = [
  {
    id: "tshirt",
    name: "普通のTシャツ",
    emoji: "👕",
    color: "#3b82f6", // Blue
    weight: 1.0,
    drag: 0.1,
    bounce: 0.3,
    friction: 0.7,
    description: "最もスタンダードな洗濯物。空気抵抗、重さともに平均的で、初心者からプロまで愛用される安定の一品。",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 80 },
      { name: "重さ慣性 (Inertia)", value: 50 },
      { name: "風の影響 (Wind Sensitivity)", value: 50 },
      { name: "跳ねやすさ (Bounce)", value: 40 }
    ]
  },
  {
    id: "jeans",
    name: "激重・濡れたジーパン",
    emoji: "👖",
    color: "#1d4ed8", // Dark Blue
    weight: 2.5,
    drag: 0.15,
    bounce: 0.1,
    friction: 0.9,
    description: "水分をたっぷり吸い込んだ激重ジーンズ。回すには強靭なパワーが必要だが、一度放たれれば向かい風をもろともせず突き進む！",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 20 },
      { name: "重さ慣性 (Inertia)", value: 95 },
      { name: "風の影響 (Wind Sensitivity)", value: 15 },
      { name: "跳ねやすさ (Bounce)", value: 10 }
    ]
  },
  {
    id: "futon",
    name: "巨大羽毛布団",
    emoji: "🛌",
    color: "#f59e0b", // Yellow/Orange
    weight: 3.5,
    drag: 0.45,
    bounce: 0.2,
    friction: 0.95,
    description: "圧倒的質量と面積。振り回すのは困難を極め、単体では風に押し戻されるが、最強の追い風に乗ったときの飛距離は間違いなく宇宙級！",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 10 },
      { name: "重さ慣性 (Inertia)", value: 100 },
      { name: "風の影響 (Wind Sensitivity)", value: 95 },
      { name: "跳ねやすさ (Bounce)", value: 20 }
    ]
  },
  {
    id: "socks",
    name: "片方だけの靴下",
    emoji: "🧦",
    color: "#ef4444", // Red
    weight: 0.2,
    drag: 0.04,
    bounce: 0.75,
    friction: 0.3,
    description: "なぜか毎回片方だけ無くなる魔法の靴下。超軽量のため超高速回転チャージが可能！ただし、無風・向かい風では途中で完全に失速する。",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 100 },
      { name: "重さ慣性 (Inertia)", value: 15 },
      { name: "風の影響 (Wind Sensitivity)", value: 70 },
      { name: "跳ねやすさ (Bounce)", value: 90 }
    ]
  },
  {
    id: "pants",
    name: "勝負のヒョウ柄パンツ",
    emoji: "🩲",
    color: "#ec4899", // Pink
    weight: 0.4,
    drag: 0.07,
    bounce: 0.5,
    friction: 0.4,
    description: "ここ一番の勝負所で穿くはずだった勝負下着。ひらひらと空中を舞い、風気流をキャッチしてフワフワと滞空時間を驚異的に伸ばす特性がある。",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 90 },
      { name: "重さ慣性 (Inertia)", value: 30 },
      { name: "風の影響 (Wind Sensitivity)", value: 85 },
      { name: "跳ねやすさ (Bounce)", value: 60 }
    ]
  },
  {
    id: "teddy",
    name: "中身の詰まったクマのぬいぐるみ",
    emoji: "🧸",
    color: "#8b5cf6", // Purple
    weight: 1.6,
    drag: 0.22,
    bounce: 0.9,
    friction: 0.5,
    description: "妹の部屋から借りてきた（許可未取得）クマのぬいぐるみ。抜群の弾力性を誇り、地面に接地したあとにドッスンバッスンと驚異のバウンドを見せる！",
    strengthList: [
      { name: "回しやすさ (Swing)", value: 50 },
      { name: "重さ慣性 (Inertia)", value: 70 },
      { name: "風の影響 (Wind Sensitivity)", value: 40 },
      { name: "跳ねやすさ (Bounce)", value: 100 }
    ]
  }
];

export function getLandingZone(distance: number): { zone: string; desc: string; detail: string } {
  if (distance < 5) {
    return {
      zone: "足元 (Underfoot)",
      desc: "自分の足元にベチャ。泥だらけだ...",
      detail: "えっ、投げました？ほぼ自由落下です。靴を洗った方がよさそうです。"
    };
  } else if (distance < 30) {
    return {
      zone: "自分の家の庭 (My Garden)",
      desc: "実家の庭の芝生にナイスイン。",
      detail: "いつもの物干し竿の近くです。安全安心ですが、グランプリ的には不本意な記録でしょう。"
    };
  } else if (distance < 80) {
    return {
      zone: "お隣さんのベランダ (Neighbor's Balcony)",
      desc: "お隣の田中さんのベランダに不法侵入！",
      detail: "田中さんが干していたお布団にフワッと合流。後でこっそり謝りに行きましょう。"
    };
  } else if (distance < 180) {
    return {
      zone: "通学路の電線 (School Route Power Lines)",
      desc: "電線に見事に引っかかり、街行く人々の注目を集める。",
      detail: "まるでアートのようにバランスをとっています。電力会社（またはお母さん）からの電話が鳴るのも時間の問題です。"
    };
  } else if (distance < 350) {
    return {
      zone: "地元の公園の噴水 (Local Park Fountain)",
      desc: "公園のマイナスイオン溢れる噴水にダイブ！再洗浄が完了しました。",
      detail: "子供たちが大喜びでクマをもみくちゃにしています。水浸しですが、驚異の飛距離を見せつけました！"
    };
  } else if (distance < 700) {
    return {
      zone: "駅前のビルの看板 (Station Billboard)",
      desc: "駅前パチンコ店の液晶看板にペタッと吸着！",
      detail: "通勤ラッシュ中の数千人の乗客に、あなたの勝負パンツ（または布団）が大々的に広告されました。もうこの街にはいられません。"
    };
  } else if (distance < 1500) {
    return {
      zone: "地元の名峰の頂上 (Local Mountain Peak)",
      desc: "地元の山頂に建つ展望台のアンテナにゴールバック！",
      detail: "登山客たちが「未知の未確認生命体」として写真を撮っています。強風をフル活用した見事な一投！"
    };
  } else if (distance < 4000) {
    return {
      zone: "成層圏 (Stratosphere)",
      desc: "気球を追い抜き、青い地球を見下ろしながら漂う洗濯物。",
      detail: "凍てつく寒さと紫外線に包まれながら、あなたのTシャツは美しく輝いています。乾くどころか凍っていますが快挙です。"
    };
  } else {
    return {
      zone: "宇宙ステーション (ISS / Outer Space)",
      desc: "大気圏を突破し、国際宇宙ステーションにドッキング！",
      detail: "宇宙飛行士が窓の外を見つめながら「…なぜ、そこにパンツが？」と不思議な顔をしています。無重力の世界へようこそ！伝説のレジェンドです。"
    };
  }
}
