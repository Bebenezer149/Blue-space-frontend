import { cn } from "@/lib/utils";

// Aceternity UI Bento Grid primitives, kept intentionally unopinionated for Blue Space colors.
export function BentoGrid({ className, children }) {
  return <div className={cn("mx-auto grid max-w-7xl grid-cols-1 gap-4 md:auto-rows-[18rem] md:grid-cols-3", className)}>{children}</div>;
}

export function BentoGridItem({ className, title, description, header, icon }) {
  return (
    <article className={cn("group/bento row-span-1 flex flex-col justify-between gap-4 rounded-3xl border border-gray-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5 sm:p-6", className)}>
      {header}
      <div className="transition-transform duration-300 group-hover/bento:translate-x-1">
        {icon}
        <h3 className="mb-2 mt-3 font-bold text-gray-900">{title}</h3>
        <p className="text-sm leading-relaxed text-gray-500">{description}</p>
      </div>
    </article>
  );
}
