import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Heart, 
  Share2, 
  BookOpen, 
  Plus, 
  Search, 
  Star, 
  Sparkles, 
  Filter, 
  Shuffle, 
  Copy, 
  Check,
  Clock,
  Sun,
  Moon,
  Coffee,
  Sunrise,
  Trash2,
  Edit2,
  BookMarked,
  ChevronRight
} from 'lucide-react';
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
  const [contextVerses, setContextVerses] = useState<BibleVerse[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTheme, setFilterTheme] = useState<VerseTheme | 'all'>('all');
  const [selectedTranslation, setSelectedTranslation] = useState<BibleTranslation>('NIV');
  
  const [newReflection, setNewReflection] = useState('');
  const [editingReflection, setEditingReflection] = useState<VerseReflection | null>(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [viewingCollection, setViewingCollection] = useState<VerseCollection | null>(null);
  
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadData();
    updateContextualSuggestions();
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

  const updateContextualSuggestions = () => {
    const hour = new Date().getHours();
    let loadedVerses = getBibleVerses();
    
    if (loadedVerses.length === 0) {
      loadedVerses = defaultBibleVerses.map(v => ({
        ...v,
        isFavorite: false,
        timesViewed: 0,
      }));
    }
    
    let suggestedThemes: VerseTheme[] = [];
    
    // Morning (5am-9am)
    if (hour >= 5 && hour < 9) {
      suggestedThemes = ['strength', 'purpose', 'wisdom'];
    }
    // Midday (9am-5pm)
    else if (hour >= 9 && hour < 17) {
      suggestedThemes = ['discipline', 'perseverance', 'wisdom'];
    }
    // Evening (5pm-9pm)
    else if (hour >= 17 && hour < 21) {
      suggestedThemes = ['gratitude', 'rest', 'time'];
    }
    // Night (9pm-5am)
    else {
      suggestedThemes = ['rest', 'gratitude', 'strength'];
    }
    
    const contextual = loadedVerses
      .filter(v => v.themes.some(t => suggestedThemes.includes(t)))
      .slice(0, 3);
    
    setContextVerses(contextual);
  };

  const getTimeOfDayIcon = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 9) return <Sunrise className="w-5 h-5" />;
    if (hour >= 9 && hour < 17) return <Sun className="w-5 h-5" />;
    if (hour >= 17 && hour < 21) return <Coffee className="w-5 h-5" />;
    return <Moon className="w-5 h-5" />;
  };

  const getTimeOfDayMessage = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 9) return "Good morning! Start your day with strength.";
    if (hour >= 9 && hour < 17) return "Keep pushing! Stay focused on your goals.";
    if (hour >= 17 && hour < 21) return "Evening reflection time.";
    return "Rest well tonight.";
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

  const updateReflection = () => {
    if (!editingReflection || !newReflection.trim()) return;

    const updated = reflections.map(r =>
      r.id === editingReflection.id
        ? { ...r, reflectionText: newReflection }
        : r
    );
    setReflections(updated);
    saveVerseReflections(updated);
    setEditingReflection(null);
    setNewReflection('');
    toast.success('Reflection updated');
  };

  const deleteReflection = (id: string) => {
    const updated = reflections.filter(r => r.id !== id);
    setReflections(updated);
    saveVerseReflections(updated);
    toast.success('Reflection deleted');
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

  const deleteCollection = (id: string) => {
    const updated = collections.filter(c => c.id !== id);
    setCollections(updated);
    saveVerseCollections(updated);
    toast.success('Collection deleted');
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

  const removeFromCollection = (verseId: string, collectionId: string) => {
    const updated = collections.map(c =>
      c.id === collectionId
        ? { ...c, verseIds: c.verseIds.filter(id => id !== verseId) }
        : c
    );
    setCollections(updated);
    saveVerseCollections(updated);
    toast.success('Removed from collection');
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

  const VerseCard = ({ verse, showCollectionBtn = true }: { verse: BibleVerse; showCollectionBtn?: boolean }) => (
    <Card className="hover:shadow-lg transition-all duration-300 animate-fade-in">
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
            <Heart className={`w-4 h-4 transition-colors ${verse.isFavorite ? 'fill-destructive text-destructive' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="leading-relaxed text-foreground">{verse.text}</p>
        <div className="flex flex-wrap gap-2">
          {verse.themes.map(theme => (
            <Badge key={theme} variant="secondary" className="text-xs">{theme}</Badge>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(`${verse.text} - ${verse.reference.book} ${verse.reference.chapter}:${verse.reference.verse}`)}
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
              <div className="space-y-4">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm italic">{verse.text}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {verse.reference.book} {verse.reference.chapter}:{verse.reference.verse}
                  </p>
                </div>
                <Textarea
                  value={newReflection}
                  onChange={(e) => setNewReflection(e.target.value)}
                  placeholder="Share your thoughts..."
                  rows={5}
                />
                <Button onClick={() => addReflection(verse.id)} className="w-full">
                  Save Reflection
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          {showCollectionBtn && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Collection
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add to Collection</DialogTitle>
                  <DialogDescription>Choose a collection to add this verse to</DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {collections.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No collections yet. Create one first!
                      </p>
                    ) : (
                      collections.map(collection => (
                        <Button
                          key={collection.id}
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => addToCollection(verse.id, collection.id)}
                          disabled={collection.verseIds.includes(verse.id)}
                        >
                          <BookMarked className="w-4 h-4 mr-2" />
                          {collection.name}
                          {collection.verseIds.includes(verse.id) && (
                            <Check className="w-4 h-4 ml-auto text-success" />
                          )}
                        </Button>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Inspiration & Encouragement</h1>
          <p className="text-muted-foreground">Daily wisdom and motivation for your journey</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedTranslation} onValueChange={(v) => setSelectedTranslation(v as BibleTranslation)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NIV">NIV</SelectItem>
              <SelectItem value="KJV">KJV</SelectItem>
              <SelectItem value="ESV">ESV</SelectItem>
              <SelectItem value="NLT">NLT</SelectItem>
              <SelectItem value="MSG">MSG</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={getRandomVerse} variant="outline" size="sm">
            <Shuffle className="w-4 h-4 mr-2" />
            Random
          </Button>
        </div>
      </div>

      {/* Context-Aware Suggestion */}
      <Card className="bg-gradient-to-br from-primary/5 via-accent/5 to-success/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getTimeOfDayIcon()}
            {getTimeOfDayMessage()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            {contextVerses.map((verse, idx) => (
              <Card key={verse.id} className="bg-background/50 backdrop-blur">
                <CardContent className="pt-4">
                  <p className="text-sm font-medium mb-2">{verse.reference.book} {verse.reference.chapter}:{verse.reference.verse}</p>
                  <p className="text-xs line-clamp-3">{verse.text}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => setSelectedVerse(verse)}
                  >
                    Read More
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Daily Verse & Quote */}
      <div className="grid md:grid-cols-2 gap-4">
        {dailyVerse && (
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 hover:shadow-xl transition-shadow">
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
                  <Heart className={`w-4 h-4 ${dailyVerse.isFavorite ? 'fill-destructive text-destructive' : ''}`} />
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
                    <div className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm italic">{dailyVerse.text}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {dailyVerse.reference.book} {dailyVerse.reference.chapter}:{dailyVerse.reference.verse}
                        </p>
                      </div>
                      <Textarea
                        value={newReflection}
                        onChange={(e) => setNewReflection(e.target.value)}
                        placeholder="Share your thoughts..."
                        rows={5}
                      />
                      <Button onClick={() => addReflection(dailyVerse.id)} className="w-full">
                        Save Reflection
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        )}

        {dailyQuote && (
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20 hover:shadow-xl transition-shadow">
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
                  <Heart className={`w-4 h-4 ${dailyQuote.isFavorite ? 'fill-destructive text-destructive' : ''}`} />
                </Button>
              </div>
              <CardDescription>{dailyQuote.author}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg leading-relaxed italic">&ldquo;{dailyQuote.text}&rdquo;</p>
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

      {/* Random Verse Dialog */}
      {selectedVerse && (
        <Dialog open={!!selectedVerse} onOpenChange={() => setSelectedVerse(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedVerse.reference.book} {selectedVerse.reference.chapter}:{selectedVerse.reference.verse}</DialogTitle>
              <DialogDescription>{selectedVerse.translation}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-lg leading-relaxed">{selectedVerse.text}</p>
              <div className="flex flex-wrap gap-2">
                {selectedVerse.themes.map(theme => (
                  <Badge key={theme} variant="secondary">{theme}</Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => toggleFavoriteVerse(selectedVerse.id)}
                >
                  <Heart className={`w-4 h-4 mr-2 ${selectedVerse.isFavorite ? 'fill-destructive text-destructive' : ''}`} />
                  {selectedVerse.isFavorite ? 'Unfavorite' : 'Favorite'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => copyToClipboard(`${selectedVerse.text} - ${selectedVerse.reference.book} ${selectedVerse.reference.chapter}:${selectedVerse.reference.verse}`)}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="explore" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="explore">
            <Search className="w-4 h-4 mr-2" />
            Explore
          </TabsTrigger>
          <TabsTrigger value="favorites">
            <Heart className="w-4 h-4 mr-2" />
            Favorites ({favoriteVerses.length + favoriteQuotes.length})
          </TabsTrigger>
          <TabsTrigger value="collections">
            <BookMarked className="w-4 h-4 mr-2" />
            Collections ({collections.length})
          </TabsTrigger>
          <TabsTrigger value="reflections">
            <BookOpen className="w-4 h-4 mr-2" />
            Reflections ({reflections.length})
          </TabsTrigger>
        </TabsList>

        {/* Explore Tab */}
        <TabsContent value="explore" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search verses by text or reference..."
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
                <SelectItem value="time">Time Management</SelectItem>
                <SelectItem value="rest">Rest & Balance</SelectItem>
                <SelectItem value="gratitude">Gratitude</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="text-sm text-muted-foreground">
            Found {filteredVerses.length} verses
          </div>

          <ScrollArea className="h-[600px]">
            <div className="space-y-4 pr-4">
              {filteredVerses.length === 0 ? (
                <Card className="p-12 text-center">
                  <Search className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No verses found matching your criteria</p>
                </Card>
              ) : (
                filteredVerses.map(verse => (
                  <VerseCard key={verse.id} verse={verse} />
                ))
              )}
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
                <div className="space-y-4 pr-4">
                  {favoriteVerses.length === 0 ? (
                    <Card className="p-12 text-center">
                      <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">No favorite verses yet</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        Click the heart icon on any verse to add it to favorites
                      </p>
                    </Card>
                  ) : (
                    favoriteVerses.map(verse => (
                      <VerseCard key={verse.id} verse={verse} />
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="quotes">
              <ScrollArea className="h-[600px]">
                <div className="space-y-4 pr-4">
                  {favoriteQuotes.length === 0 ? (
                    <Card className="p-12 text-center">
                      <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">No favorite quotes yet</p>
                    </Card>
                  ) : (
                    favoriteQuotes.map(quote => (
                      <Card key={quote.id} className="hover:shadow-lg transition-shadow">
                        <CardContent className="pt-6 space-y-3">
                          <p className="text-lg italic">&ldquo;{quote.text}&rdquo;</p>
                          <p className="text-sm text-muted-foreground">— {quote.author}</p>
                          <div className="flex flex-wrap gap-2">
                            {quote.categories.map(cat => (
                              <Badge key={cat} variant="outline" className="text-xs">{cat}</Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleFavoriteQuote(quote.id)}
                            >
                              <Heart className="w-4 h-4 mr-2 fill-destructive text-destructive" />
                              Unfavorite
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(`"${quote.text}" - ${quote.author}`)}
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Copy
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Collections Tab */}
        <TabsContent value="collections" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">My Collections</h3>
              <p className="text-sm text-muted-foreground">Organize your favorite verses</p>
            </div>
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
                  <DialogDescription>Organize verses by theme or purpose</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Collection Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., Exam Motivation"
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="desc">Description (Optional)</Label>
                    <Textarea
                      id="desc"
                      placeholder="What is this collection for?"
                      value={newCollectionDesc}
                      onChange={(e) => setNewCollectionDesc(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <Button onClick={createCollection} className="w-full">
                    Create Collection
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <ScrollArea className="h-[500px]">
            <div className="space-y-4 pr-4">
              {collections.length === 0 ? (
                <Card className="p-12 text-center">
                  <BookMarked className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-2">No collections yet</p>
                  <p className="text-sm text-muted-foreground">
                    Create collections to organize verses by theme
                  </p>
                </Card>
              ) : (
                collections.map(collection => (
                  <Card key={collection.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="flex items-center gap-2">
                            <BookMarked className="w-5 h-5 text-primary" />
                            {collection.name}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {collection.description || 'No description'}
                          </CardDescription>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteCollection(collection.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                          {collection.verseIds.length} verse{collection.verseIds.length !== 1 ? 's' : ''}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingCollection(collection)}
                        >
                          View
                          <ChevronRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Created {format(new Date(collection.createdDate), 'MMM d, yyyy')}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>

          {/* View Collection Dialog */}
          {viewingCollection && (
            <Dialog open={!!viewingCollection} onOpenChange={() => setViewingCollection(null)}>
              <DialogContent className="max-w-3xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>{viewingCollection.name}</DialogTitle>
                  <DialogDescription>{viewingCollection.description}</DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-4 pr-4">
                    {viewingCollection.verseIds.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>This collection is empty</p>
                        <p className="text-sm mt-2">Add verses from the Explore tab</p>
                      </div>
                    ) : (
                      viewingCollection.verseIds.map(verseId => {
                        const verse = verses.find(v => v.id === verseId);
                        if (!verse) return null;
                        return (
                          <Card key={verse.id} className="relative">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-2 right-2"
                              onClick={() => removeFromCollection(verse.id, viewingCollection.id)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                            <CardHeader>
                              <CardTitle className="text-lg pr-8">
                                {verse.reference.book} {verse.reference.chapter}:{verse.reference.verse}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <p className="leading-relaxed">{verse.text}</p>
                            </CardContent>
                          </Card>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}
        </TabsContent>

        {/* Reflections Tab */}
        <TabsContent value="reflections" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold">My Reflections</h3>
            <p className="text-sm text-muted-foreground">Personal thoughts on verses</p>
          </div>

          <ScrollArea className="h-[600px]">
            <div className="space-y-4 pr-4">
              {reflections.length === 0 ? (
                <Card className="p-12 text-center">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-2">No reflections yet</p>
                  <p className="text-sm text-muted-foreground">
                    Write your first reflection on any verse
                  </p>
                </Card>
              ) : (
                reflections
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map(reflection => {
                    const verse = verses.find(v => v.id === reflection.verseId);
                    return (
                      <Card key={reflection.id} className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-lg">
                                {verse?.reference.book} {verse?.reference.chapter}:{verse?.reference.verse}
                              </CardTitle>
                              <CardDescription>
                                {format(new Date(reflection.date), 'MMMM d, yyyy')} at {format(new Date(reflection.date), 'h:mm a')}
                              </CardDescription>
                            </div>
                            <div className="flex gap-1">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setEditingReflection(reflection);
                                      setNewReflection(reflection.reflectionText);
                                    }}
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Edit Reflection</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="p-3 bg-muted rounded-lg">
                                      <p className="text-sm italic">{verse?.text}</p>
                                      <p className="text-xs text-muted-foreground mt-2">
                                        {verse?.reference.book} {verse?.reference.chapter}:{verse?.reference.verse}
                                      </p>
                                    </div>
                                    <Textarea
                                      value={newReflection}
                                      onChange={(e) => setNewReflection(e.target.value)}
                                      rows={5}
                                    />
                                    <Button onClick={updateReflection} className="w-full">
                                      Update Reflection
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteReflection(reflection.id)}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="p-3 bg-muted/50 rounded-lg">
                            <p className="text-sm italic text-muted-foreground">&ldquo;{verse?.text}&rdquo;</p>
                          </div>
                          <Separator />
                          <div>
                            <p className="text-sm font-medium mb-2">My Reflection:</p>
                            <p className="text-muted-foreground">{reflection.reflectionText}</p>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
