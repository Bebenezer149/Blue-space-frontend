import { LayoutGrid, List } from "lucide-react";

const OPTIONS = [
  { value: "list", label: "List", icon: List },
  { value: "grid", label: "Grid", icon: LayoutGrid },
];

function ViewToggle({ view, onChange, className = "" }) {
  return (
    <div className={`inline-flex h-10 shrink-0 rounded-xl border border-gray-200 bg-gray-50 p-1 ${className}`} role="group" aria-label="Layout">
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = view === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            aria-label={`${option.label} view`}
            title={`${option.label} view`}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition sm:flex-none ${
              active ? "bg-white text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Icon size={16} />
            <span className="sm:hidden">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default ViewToggle;
