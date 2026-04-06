import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Heart,
  FileText,
  PenLine,
  SmilePlus,
  BarChart3,
  Flame,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MOOD_EMOJIS, MoodValue } from '@/types';
import { getTodaysMood, getMoodStreak } from '@/services/moodApi';
import { getJournalingStreak } from '@/services/journalApi';
import { getStudyConversations } from '@/services/studyBotApi';
import { getNotes } from '@/services/notesApi';

export function Dashboard() {
  const [todaysMood, setTodaysMood] = useState<MoodValue | null>(null);
  const [moodStreak, setMoodStreak] = useState(0);
  const [journalStreak, setJournalStreak] = useState(0);
  const [recentStudyCount, setRecentStudyCount] = useState(0);
  const [notesCount, setNotesCount] = useState(0);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const mood = await getTodaysMood();
        setTodaysMood(mood?.value || null);
        
        const [moodStreakVal, journalStreakVal, studyConvs, notesData] = await Promise.all([
          getMoodStreak(),
          getJournalingStreak(),
          getStudyConversations(),
          getNotes()
        ]);
        
        setMoodStreak(moodStreakVal);
        setJournalStreak(journalStreakVal);
        setRecentStudyCount(studyConvs.length);
        setNotesCount(notesData.length);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        // Set default values on error
        setMoodStreak(0);
        setJournalStreak(0);
        setRecentStudyCount(0);
        setNotesCount(0);
      }
    };

    loadDashboardData();
  }, []);

  const studyModules = [
    {
      title: 'Study Bot',
      description: 'AI-powered study assistant for your learning materials',
      icon: BookOpen,
      href: '/study',
      color: 'text-primary',
      bgColor: 'bg-primary/20',
      stat: `${recentStudyCount} conversations`,
    },
    {
      title: 'Notes',
      description: 'Rich text notes linked to your study topics',
      icon: FileText,
      href: '/notes',
      color: 'text-primary',
      bgColor: 'bg-primary/20',
      stat: `${notesCount} notes`,
    },
  ];

  const wellbeingModules = [
    {
      title: 'Support Chat',
      description: 'A safe space to talk about how you\'re feeling',
      icon: Heart,
      href: '/talking',
      color: 'text-wellbeing-accent',
      bgColor: 'bg-wellbeing-accent/20',
    },
    {
      title: 'Journal',
      description: 'Daily reflections and writing prompts',
      icon: PenLine,
      href: '/journal',
      color: 'text-wellbeing-accent',
      bgColor: 'bg-wellbeing-accent/20',
      stat: journalStreak > 0 ? `${journalStreak} day streak` : undefined,
    },
    {
      title: 'Mood Tracker',
      description: 'Quick daily mood check-ins',
      icon: SmilePlus,
      href: '/mood',
      color: 'text-wellbeing-accent',
      bgColor: 'bg-wellbeing-accent/20',
      stat: todaysMood ? MOOD_EMOJIS[todaysMood] : 'Not logged',
    },
  ];

  return (
    <div className="min-h-screen p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">StAIchology</h1>
        </div>
        <p className="text-muted-foreground">
          Your AI-powered study companion and wellbeing tracker
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                {todaysMood ? (
                  <span className="text-xl">{MOOD_EMOJIS[todaysMood]}</span>
                ) : (
                  <SmilePlus className="h-5 w-5 text-primary" />
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Mood</p>
                <p className="font-semibold">{todaysMood ? 'Logged' : 'Not yet'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Mood Streak</p>
                <p className="font-semibold">{moodStreak} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <PenLine className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Journal Streak</p>
                <p className="font-semibold">{journalStreak} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <MessageSquare className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Study Chats</p>
                <p className="font-semibold">{recentStudyCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Study Zone */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold">Study Zone</h2>
          </div>
          <div className="space-y-4">
            {studyModules.map((module) => (
              <Link key={module.href} to={module.href}>
                <Card className="hover:border-primary/50 transition-colors cursor-pointer group">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className={`h-12 w-12 rounded-xl ${module.bgColor} flex items-center justify-center`}>
                        <module.icon className={`h-6 w-6 ${module.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold">{module.title}</h3>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{module.description}</p>
                        {module.stat && (
                          <Badge variant="secondary" className="text-xs">{module.stat}</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Wellbeing Zone */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Heart className="h-5 w-5 text-wellbeing-accent" />
            <h2 className="text-xl font-semibold">Wellbeing Zone</h2>
          </div>
          <div className="space-y-4">
            {wellbeingModules.map((module) => (
              <Link key={module.href} to={module.href}>
                <Card className="hover:border-wellbeing-accent/50 transition-colors cursor-pointer group">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className={`h-12 w-12 rounded-xl ${module.bgColor} flex items-center justify-center`}>
                        <module.icon className={`h-6 w-6 ${module.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold">{module.title}</h3>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-wellbeing-accent transition-colors" />
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{module.description}</p>
                        {module.stat && (
                          <Badge variant="secondary" className="text-xs">{module.stat}</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Analytics Quick Access */}
      <Link to="/analytics">
        <Card className="mt-8 hover:border-primary/50 transition-colors cursor-pointer group">
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Analytics & Insights</h3>
                  <p className="text-sm text-muted-foreground">
                    View your mood trends, study patterns, and personalized insights
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
