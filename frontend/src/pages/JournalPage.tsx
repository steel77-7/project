import { Journal } from '@/components/journal/Journal';
import { Header } from '@/components/shared/Header';

export default function JournalPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="p-4">
        <Journal />
      </main>
    </div>
  );
}
