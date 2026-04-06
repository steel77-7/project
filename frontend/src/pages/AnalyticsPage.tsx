import { Analytics } from '@/components/analytics/Analytics';
import { Header } from '@/components/shared/Header';

export default function AnalyticsPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <Analytics />
      </main>
    </div>
  );
}
