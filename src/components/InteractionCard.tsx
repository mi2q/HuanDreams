import { Bike, Gift, Banknote, Image as ImageIcon } from 'lucide-react';

export type InteractionKind = 'food' | 'gift' | 'transfer' | 'image';

export interface InteractionPayload {
  kind: InteractionKind;
  title: string;
  detail: string;
  imageUrl?: string;
}

const META: Record<InteractionKind, { icon: typeof Gift; color: string; label: string }> = {
  food: { icon: Bike, color: 'text-amber-400', label: '外送訂單' },
  gift: { icon: Gift, color: 'text-accent-light', label: '禮物' },
  transfer: { icon: Banknote, color: 'text-emerald-400', label: '轉帳' },
  image: { icon: ImageIcon, color: 'text-sky-400', label: '圖片' },
};

export function interactionEventText(p: InteractionPayload): string {
  switch (p.kind) {
    case 'food':
      return `（玩家點了外賣：${p.detail}，外送員即將送達，請以角色的方式驚喜回應這個事件。）`;
    case 'gift':
      return `（玩家送了你一份禮物：${p.detail}，請以角色的方式驚喜回應這個事件。）`;
    case 'transfer':
      return `（玩家轉帳給你 ${p.title}，備註：「${p.detail}」，請以角色的方式驚喜回應這個事件。）`;
    case 'image':
      return `（玩家傳了一張圖片給你：${p.detail}，請以角色的方式回應圖片內容。）`;
  }
}

export default function InteractionCard({ payload }: { payload: InteractionPayload }) {
  const meta = META[payload.kind];
  const Icon = meta.icon;

  if (payload.kind === 'image') {
    return (
      <div className="max-w-[240px] rounded-2xl overflow-hidden border border-base-600 bg-base-800">
        {payload.imageUrl && (
          <img src={payload.imageUrl} alt={payload.detail} className="w-full object-cover" />
        )}
        <p className="px-3 py-2 text-xs text-gray-300">{payload.detail}</p>
      </div>
    );
  }

  return (
    <div className="max-w-[260px] w-full rounded-2xl border border-base-600 bg-base-800 overflow-hidden">
      <div className="flex items-center gap-2 px-3.5 py-2.5 bg-base-700/60">
        <Icon size={16} className={meta.color} />
        <span className="text-[11px] text-gray-400">{meta.label}</span>
      </div>
      <div className="px-3.5 py-3">
        <p className="text-sm text-white font-medium">{payload.title}</p>
        {payload.kind === 'transfer' && (
          <p className="text-[11px] text-gray-500 mt-0.5">備註：{payload.detail}</p>
        )}
        {payload.kind === 'gift' && (
          <p className="text-[11px] text-gray-500 mt-0.5">來自 {payload.detail}</p>
        )}
        {payload.kind === 'food' && (
          <p className="text-[11px] text-gray-500 mt-0.5">外送進行中…</p>
        )}
      </div>
      <div className="px-3.5 py-2 bg-base-900/60">
        <p className="text-[10px] text-gray-500">幻幻互動卡片</p>
      </div>
    </div>
  );
}
