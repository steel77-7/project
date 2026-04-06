import { useState, useEffect } from 'react';
import { SmilePlus, Flame, Clock, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MoodValue, MoodEntry, MOOD_EMOJIS, MOOD_LABELS } from '@/types';
import {
  getTodaysMood,
  logMood,
  getMoodStreak,
  getMoodEntries,
  getAverageMood,
} from '@/services/moodApi';
import { cn } from '@/lib/utils';
import { format, subDays } from 'date-fns';
import { toast } from '@/hooks/use-toast';

export function MoodTracker() {
  const [todaysMood, setTodaysMood] = useState<MoodEntry | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodValue | null>(null);
  const [note, setNote] = useState('');
  const [streak, setStreak] = useState(0);
  const [recentMoods, setRecentMoods] = useState<MoodEntry[]>([]);
  const [averageMood, setAverageMood] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadMoodData();
  }, []);

  const loadMoodData = async () => {
    try {
      const today = await getTodaysMood();
      if (today) {
        setSelectedMood(today.value);
        setNote(today.note || '');
      }
      
      const [streakData, moodsData, averageData] = await Promise.all([
        getMoodStreak(),
        getMoodEntries(),
        getAverageMood(7)
      ]);
      
      setStreak(streakData);
      setRecentMoods(moodsData.slice(0, 7));
      setAverageMood(averageData);
    } catch (error) {
      console.error('Error loading mood data:', error);
      
      // Check if it's an authentication error
      if (error instanceof Error && error.message.includes('401')) {
        toast({
          title: 'Authentication Required',
          description: 'Please log in to track your mood.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error Loading Data',
          description: 'Unable to load mood data. Please try again.',
          variant: 'destructive',
        });
      }
      
      // Set defaults on error
      setStreak(0);
      setRecentMoods([]);
      setAverageMood(null);
    }
  };

  const handleSelectMood = (value: MoodValue) => {
    setSelectedMood(value);
  };

  const handleSave = async () => {
    if (!selectedMood) {
      toast({
        title: 'Select a mood',
        description: 'Please select how you\'re feeling.',
        variant: 'destructive',
      });
      return;
    }

    const getTimeOfDay = (): 'morning' | 'afternoon' | 'evening' => {
      const hour = new Date().getHours();
      if (hour < 12) return 'morning';
      if (hour < 17) return 'afternoon';
      return 'evening';
    };

    try {
      await logMood(selectedMood, note || undefined, getTimeOfDay());
      await loadMoodData();
      setIsEditing(false);
      toast({
        title: 'Mood logged!',
        description: `You're feeling ${MOOD_LABELS[selectedMood].toLowerCase()} today.`,
      });
    } catch (error) {
      console.error('Error saving mood:', error);
      
      // Check if it's an authentication error
      if (error instanceof Error && error.message.includes('401')) {
        toast({
          title: 'Authentication Required',
          description: 'Please log in to track your mood.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error Saving Mood',
          description: 'Unable to save your mood. Please try again.',
          variant: 'destructive',
        });
      }
    }
  };

  const getTimeOfDayGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getTimeOfDayIcon = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '🌅';
    if (hour < 17) return '☀️';
    return '🌙';
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">
          {getTimeOfDayGreeting()} {getTimeOfDayIcon()}
        </h1>
        <p className="text-muted-foreground">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Main Mood Card */}
      <Card className="border-2 border-primary/20">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <SmilePlus className="h-5 w-5 text-primary" />
            {todaysMood && !isEditing ? "Today's Mood" : 'How are you feeling?'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todaysMood && !isEditing ? (
            // Show logged mood
            <div className="text-center">
              <div className="text-6xl mb-4">{MOOD_EMOJIS[todaysMood.value]}</div>
              <p className="text-xl font-medium mb-2">{MOOD_LABELS[todaysMood.value]}</p>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-4">
                <Clock className="h-4 w-4" />
                Logged this {todaysMood.timeOfDay}
              </div>
              {todaysMood.note && (
                <p className="text-muted-foreground italic mb-4">"{todaysMood.note}"</p>
              )}
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Edit2 className="h-4 w-4 mr-1" /> Update
              </Button>
            </div>
          ) : (
            // Mood selection
            <div className="space-y-6">
              <div className="flex justify-center gap-4">
                {([1, 2, 3, 4, 5] as MoodValue[]).map((value) => (
                  <button
                    key={value}
                    onClick={() => handleSelectMood(value)}
                    className={cn(
                      'flex flex-col items-center gap-2 p-4 rounded-xl transition-all',
                      selectedMood === value
                        ? 'bg-primary/20 scale-110 ring-2 ring-primary'
                        : 'hover:bg-muted hover:scale-105'
                    )}
                  >
                    <span className="text-4xl">{MOOD_EMOJIS[value]}</span>
                    <span className="text-sm text-muted-foreground">{MOOD_LABELS[value]}</span>
                  </button>
                ))}
              </div>

              <div className="max-w-md mx-auto">
                <label className="text-sm text-muted-foreground block mb-2">
                  Add a note (optional)
                </label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What's on your mind?"
                  className="resize-none"
                  rows={3}
                />
              </div>

              <div className="flex justify-center gap-2">
                {isEditing && (
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                )}
                <Button onClick={handleSave} disabled={!selectedMood}>
                  {todaysMood ? 'Update Mood' : 'Log Mood'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Flame className="h-6 w-6 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{streak}</p>
                <p className="text-sm text-muted-foreground">Day streak</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                {averageMood ? MOOD_EMOJIS[Math.round(averageMood) as MoodValue] : '—'}
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {averageMood ? averageMood.toFixed(1) : '—'}
                </p>
                <p className="text-sm text-muted-foreground">7-day average</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-green-500/20 flex items-center justify-center">
                <SmilePlus className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{recentMoods.length}</p>
                <p className="text-sm text-muted-foreground">Entries this week</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent History */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Moods</CardTitle>
        </CardHeader>
        <CardContent>
          {recentMoods.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No mood entries yet. Start tracking today!
            </p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {Array.from({ length: 7 }).map((_, i) => {
                const date = subDays(new Date(), 6 - i);
                const entry = recentMoods.find(m => 
                  format(new Date(m.date), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
                );
                
                return (
                  <div
                    key={i}
                    className={cn(
                      'flex flex-col items-center gap-2 p-3 rounded-lg min-w-[80px]',
                      entry ? 'bg-primary/10' : 'bg-muted/50'
                    )}
                  >
                    <span className="text-xs text-muted-foreground">
                      {format(date, 'EEE')}
                    </span>
                    <span className="text-2xl">
                      {entry ? MOOD_EMOJIS[entry.value] : '·'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(date, 'd')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
