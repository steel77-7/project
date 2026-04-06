import { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Search,
  Trash2,
  Tag,
  Grid,
  List,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Note } from '@/types';
import {
  getNotes,
  createNote,
  updateNote,
  deleteNote,
  searchNotes,
  getAllTags,
} from '@/services/notesApi';
import { RichTextEditor } from '@/components/shared/RichTextEditor';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

export function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [newTagInput, setNewTagInput] = useState('');

  // Editor state
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);

  useEffect(() => {
    loadNotes();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        let filtered: Note[] = notes;

        if (searchQuery) {
          filtered = await searchNotes(searchQuery);
        }

        if (selectedTag) {
          filtered = filtered.filter(n => n.tags.includes(selectedTag));
        }

        if (!cancelled) setFilteredNotes(filtered);
      } catch (error) {
        console.error('Error filtering notes:', error);
        if (!cancelled) setFilteredNotes([]);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [notes, searchQuery, selectedTag]);

  const loadNotes = async () => {
    try {
      const [notesData, tagsData] = await Promise.all([
        getNotes(),
        getAllTags()
      ]);
      
      setNotes(notesData);
      setAllTags(tagsData);
    } catch (error) {
      console.error('Error loading notes:', error);
      // Set empty defaults on error
      setNotes([]);
      setAllTags([]);
    }
  };

  const handleCreateNote = async () => {
    try {
      const newNote = await createNote('Untitled Note');
      setNotes(prev => [newNote, ...prev]);
      setSelectedNote(newNote);
      setEditTitle(newNote.title || '');
      setEditContent(newNote.content || '');
      setEditTags(newNote.tags || []);
      setIsEditing(true);
    } catch (error) {
      console.error('Error creating note:', error);
      toast({
        title: 'Error',
        description: 'Failed to create note.',
        variant: 'destructive',
      });
    }
  };

  const handleSelectNote = async (note: Note) => {
    if (isEditing && selectedNote) {
      await handleSaveNote();
    }
    setSelectedNote(note);
    setEditTitle(note.title || '');
    setEditContent(note.content || '');
    setEditTags(note.tags || []);
    setIsEditing(false);
  };

  const handleSaveNote = async () => {
    if (!selectedNote || !selectedNote.id) return;

    try {
      const updated = await updateNote(selectedNote.id, {
        title: editTitle,
        content: editContent,
        tags: editTags,
      });

      if (updated) {
        setSelectedNote(updated);
        await loadNotes();
        toast({
          title: 'Note saved',
          description: 'Your note has been saved successfully.',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to save note.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error saving note:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save note.',
        variant: 'destructive',
      });
    }
    setIsEditing(false);
  };

  const handleDeleteNote = async (id: string) => {
    await deleteNote(id);
    setNotes(prev => prev.filter(n => n.id !== id));
    if (selectedNote?.id === id) {
      setSelectedNote(null);
      setIsEditing(false);
    }
    await loadNotes();
    toast({
      title: 'Note deleted',
      description: 'Your note has been deleted.',
    });
  };

  const handleAddTag = () => {
    if (newTagInput.trim() && !editTags.includes(newTagInput.trim())) {
      setEditTags(prev => [...prev, newTagInput.trim()]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setEditTags(prev => prev.filter(t => t !== tag));
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Notes List */}
      <Card className="w-80 flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5" /> Notes
            </h2>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className={cn('h-8 w-8', viewMode === 'grid' && 'bg-muted')}
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4" />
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
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button onClick={handleCreateNote} className="w-full mt-3" size="sm">
            <Plus className="h-4 w-4 mr-1" /> New Note
          </Button>
        </div>

        {/* Tags filter */}
        {allTags?.length > 0 && (
          <div className="px-4 py-2 border-b border-border">
            <div className="flex flex-wrap gap-1">
              {allTags.map((tag, index) => (
                <Badge
                  key={`${tag}-${index}`}
                  variant={selectedTag === tag ? 'default' : 'secondary'}
                  className="cursor-pointer text-xs"
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Notes list */}
        <ScrollArea className="flex-1 p-2">
          {!filteredNotes || filteredNotes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No notes yet. Create one to get started!
            </p>
          ) : (
            <div className={cn(
              viewMode === 'grid' ? 'grid grid-cols-1 gap-2' : 'space-y-2'
            )}>
              {filteredNotes?.map((note, index) => (
                <div
                  key={note.id || `${note.title || 'note'}-${note.createdAt ? new Date(note.createdAt).getTime() : 'na'}-${index}`}
                  className={cn(
                    'p-3 rounded-lg cursor-pointer group border border-transparent transition-colors',
                    selectedNote?.id === note.id
                      ? 'bg-primary/20 border-primary/50'
                      : 'bg-card hover:bg-muted'
                  )}
                  onClick={() => handleSelectNote(note)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{note.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {note.updatedAt && !isNaN(new Date(note.updatedAt).getTime())
                          ? format(new Date(note.updatedAt), 'MMM d, yyyy')
                          : 'Unknown'
                        }
                      </p>
                      {note.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {note.tags.slice(0, 2).map((tag, index) => (
                            <Badge key={`${tag}-${index}`} variant="outline" className="text-xs py-0">
                              {tag}
                            </Badge>
                          ))}
                          {note.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs py-0">
                              +{note.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNote(note.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* Note Editor */}
      <Card className="flex-1 flex flex-col">
        {selectedNote ? (
          <>
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                {isEditing ? (
                  <Input
                    value={editTitle || ''}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Note title..."
                    className="text-lg font-semibold border-0 p-0 h-auto focus-visible:ring-0"
                  />
                ) : (
                  <h2 className="text-lg font-semibold">{selectedNote.title}</h2>
                )}
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleSaveNote}>
                        Save
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => setIsEditing(true)}>
                      Edit
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Last updated {selectedNote?.updatedAt && !isNaN(new Date(selectedNote.updatedAt).getTime()) 
                  ? format(new Date(selectedNote.updatedAt), 'MMM d, yyyy h:mm a')
                  : 'Unknown'
                }
              </p>
            </div>

            {isEditing ? (
              <>
                {/* Tags editor */}
                <div className="px-4 py-2 border-b border-border">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    {editTags?.map((tag, index) => (
                      <Badge key={`${tag}-${index}`} variant="secondary" className="gap-1">
                        {tag}
                        <button onClick={() => handleRemoveTag(tag)}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )) || []}
                    <Input
                      value={newTagInput || ''}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                      placeholder="Add tag..."
                      className="w-24 h-6 text-xs"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-hidden">
                  <RichTextEditor
                    content={editContent}
                    onChange={setEditContent}
                    placeholder="Start writing your note..."
                    className="h-full border-0 rounded-none"
                  />
                </div>
              </>
            ) : (
              <>
                {selectedNote?.tags?.length > 0 && (
                  <div className="px-4 py-2 border-b border-border">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      {selectedNote?.tags?.map((tag, index) => (
                        <Badge key={`${tag}-${index}`} variant="secondary">{tag}</Badge>
                      )) || []}
                    </div>
                  </div>
                )}
                <ScrollArea className="flex-1 p-4">
                  <div
                    className="prose prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: selectedNote.content || '<p class="text-muted-foreground">No content yet. Click Edit to start writing.</p>' }}
                  />
                </ScrollArea>
              </>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Select a note</h3>
              <p className="text-sm text-muted-foreground">
                Choose a note from the list or create a new one
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
