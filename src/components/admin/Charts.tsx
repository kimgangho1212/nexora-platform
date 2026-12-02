"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function HBar({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 16, right: 16 }}>
          <CartesianGrid horizontal={false} stroke="#E3E8EF" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
          <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12, fill: "#1F2937" }} />
          <Tooltip cursor={{ fill: "#F5F7FA" }} />
          <Bar dataKey="value" fill="#2459A6" radius={[0, 4, 4, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
