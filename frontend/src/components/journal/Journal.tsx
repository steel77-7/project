import { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  List,
  Lightbulb,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { JournalEntry, MoodValue, MOOD_EMOJIS } from '@/types';
import {
  getJournalEntries,
  getEntryByDate,
  saveJournalEntry,
  deleteJournalEntry,
  getDatesWithEntries,
  getJournalingStreak,
  getRandomPrompt,
} from '@/services/journalApi';
import { cn } from '@/lib/utils';
import { format, isSameDay, parseISO } from 'date-fns';
import { toast } from '@/hooks/use-toast';

export function Journal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [content, setContent] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodValue | undefined>();
  const [datesWithEntries, setDatesWithEntries] = useState<Date[]>([]);
  const [streak, setStreak] = useState(0);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      await loadData();
      try {
        const prompt = await getRandomPrompt();
        setCurrentPrompt(prompt);
      } catch (error) {
        console.error('Error loading prompt:', error);
        setCurrentPrompt('How are you feeling today?');
      }
    };
    
    loadInitialData();
  }, []);

  useEffect(() => {
    const loadEntryForDate = async () => {
      try {
        const entry = await getEntryByDate(selectedDate);
        if (entry) {
          setContent(entry.content);
          setSelectedMood(entry.mood);
        } else {
          setContent('');
          setSelectedMood(undefined);
        }
      } catch (error) {
        console.error('Error loading entry for date:', error);
        setContent('');
        setSelectedMood(undefined);
      }
    };
    
    loadEntryForDate();
  }, [selectedDate]);

  const loadData = async () => {
    try {
      const [entriesData, datesData, streakData] = await Promise.all([
        getJournalEntries(),
        getDatesWithEntries(),
        getJournalingStreak()
      ]);
      
      setEntries(entriesData);
      const parsedDates: Date[] = (datesData || []).map((d: string) => {
        try {
          return parseISO(d);
        } catch {
          return new Date(d);
        }
      });
      setDatesWithEntries(parsedDates);
      setStreak(streakData);
    } catch (error) {
      console.error('Error loading journal data:', error);
      // Set empty defaults on error
      setEntries([]);
      setDatesWithEntries([]);
      setStreak(0);
    }
  };

  const handleSave = async () => {
    if (!content.trim()) {
      toast({
        title: 'Empty entry',
        description: 'Please write something before saving.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      await saveJournalEntry(content, selectedMood, selectedDate);
      await loadData();
      toast({
        title: 'Entry saved',
        description: `Journal entry for ${format(selectedDate, 'MMMM d, yyyy')} saved.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save entry.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNewPrompt = async () => {
    try {
      const prompt = await getRandomPrompt();
      setCurrentPrompt(prompt);
    } catch (error) {
      console.error('Error loading prompt:', error);
      setCurrentPrompt('How are you feeling today?');
    }
  };

  const handleUsePrompt = () => {
    if (content.trim()) {
      setContent(content + '\n\n' + currentPrompt);
    } else {
      setContent(currentPrompt);
    }
  };

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Main Writing Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Journal</h1>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-auto p-0 text-sm text-muted-foreground hover:text-foreground">
                    <CalendarIcon className="h-4 w-4 mr-1" />
                    {format(selectedDate, 'MMMM d, yyyy')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    modifiers={{
                      hasEntry: datesWithEntries,
                    }}
                    modifiersStyles={{
                      hasEntry: { backgroundColor: 'hsl(var(--primary) / 0.2)' },
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {streak > 0 && (
              <Badge variant="secondary" className="gap-1">
                <Flame className="h-3 w-3 text-orange-500" />
                {streak} day streak
              </Badge>
            )}
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Entry'}
            </Button>
          </div>
        </div>

        {/* Mood selector */}
        <div className="flex items-center gap-4 p-4 border-b border-border">
          <span className="text-sm text-muted-foreground">How are you feeling?</span>
          <div className="flex gap-2">
            {([1, 2, 3, 4, 5] as MoodValue[]).map((value) => (
              <button
                key={value}
                onClick={() => setSelectedMood(selectedMood === value ? undefined : value)}
                className={cn(
                  'text-2xl transition-transform hover:scale-110',
                  selectedMood === value ? 'scale-125' : 'opacity-50 hover:opacity-100'
                )}
              >
                {MOOD_EMOJIS[value]}
              </button>
            ))}
          </div>
        </div>

        {/* Writing prompt */}
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-start gap-3">
            <Lightbulb className="h-5 w-5 text-primary mt-0.5" />
            <div className="flex-1">
              <p className="text-sm italic text-muted-foreground">{currentPrompt}</p>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" onClick={handleUsePrompt}>
                  Use this prompt
                </Button>
                <Button variant="ghost" size="sm" onClick={handleNewPrompt}>
                  New prompt
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Writing area */}
        <div className="flex-1 p-4">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing your thoughts..."
            className="h-full min-h-[300px] resize-none text-base leading-relaxed"
          />
        </div>

        {/* Word count */}
        <div className="px-4 pb-4 text-sm text-muted-foreground">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </div>
      </div>

      {/* Sidebar */}
      <Card className="w-80 flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Past Entries</h3>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className={cn('h-8 w-8', viewMode === 'calendar' && 'bg-muted')}
                onClick={() => setViewMode('calendar')}
              >
                <CalendarIcon className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={cn('h-8 w-8', viewMode === 'list' && 'bg-muted')}
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {viewMode === 'calendar' ? (
          <div className="p-2">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              modifiers={{
                hasEntry: datesWithEntries,
              }}
              modifiersStyles={{
                hasEntry: { backgroundColor: 'hsl(var(--primary) / 0.2)' },
              }}
              className="rounded-md"
            />
          </div>
        ) : (
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {entries.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No entries yet
                </p>
              ) : (
                entries.map(entry => (
                  <div
                    key={entry.id}
                    className={cn(
                      'p-3 rounded-lg cursor-pointer transition-colors',
                      isSameDay(new Date(entry.date), selectedDate)
                        ? 'bg-primary/20'
                        : 'bg-card hover:bg-muted'
                    )}
                    onClick={() => setSelectedDate(entry.date)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">
                        {format(new Date(entry.date), 'MMM d, yyyy')}
                      </span>
                      {entry.mood && (
                        <span className="text-lg">{MOOD_EMOJIS[entry.mood]}</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {entry.content.replace(/<[^>]*>/g, '').slice(0, 80)}...
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {entry.wordCount} words
                    </p>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </Card>
    </div>
  );
}
