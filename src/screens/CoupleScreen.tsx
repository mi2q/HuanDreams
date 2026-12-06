import { Heart } from 'lucide-react';

export default function CoupleScreen() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-8 text-center animate-fade-in">
      <div className="w-20 h-20 rounded-full bg-base-800 flex items-center justify-center mb-5">
        <Heart size={36} className="text-accent" />
      </div>
      <h1 className="text-xl font-bold text-white">Couple 情侶空間</h1>
      <p className="text-gray-500 text-sm mt-2 leading-relaxed">
        這裡是預留的共同空間，未來將支援伴侶共同日記、紀念日與回憶相簿。
      </p>
      <span className="tag-pill mt-4">敬請期待</span>
    </div>
  );
}
