import { Card } from '@/components/ui/card';
import { Debt } from '@/services/debtService';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

import { formatKES, formatKESCompact } from '@/lib/currency';
interface DebtVisualizationProps {
  debts: Debt[];
}

const COLORS = {
  owedToMe: 'hsl(var(--success))',
  iOwe: 'hsl(var(--destructive))',
  pending: 'hsl(var(--warning))',
  partiallyPaid: 'hsl(var(--primary))',
  settled: 'hsl(var(--success))',
  primary: 'hsl(var(--primary))'
};

export const DebtVisualization = ({ debts }: DebtVisualizationProps) => {
  // Data for Owed To Me vs I Owe
  const typeData = [
    {
      name: 'Owed to Me',
      value: debts
        .filter(d => d.is_owed_to_me && d.status !== 'settled')
        .reduce((sum, d) => sum + Number(d.amount), 0),
      color: COLORS.owedToMe
    },
    {
      name: 'I Owe',
      value: debts
        .filter(d => !d.is_owed_to_me && d.status !== 'settled')
        .reduce((sum, d) => sum + Number(d.amount), 0),
      color: COLORS.iOwe
    }
  ].filter(d => d.value > 0);

  // Data for Status breakdown
  const statusData = [
    {
      name: 'Pending',
      value: debts.filter(d => d.status === 'pending').length,
      color: COLORS.pending
    },
    {
      name: 'Partially Paid',
      value: debts.filter(d => d.status === 'partially_paid').length,
      color: COLORS.partiallyPaid
    },
    {
      name: 'Settled',
      value: debts.filter(d => d.status === 'settled').length,
      color: COLORS.settled
    }
  ].filter(d => d.value > 0);

  // Data for top debtors/creditors
  const peopleData = debts
    .filter(d => d.status !== 'settled')
    .reduce((acc, debt) => {
      const existing = acc.find(item => item.name === debt.person_name);
      if (existing) {
        existing.value += Number(debt.amount);
      } else {
        acc.push({
          name: debt.person_name,
          value: Number(debt.amount),
          type: debt.is_owed_to_me ? 'Owes Me' : 'I Owe'
        });
      }
      return acc;
    }, [] as Array<{ name: string; value: number; type: string }>)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  if (debts.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">No data to visualize yet.</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Type Distribution */}
      {typeData.length > 0 && (
        <Card className="p-4 md:p-6">
          <h3 className="font-semibold text-sm md:text-base mb-3 md:mb-4">Debt Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={typeData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${formatKESCompact(entry.value)}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {typeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatKES(value)} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Status Breakdown */}
      {statusData.length > 0 && (
        <Card className="p-4 md:p-6">
          <h3 className="font-semibold text-sm md:text-base mb-3 md:mb-4">Status Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${entry.value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Top People */}
      {peopleData.length > 0 && (
        <Card className="p-4 md:p-6 lg:col-span-2">
          <h3 className="font-semibold text-sm md:text-base mb-3 md:mb-4">Top 5 Outstanding Debts by Person</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={peopleData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value: number) => formatKES(value)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="value" fill={COLORS.primary} name="Amount (KES)" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
};
