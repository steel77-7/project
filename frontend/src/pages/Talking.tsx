import { TalkingBot } from '@/components/talking-bot/TalkingBot';
import { Header } from '@/components/shared/Header';

export default function TalkingPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="p-4">
        <TalkingBot />
      </main>
    </div>
  );
}
