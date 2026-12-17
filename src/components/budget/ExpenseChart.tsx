import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getExpenseHistory } from '@/services/expenseService';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO } from 'date-fns';

import { formatKES } from '@/lib/currency';
const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--destructive))'];

export const ExpenseChart = () => {
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChartData();
  }, []);

  const loadChartData = async () => {
    try {
      const expenses = await getExpenseHistory();
      
      // Process daily spending for current month
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);
      const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

      const dailySpending = daysInMonth.map(day => {
        const dayStr = format(day, 'MMM d');
        const total = expenses
          .filter(e => {
            const expenseDate = parseISO(e.created_at);
            return format(expenseDate, 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd');
          })
          .reduce((sum, e) => sum + Number(e.total_amount), 0);
        
        return { date: dayStr, amount: total };
      });

      // Only show last 14 days for readability
      setDailyData(dailySpending.slice(-14));

      // Process category breakdown
      const categoryMap = new Map();
      expenses.forEach(expense => {
        const category = 'General'; // Default category since we don't have it in expense_splits
        const current = categoryMap.get(category) || 0;
        categoryMap.set(category, current + Number(expense.total_amount));
      });

      const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, value]) => ({
        name,
        value
      }));

      setCategoryData(categoryBreakdown);
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6 animate-pulse">
          <div className="h-64 bg-muted rounded" />
        </Card>
        <Card className="p-6 animate-pulse">
          <div className="h-64 bg-muted rounded" />
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-4 md:p-6">
        <h3 className="text-lg font-semibold mb-4">Daily Spending (Last 14 Days)</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="date" 
              stroke="hsl(var(--foreground))"
              fontSize={12}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis stroke="hsl(var(--foreground))" fontSize={12} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--background))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
              formatter={(value: any) => [formatKES(Number(value)), 'Amount']}
            />
            <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-4 md:p-6">
        <h3 className="text-lg font-semibold mb-4">Spending by Category</h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={categoryData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="hsl(var(--primary))"
              dataKey="value"
            >
              {categoryData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--background))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
              formatter={(value: any) => [formatKES(Number(value)), 'Total']}
            />
          </PieChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
};
