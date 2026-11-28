interface BarChartProps {
  data: { label: string; value: number }[];
  height?: number;
  colorFrom?: string;
  colorTo?: string;
}

export default function BarChart({
  data,
  height = 220,
  colorFrom = '#06e85e',
  colorTo = '#8b3df0',
}: BarChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="w-full">
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
        {data.map((d) => {
          const pct = (d.value / max) * 100;
          return (
            <div key={d.label} className="group flex flex-1 flex-col items-center justify-end gap-2">
              <div className="relative flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-[34px] rounded-t-md transition-all duration-300 group-hover:brightness-125"
                  style={{
                    height: `${pct}%`,
                    background: `linear-gradient(to top, ${colorFrom}, ${colorTo})`,
                    boxShadow: '0 0 18px -4px rgba(6,232,94,0.4)',
                  }}
                />
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink-700 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                  ₹{d.value.toLocaleString('en-IN')}
                </div>
              </div>
              <span className="text-[10px] text-slate-500">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
