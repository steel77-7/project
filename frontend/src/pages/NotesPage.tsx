import { Notes } from '@/components/notes/Notes';
import { Header } from '@/components/shared/Header';

export default function NotesPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="p-4">
        <Notes />
      </main>
    </div>
  );
}
