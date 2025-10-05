import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Heart, Share2, BookOpen, Plus, Search, Star, Sparkles, Filter, Shuffle, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { BibleVerse, MotivationalQuote, VerseReflection, VerseCollection, BibleTranslation, VerseTheme } from '@/types';
import { getBibleVerses, saveBibleVerses, getMotivationalQuotes, saveMotivationalQuotes, getVerseReflections, saveVerseReflections, getVerseCollections, saveVerseCollections, getInspirationPreferences, saveInspirationPreferences } from '@/lib/storage';
import { defaultBibleVerses, defaultMotivationalQuotes } from '@/lib/verseData';

export default function Inspiration() {
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [quotes, setQuotes] = useState<MotivationalQuote[]>([]);
  const [reflections, setReflections] = useState<VerseReflection[]>([]);
  const [collections, setCollections] = useState<VerseCollection[]>([]);
  const [preferences, setPreferences] = useState(getInspirationPreferences());
  
  const [selectedVerse, setSelectedVerse] = useState<BibleVerse | null>(null);
  const [dailyVerse, setDailyVerse] = useState<BibleVerse | null>(null);
  const [dailyQuote, setDailyQuote] = useState<MotivationalQuote | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTheme, setFilterTheme] = useState<VerseTheme | 'all'>('all');
  
  const [newReflection, setNewReflection] = useState('');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    let loadedVerses = getBibleVerses();
    
    // Initialize with default verses if empty
    if (loadedVerses.length === 0) {
      loadedVerses = defaultBibleVerses.map(v => ({
        ...v,
        isFavorite: false,
        timesViewed: 0,
      }));
      saveBibleVerses(loadedVerses);
    }

    let loadedQuotes = getMotivationalQuotes();
    if (loadedQuotes.length === 0) {
      loadedQuotes = defaultMotivationalQuotes.map(q => ({
        ...q,
        isFavorite: false,
        timesViewed: 0,
      }));
      saveMotivationalQuotes(loadedQuotes);
    }

    setVerses(loadedVerses);
    setQuotes(loadedQuotes);
    setReflections(getVerseReflections());
    setCollections(getVerseCollections());

    // Set daily verse and quote
    const today = new Date().toDateString();
    const savedDaily = localStorage.getItem('daily_verse_date');
    
    if (savedDaily !== today) {
      const randomVerse = loadedVerses[Math.floor(Math.random() * loadedVerses.length)];
      const randomQuote = loadedQuotes[Math.floor(Math.random() * loadedQuotes.length)];
      setDailyVerse(randomVerse);
      setDailyQuote(randomQuote);
      localStorage.setItem('daily_verse_date', today);
      localStorage.setItem('daily_verse_id', randomVerse.id);
      localStorage.setItem('daily_quote_id', randomQuote.id);
    } else {
      const savedVerseId = localStorage.getItem('daily_verse_id');
      const savedQuoteId = localStorage.getItem('daily_quote_id');
      setDailyVerse(loadedVerses.find(v => v.id === savedVerseId) || loadedVerses[0]);
      setDailyQuote(loadedQuotes.find(q => q.id === savedQuoteId) || loadedQuotes[0]);
    }
  };

  const toggleFavoriteVerse = (verseId: string) => {
    const updated = verses.map(v =>
      v.id === verseId ? { ...v, isFavorite: !v.isFavorite } : v
    );
    setVerses(updated);
    saveBibleVerses(updated);
    toast.success(updated.find(v => v.id === verseId)?.isFavorite ? 'Added to favorites' : 'Removed from favorites');
  };

  const toggleFavoriteQuote = (quoteId: string) => {
    const updated = quotes.map(q =>
      q.id === quoteId ? { ...q, isFavorite: !q.isFavorite } : q
    );
    setQuotes(updated);
    saveMotivationalQuotes(updated);
    toast.success(updated.find(q => q.id === quoteId)?.isFavorite ? 'Added to favorites' : 'Removed from favorites');
  };

  const addReflection = (verseId: string) => {
    if (!newReflection.trim()) return;

    const reflection: VerseReflection = {
      id: `reflection-${Date.now()}`,
      verseId,
      date: new Date(),
      reflectionText: newReflection,
      isPrivate: true,
    };

    const updated = [...reflections, reflection];
    setReflections(updated);
    saveVerseReflections(updated);
    setNewReflection('');
    toast.success('Reflection saved');
  };

  const createCollection = () => {
    if (!newCollectionName.trim()) return;

    const collection: VerseCollection = {
      id: `collection-${Date.now()}`,
      name: newCollectionName,
      description: newCollectionDesc,
      verseIds: [],
      createdDate: new Date(),
      isPublic: false,
    };

    const updated = [...collections, collection];
    setCollections(updated);
    saveVerseCollections(updated);
    setNewCollectionName('');
    setNewCollectionDesc('');
    toast.success('Collection created');
  };

  const addToCollection = (verseId: string, collectionId: string) => {
    const updated = collections.map(c =>
      c.id === collectionId && !c.verseIds.includes(verseId)
        ? { ...c, verseIds: [...c.verseIds, verseId] }
        : c
    );
    setCollections(updated);
    saveVerseCollections(updated);
    toast.success('Added to collection');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Copied to clipboard');
  };

  const getRandomVerse = () => {
    const randomVerse = verses[Math.floor(Math.random() * verses.length)];
    setSelectedVerse(randomVerse);
  };

  const filteredVerses = verses.filter(v => {
    const matchesSearch = v.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.reference.book.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTheme = filterTheme === 'all' || v.themes.includes(filterTheme);
    return matchesSearch && matchesTheme;
  });

  const favoriteVerses = verses.filter(v => v.isFavorite);
  const favoriteQuotes = quotes.filter(q => q.isFavorite);

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inspiration & Encouragement</h1>
          <p className="text-muted-foreground">Daily wisdom and motivation for your journey</p>
        </div>
        <Button onClick={getRandomVerse} variant="outline" size="sm">
          <Shuffle className="w-4 h-4 mr-2" />
          Random Verse
        </Button>
      </div>

      {/* Daily Verse & Quote */}
      <div className="grid md:grid-cols-2 gap-4">
        {dailyVerse && (
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Verse of the Day
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleFavoriteVerse(dailyVerse.id)}
                >
                  <Heart className={`w-4 h-4 ${dailyVerse.isFavorite ? 'fill-primary text-primary' : ''}`} />
                </Button>
              </div>
              <CardDescription>{dailyVerse.reference.book} {dailyVerse.reference.chapter}:{dailyVerse.reference.verse} ({dailyVerse.translation})</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg leading-relaxed">{dailyVerse.text}</p>
              <div className="flex flex-wrap gap-2">
                {dailyVerse.themes.map(theme => (
                  <Badge key={theme} variant="secondary">{theme}</Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(`${dailyVerse.text} - ${dailyVerse.reference.book} ${dailyVerse.reference.chapter}:${dailyVerse.reference.verse}`)}
                >
                  {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                  Copy
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <BookOpen className="w-4 h-4 mr-2" />
                      Reflect
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Write a Reflection</DialogTitle>
                      <DialogDescription>
                        How does this verse speak to you today?
                      </DialogDescription>
                    </DialogHeader>
                    <Textarea
                      value={newReflection}
                      onChange={(e) => setNewReflection(e.target.value)}
                      placeholder="Share your thoughts..."
                      rows={5}
                    />
                    <Button onClick={() => addReflection(dailyVerse.id)}>
                      Save Reflection
                    </Button>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        )}

        {dailyQuote && (
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-accent" />
                  Quote of the Day
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleFavoriteQuote(dailyQuote.id)}
                >
                  <Heart className={`w-4 h-4 ${dailyQuote.isFavorite ? 'fill-accent text-accent' : ''}`} />
                </Button>
              </div>
              <CardDescription>{dailyQuote.author}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg leading-relaxed italic">"{dailyQuote.text}"</p>
              <div className="flex flex-wrap gap-2">
                {dailyQuote.categories.map(cat => (
                  <Badge key={cat} variant="outline">{cat}</Badge>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(`"${dailyQuote.text}" - ${dailyQuote.author}`)}
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="explore" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="explore">Explore</TabsTrigger>
          <TabsTrigger value="favorites">Favorites ({favoriteVerses.length + favoriteQuotes.length})</TabsTrigger>
          <TabsTrigger value="collections">Collections ({collections.length})</TabsTrigger>
          <TabsTrigger value="reflections">Reflections ({reflections.length})</TabsTrigger>
        </TabsList>

        {/* Explore Tab */}
        <TabsContent value="explore" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search verses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterTheme} onValueChange={(value) => setFilterTheme(value as VerseTheme | 'all')}>
              <SelectTrigger className="w-full md:w-[200px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by theme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Themes</SelectItem>
                <SelectItem value="academic">Academic</SelectItem>
                <SelectItem value="wisdom">Wisdom</SelectItem>
                <SelectItem value="stress">Stress & Anxiety</SelectItem>
                <SelectItem value="perseverance">Perseverance</SelectItem>
                <SelectItem value="discipline">Discipline</SelectItem>
                <SelectItem value="strength">Strength</SelectItem>
                <SelectItem value="purpose">Purpose</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {filteredVerses.map(verse => (
                <Card key={verse.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{verse.reference.book} {verse.reference.chapter}:{verse.reference.verse}</CardTitle>
                        <CardDescription>{verse.translation}</CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleFavoriteVerse(verse.id)}
                      >
                        <Heart className={`w-4 h-4 ${verse.isFavorite ? 'fill-primary text-primary' : ''}`} />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="leading-relaxed">{verse.text}</p>
                    <div className="flex flex-wrap gap-2">
                      {verse.themes.map(theme => (
                        <Badge key={theme} variant="secondary" className="text-xs">{theme}</Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add to Collection
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Add to Collection</DialogTitle>
                          </DialogHeader>
                          <ScrollArea className="h-[200px]">
                            <div className="space-y-2">
                              {collections.map(collection => (
                                <Button
                                  key={collection.id}
                                  variant="outline"
                                  className="w-full justify-start"
                                  onClick={() => addToCollection(verse.id, collection.id)}
                                >
                                  {collection.name}
                                </Button>
                              ))}
                            </div>
                          </ScrollArea>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Favorites Tab */}
        <TabsContent value="favorites" className="space-y-4">
          <Tabs defaultValue="verses">
            <TabsList>
              <TabsTrigger value="verses">Verses ({favoriteVerses.length})</TabsTrigger>
              <TabsTrigger value="quotes">Quotes ({favoriteQuotes.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="verses">
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {favoriteVerses.map(verse => (
                    <Card key={verse.id}>
                      <CardHeader>
                        <CardTitle className="text-lg">{verse.reference.book} {verse.reference.chapter}:{verse.reference.verse}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="leading-relaxed">{verse.text}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="quotes">
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {favoriteQuotes.map(quote => (
                    <Card key={quote.id}>
                      <CardContent className="pt-6">
                        <p className="text-lg italic mb-2">"{quote.text}"</p>
                        <p className="text-sm text-muted-foreground">— {quote.author}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Collections Tab */}
        <TabsContent value="collections" className="space-y-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Collection
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Collection</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Collection name"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                />
                <Textarea
                  placeholder="Description (optional)"
                  value={newCollectionDesc}
                  onChange={(e) => setNewCollectionDesc(e.target.value)}
                />
                <Button onClick={createCollection}>Create</Button>
              </div>
            </DialogContent>
          </Dialog>

          <ScrollArea className="h-[500px]">
            <div className="space-y-4">
              {collections.map(collection => (
                <Card key={collection.id}>
                  <CardHeader>
                    <CardTitle>{collection.name}</CardTitle>
                    <CardDescription>{collection.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{collection.verseIds.length} verses</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Reflections Tab */}
        <TabsContent value="reflections">
          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {reflections.map(reflection => {
                const verse = verses.find(v => v.id === reflection.verseId);
                return (
                  <Card key={reflection.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {verse?.reference.book} {verse?.reference.chapter}:{verse?.reference.verse}
                      </CardTitle>
                      <CardDescription>
                        {reflection.date.toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="italic text-sm mb-2">"{verse?.text}"</p>
                      <p className="text-muted-foreground mt-4">{reflection.reflectionText}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
