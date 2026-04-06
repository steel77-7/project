import { MoodTracker } from '@/components/mood/MoodTracker';
import { Header } from '@/components/shared/Header';

export default function MoodPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <MoodTracker />
      </main>
    </div>
  );
}
