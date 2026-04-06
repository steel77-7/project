import { StudyBot } from '@/components/study-bot/StudyBot';
import { Header } from '@/components/shared/Header';

export default function StudyPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="p-4">
        <StudyBot />
      </main>
    </div>
  );
}
