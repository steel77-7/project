import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { Send, Heart, Plus, Trash2, History, BookOpen, AlertTriangle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ChatMessage, Conversation } from '@/types';
import {
  getTalkingConversations,
  createTalkingConversation,
  sendTalkingMessage,
  saveToJournal,
  CONVERSATION_STARTERS,
  getConversation,
  getConversationMessages,
  deleteConversation,
} from '@/services/talkingBotApi';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

export function TalkingBot() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages]);

  const loadConversations = async () => {
    try {
      const convos = await getTalkingConversations();
      setConversations(convos);
      if (convos.length > 0 && !activeConversation) {
        const first = convos[0];
        try {
          const messages = await getConversationMessages(first.id);
          setActiveConversation({ ...first, messages });
        } catch {
          setActiveConversation(first);
        }
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      setConversations([]);
    }
  };

  const handleNewConversation = async () => {
    try {
      const newConvo = await createTalkingConversation();
      setConversations(prev => [newConvo, ...prev]);
      setActiveConversation(newConvo);
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  const handleSelectConversation = async (id: string) => {
    try {
      const convo = await getConversation(id);
      if (convo) {
        try {
          const messages = await getConversationMessages(id);
          setActiveConversation({ ...convo, messages });
        } catch {
          setActiveConversation(convo);
        }
      }
    } catch (error) {
      console.error('Error selecting conversation:', error);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await deleteConversation(id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConversation?.id === id) {
        const remaining = conversations.filter(c => c.id !== id);
        setActiveConversation(remaining.length > 0 ? remaining[0] : null);
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
    }
  };

  const handleSendMessage = async (customMessage?: string) => {
    const msgToSend = customMessage || message;
    if (!msgToSend.trim() || !activeConversation || isLoading) return;

    setMessage('');
    setIsLoading(true);

    // Optimistically update UI
    const tempUserMsg: ChatMessage = {
      id: 'temp',
      role: 'user',
      content: msgToSend,
      timestamp: new Date(),
      conversationId: activeConversation.id,
    };
    setActiveConversation(prev => prev ? {
      ...prev,
      messages: [...prev.messages, tempUserMsg],
    } : null);

    try {
      await sendTalkingMessage(activeConversation.id, msgToSend);
      const [updated, messages] = await Promise.all([
        getConversation(activeConversation.id),
        getConversationMessages(activeConversation.id),
      ]);
      if (updated) setActiveConversation({ ...updated, messages });
      await loadConversations();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToJournal = async () => {
    if (!activeConversation) return;
    try {
      const excerpt = activeConversation.messages
        .map(m => `${m.role === 'user' ? 'You' : 'Assistant'}: ${m.content}`)
        .join('\n');
      await saveToJournal(activeConversation.id, excerpt);
      toast({
        title: 'Saved to Journal',
        description: 'This conversation has been saved to your journal.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save to journal.',
        variant: 'destructive',
      });
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-wellbeing-accent/20 flex items-center justify-center">
              <Heart className="h-5 w-5 text-wellbeing-accent" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Support Chat</h1>
              <p className="text-sm text-muted-foreground">
                {activeConversation?.title || 'A safe space to talk'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeConversation && activeConversation.messages.length > 1 && (
              <Button variant="outline" size="sm" onClick={handleSaveToJournal}>
                <BookOpen className="h-4 w-4 mr-1" /> Save to Journal
              </Button>
            )}
            <Button onClick={handleNewConversation} size="sm" className="bg-wellbeing-accent hover:bg-wellbeing-accent/90">
              <Plus className="h-4 w-4 mr-1" /> New Session
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {!activeConversation ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="h-16 w-16 rounded-full bg-wellbeing-accent/20 flex items-center justify-center mb-4">
                <Heart className="h-8 w-8 text-wellbeing-accent" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Welcome</h2>
              <p className="text-muted-foreground max-w-md mb-6">
                This is a safe space to share how you're feeling. Start a new session whenever you need support.
              </p>
              <Button onClick={handleNewConversation} className="bg-wellbeing-accent hover:bg-wellbeing-accent/90">
                Start a Session
              </Button>
            </div>
          ) : (
            <div className="space-y-4 max-w-3xl mx-auto">
              {activeConversation.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-3 max-w-[80%]',
                      msg.role === 'user'
                        ? 'bg-wellbeing-accent text-white'
                        : 'bg-card border border-border'
                    )}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-card border border-border rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 bg-wellbeing-accent rounded-full animate-pulse-soft" />
                      <div className="h-2 w-2 bg-wellbeing-accent rounded-full animate-pulse-soft delay-100" />
                      <div className="h-2 w-2 bg-wellbeing-accent rounded-full animate-pulse-soft delay-200" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Conversation Starters */}
        {activeConversation && activeConversation.messages.length <= 1 && (
          <div className="px-4 pb-2">
            <p className="text-sm text-muted-foreground mb-2">Not sure what to say? Try one of these:</p>
            <div className="flex flex-wrap gap-2">
              {CONVERSATION_STARTERS.slice(0, 3).map((starter, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => handleSendMessage(starter)}
                >
                  {starter.slice(0, 40)}...
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 border-t border-border">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-2">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Share what's on your mind..."
                className="min-h-[60px] resize-none"
                disabled={!activeConversation || isLoading}
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!message.trim() || !activeConversation || isLoading}
                size="icon"
                className="h-[60px] w-[60px] bg-wellbeing-accent hover:bg-wellbeing-accent/90"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar - History */}
      <Card className="w-72 flex flex-col">
        <div className="p-4 border-b border-border">
          <h3 className="font-medium flex items-center gap-2">
            <History className="h-4 w-4" /> Session History
          </h3>
        </div>
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-2">
            {conversations.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No sessions yet
              </p>
            ) : (
              conversations.map(convo => (
                <div
                  key={convo.id}
                  className={cn(
                    'p-2 rounded-lg cursor-pointer group',
                    activeConversation?.id === convo.id
                      ? 'bg-wellbeing-accent/20'
                      : 'hover:bg-muted'
                  )}
                  onClick={() => handleSelectConversation(convo.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{convo.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {(() => {
                          const d = new Date(convo.updatedAt as any);
                          return isNaN(d.getTime()) ? '' : format(d, 'MMM d, h:mm a');
                        })()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteConversation(convo.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}
