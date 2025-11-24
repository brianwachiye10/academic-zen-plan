import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface SpendingChartProps {
  expensesByCategory: Record<string, number>;
}

const COLORS = [
  'hsl(239 84% 47%)',  // primary
  'hsl(271 81% 56%)',  // accent
  'hsl(142 71% 45%)',  // success
  'hsl(38 92% 50%)',   // warning
  'hsl(0 84% 60%)',    // destructive
  'hsl(220 9% 46%)',   // muted-foreground
  'hsl(200 80% 50%)',  // blue
  'hsl(280 70% 60%)',  // purple
];

export function SpendingChart({ expensesByCategory }: SpendingChartProps) {
  const chartData = Object.entries(expensesByCategory)
    .filter(([_, value]) => value > 0)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8); // Top 8 categories

  const totalSpending = chartData.reduce((sum, item) => sum + item.value, 0);

  if (chartData.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Spending Breakdown</h3>
        <div className="text-center py-12 text-muted-foreground">
          <p>No expense data available</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-xl font-semibold mb-4">Spending Breakdown</h3>
      
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number) => `KES ${value.toFixed(2)}`}
            contentStyle={{ 
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px'
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      <div className="mt-6 space-y-2">
        <h4 className="text-sm font-semibold text-muted-foreground">Top Categories</h4>
        {chartData.slice(0, 5).map((item, index) => (
          <div key={item.name} className="flex items-center justify-between p-2 rounded hover:bg-muted/50">
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="text-sm">{item.name}</span>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold">KES {item.value.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">
                {((item.value / totalSpending) * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
