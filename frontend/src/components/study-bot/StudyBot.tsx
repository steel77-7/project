import { useState, useEffect, useRef, KeyboardEvent, ChangeEvent } from 'react';
import { Send, FileText, Plus, Trash2, History, BookOpen, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChatMessage, Conversation, StudyDocument } from '@/types';
import {
  getConversation,
  getConversationMessages,
  getDocuments,
  getStudyConversations,
  createStudyConversation,
  sendStudyMessage,
  deleteConversation,
  uploadStudyDocument,
} from '@/services/studyBotApi';
import { getSubjects, createSubject } from '@/services/subjectsApi';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const SUBJECTS = ['Psychology', 'Mathematics', 'History', 'Science', 'Literature', 'Other'];

export function StudyBot() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [uploadSubjectId, setUploadSubjectId] = useState<string>('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Subject creation state
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectDesc, setNewSubjectDesc] = useState('');
  const [isCreateSubjectOpen, setIsCreateSubjectOpen] = useState(false);
  const [isCreatingSubject, setIsCreatingSubject] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      await loadConversations();
      try {
        const docs = await getDocuments();
        setDocuments(docs);
      } catch (error) {
        console.error('Error loading documents:', error);
        setDocuments([]);
      }

      try {
        const subs = await getSubjects();
        const transformed = subs.map(s => ({ id: s.id, name: s.name }));
        setSubjects(transformed);
        if (!uploadSubjectId && transformed.length > 0) {
          setUploadSubjectId(transformed[0].id);
        }
      } catch (error) {
        console.error('Error loading subjects:', error);
        setSubjects([]);
      }
    };
    loadData();
  }, []);

  const handleUploadClick = () => {
    if (!uploadSubjectId) {
      alert('Please select a subject first');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleCreateSubject = async () => {
    if (!newSubjectName.trim()) {
      alert('Please enter a subject name');
      return;
    }
    
    setIsCreatingSubject(true);
    try {
      const newSubject = await createSubject(newSubjectName.trim(), newSubjectDesc.trim() || undefined);
      const transformed = { id: newSubject.id, name: newSubject.name };
      setSubjects(prev => [...prev, transformed]);
      setUploadSubjectId(newSubject.id);
      setNewSubjectName('');
      setNewSubjectDesc('');
      setIsCreateSubjectOpen(false);
      alert(`Subject "${newSubject.name}" created successfully!`);
    } catch (error: any) {
      console.error('Error creating subject:', error);
      alert('Failed to create subject: ' + (error.message || 'Unknown error'));
    } finally {
      setIsCreatingSubject(false);
    }
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !uploadSubjectId) {
      console.error('No file selected or no subject selected');
      return;
    }

    console.log('Uploading file:', f.name, 'type:', f.type, 'size:', f.size, 'subject:', uploadSubjectId);

    try {
      const result = await uploadStudyDocument(f, uploadSubjectId);
      console.log('Upload successful:', result);
      const docs = await getDocuments();
      setDocuments(docs);
    } catch (error: any) {
      console.error('Error uploading document:', error);
      alert('Failed to upload document: ' + (error.message || 'Unknown error'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages]);

  const loadConversations = async () => {
    try {
      const convos = await getStudyConversations();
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
      console.error('Error loading study conversations:', error);
      setConversations([]);
    }
  };

  const handleNewConversation = async () => {
    try {
      const newConvo = await createStudyConversation(selectedSubject || undefined);
      setConversations(prev => [newConvo, ...prev]);
      setActiveConversation(newConvo);
      setSelectedSubject('');
    } catch (error) {
      console.error('Error creating study conversation:', error);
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
      console.error('Error selecting study conversation:', error);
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
      console.error('Error deleting study conversation:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !activeConversation || isLoading) return;

    const userMsg = message;
    setMessage('');
    setIsLoading(true);

    // Optimistically update UI with user message
    const tempUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: userMsg,
      timestamp: new Date(),
      conversationId: activeConversation.id,
    };
    setActiveConversation(prev => prev ? {
      ...prev,
      messages: [...prev.messages, tempUserMsg],
    } : null);

    try {
      await sendStudyMessage(activeConversation.id, userMsg, selectedDocIds);
      // Reload conversation to get actual messages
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

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleDocument = (docId: string) => {
    setSelectedDocIds(prev =>
      prev.includes(docId)
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  // Component to render message content with code blocks
  const MessageContent = ({ content }: { content: string }) => {
    const [copiedBlock, setCopiedBlock] = useState<number | null>(null);

    const copyToClipboard = (code: string, index: number) => {
      navigator.clipboard.writeText(code);
      setCopiedBlock(index);
      setTimeout(() => setCopiedBlock(null), 2000);
    };

    // Parse content for code blocks
    const parts = content.split(/(```[\s\S]*?```)/g);

    return (
      <>
        {parts.map((part, index) => {
          if (part.startsWith('```') && part.endsWith('```')) {
            // Extract language and code
            const lines = part.slice(3, -3).split('\n');
            const language = lines[0].trim();
            const code = lines.slice(1).join('\n');

            return (
              <div key={index} className="my-3 rounded-lg overflow-hidden bg-muted border border-border">
                <div className="flex items-center justify-between px-3 py-2 bg-muted-foreground/10 border-b border-border">
                  <span className="text-xs font-medium text-muted-foreground">
                    {language || 'code'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={() => copyToClipboard(code, index)}
                  >
                    {copiedBlock === index ? (
                      <Check className="h-3 w-3 mr-1" />
                    ) : (
                      <Copy className="h-3 w-3 mr-1" />
                    )}
                    {copiedBlock === index ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
                <pre className="p-3 overflow-x-auto text-sm font-mono bg-muted/50">
                  <code>{code}</code>
                </pre>
              </div>
            );
          }

          // Regular text - handle inline code and basic formatting
          const formattedText = part
            .split(/(`[^`]+`)/g)
            .map((text, i) => {
              if (text.startsWith('`') && text.endsWith('`')) {
                return (
                  <code
                    key={i}
                    className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm"
                  >
                    {text.slice(1, -1)}
                  </code>
                );
              }
              return <span key={i}>{text}</span>;
            });

          return (
            <div key={index} className="whitespace-pre-wrap">
              {formattedText}
            </div>
          );
        })}
      </>
    );
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Study Bot</h1>
              <p className="text-sm text-muted-foreground">
                {activeConversation?.title || 'Start a new conversation'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {SUBJECTS.map(subject => (
                  <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleNewConversation} size="sm">
              <Plus className="h-4 w-4 mr-1" /> New Chat
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Ready to Study!</h2>
              <p className="text-muted-foreground max-w-md">
                Ask questions about your study materials, request summaries, or explore connections between topics.
              </p>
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
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card border border-border'
                    )}
                  >
                    <MessageContent content={msg.content} />
                    {msg.references && msg.references.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <p className="text-xs text-muted-foreground mb-2">Sources:</p>
                        <div className="flex flex-wrap gap-1">
                          {msg.references.map(ref => (
                            <Badge key={ref.id} variant="secondary" className="text-xs">
                              {ref.title}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-card border border-border rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 bg-primary rounded-full animate-pulse-soft" />
                      <div className="h-2 w-2 bg-primary rounded-full animate-pulse-soft delay-100" />
                      <div className="h-2 w-2 bg-primary rounded-full animate-pulse-soft delay-200" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-border">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-2">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your study materials..."
                className="min-h-[60px] resize-none"
                disabled={!activeConversation || isLoading}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!message.trim() || !activeConversation || isLoading}
                size="icon"
                className="h-[60px] w-[60px]"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
            {selectedDocIds.length > 0 && (
              <div className="flex gap-1 mt-2 flex-wrap">
                <span className="text-xs text-muted-foreground">Context:</span>
                {selectedDocIds.map(id => {
                  const doc = documents.find(d => d.id === id);
                  return doc ? (
                    <Badge key={id} variant="outline" className="text-xs">
                      {doc.title}
                    </Badge>
                  ) : null;
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <Card className="w-80 flex flex-col">
        {/* Documents Section */}
        <div className="p-4 border-b border-border">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4" /> Documents
          </h3>
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileSelected}
              accept=".pdf,.docx,.txt,image/*"
            />

            {subjects.length === 0 ? (
              <div className="text-sm text-muted-foreground p-2 bg-muted rounded">
                No subjects found. Create one to upload documents.
              </div>
            ) : (
              <Select value={uploadSubjectId} onValueChange={setUploadSubjectId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Create Subject Dialog */}
            <Dialog open={isCreateSubjectOpen} onOpenChange={setIsCreateSubjectOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full">
                  <BookOpen className="h-3 w-3 mr-1" /> Create Subject
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Subject</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <label className="text-sm font-medium">Subject Name *</label>
                    <Input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="e.g., Mathematics, History..."
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Description (optional)</label>
                    <Input
                      value={newSubjectDesc}
                      onChange={(e) => setNewSubjectDesc(e.target.value)}
                      placeholder="Brief description..."
                    />
                  </div>
                  <Button 
                    onClick={handleCreateSubject} 
                    disabled={isCreatingSubject || !newSubjectName.trim()}
                    className="w-full"
                  >
                    {isCreatingSubject ? 'Creating...' : 'Create Subject'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {documents.map(doc => (
              <button
                key={doc.id}
                onClick={() => toggleDocument(doc.id)}
                className={cn(
                  'w-full text-left p-2 rounded-lg text-sm transition-colors',
                  selectedDocIds.includes(doc.id)
                    ? 'bg-primary/20 text-primary'
                    : 'hover:bg-muted'
                )}
              >
                <p className="font-medium truncate">{doc.title}</p>
                <p className="text-xs text-muted-foreground">{doc.subjectId}</p>
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-2"
              onClick={handleUploadClick}
              disabled={!uploadSubjectId || subjects.length === 0}
            >
              <Plus className="h-3 w-3 mr-1" /> Add Document
            </Button>
          </div>
        </div>

        {/* History Section */}
        <div className="flex-1 p-4 overflow-hidden">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <History className="h-4 w-4" /> History
          </h3>
          <ScrollArea className="h-[calc(100%-2rem)]">
            <div className="space-y-2">
              {conversations.map(convo => (
                <div
                  key={convo.id}
                  className={cn(
                    'p-2 rounded-lg cursor-pointer group',
                    activeConversation?.id === convo.id
                      ? 'bg-primary/20'
                      : 'hover:bg-muted'
                  )}
                  onClick={() => handleSelectConversation(convo.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{convo.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(convo.updatedAt), 'MMM d, h:mm a')}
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
              ))}
            </div>
          </ScrollArea>
        </div>
      </Card>
    </div>
  );
}
