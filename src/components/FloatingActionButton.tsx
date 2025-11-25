import { Plus } from 'lucide-react';

interface FloatingActionButtonProps {
  onClick: () => void;
}

export default function FloatingActionButton({ onClick }: FloatingActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className="
        fixed bottom-6 right-6 z-40
        w-14 h-14 sm:w-16 sm:h-16
        bg-blue-600 hover:bg-blue-700
        text-white
        rounded-full shadow-lg
        flex items-center justify-center
        transition-all duration-200
        hover:scale-110 hover:rotate-90
        focus:outline-none focus:ring-4 focus:ring-blue-500/50
        active:scale-95
      "
      aria-label="Neue Transaktion hinzufügen (Strg+N)"
      title="Neue Transaktion (Strg+N)"
    >
      <Plus className="w-7 h-7 sm:w-8 sm:h-8" />
    </button>
  );
}
