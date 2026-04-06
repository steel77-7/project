import { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Lightbulb,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AnalyticsData, MOOD_EMOJIS, MoodValue } from '@/types';
import { getAnalytics, getCorrelationData } from '@/services/analyticsApi';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart,
  Area,
} from 'recharts';
import { format, parseISO } from 'date-fns';

export function Analytics() {
  const [period, setPeriod] = useState<'7' | '30' | '90'>('30');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [correlationData, setCorrelationData] = useState<any[]>([]);

  useEffect(() => {
    const loadAnalyticsData = async () => {
      try {
        const days = parseInt(period);
        const [analyticsData, correlationDataResult] = await Promise.all([
          getAnalytics(days),
          getCorrelationData(days)
        ]);
        setAnalytics(analyticsData);
        setCorrelationData(correlationDataResult);
      } catch (error) {
        console.error('Error loading analytics data:', error);
        // Set default empty data on error
        setAnalytics({
          moodTrends: [],
          studyActivity: [],
          insights: []
        });
        setCorrelationData([]);
      }
    };

    loadAnalyticsData();
  }, [period]);

  if (!analytics) {
    return <div className="p-6">Loading...</div>;
  }

  const formatDate = (dateStr: string) => {
    const date = parseISO(dateStr);
    return format(date, period === '7' ? 'EEE' : 'MMM d');
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium mb-2">{format(parseISO(label), 'MMM d, yyyy')}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-medium">
                {entry.name === 'Mood' && entry.value > 0
                  ? `${MOOD_EMOJIS[entry.value as MoodValue]} ${entry.value}`
                  : entry.value}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Analytics & Insights
          </h1>
          <p className="text-muted-foreground">
            Track your patterns and discover insights
          </p>
        </div>
        <Select value={period} onValueChange={(v) => setPeriod(v as '7' | '30' | '90')}>
          <SelectTrigger className="w-[150px]">
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {analytics?.insights?.map((insight) => (
          <Card key={insight.id} className="border-primary/20">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <Lightbulb className="h-5 w-5 text-primary" />
                </div>
                <p className="text-sm leading-relaxed">{insight.text}</p>
              </div>
            </CardContent>
          </Card>
        )) || (
          <div className="col-span-full text-center text-muted-foreground py-8">
            No insights available yet. Start tracking your mood and study habits to see personalized insights.
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mood Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Mood Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.moodTrends?.filter(d => d.value > 0) || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Mood"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 0, r: 4 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Study Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Study Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.studyActivity || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="minutes"
                    name="Study Minutes"
                    fill="hsl(var(--secondary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Correlation Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Mood & Study Correlation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={correlationData?.filter(d => d.mood > 0) || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  yAxisId="left"
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  stroke="hsl(var(--primary))"
                  fontSize={12}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="hsl(var(--secondary))"
                  fontSize={12}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="studyMinutes"
                  name="Study Minutes"
                  fill="hsl(var(--secondary) / 0.3)"
                  stroke="hsl(var(--secondary))"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="mood"
                  name="Mood"
                  stroke="hsl(var(--primary))"
                  strokeWidth={3}
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 0, r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-sm text-muted-foreground mt-4 text-center">
            This chart shows the relationship between your mood levels and study activity over time.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
