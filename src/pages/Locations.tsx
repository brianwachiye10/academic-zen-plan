import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { DataService } from '@/services/dataService';
import { useAuth } from '@/contexts/AuthContext';
import { Location, CheckIn } from '@/types';
import { MapPin, Star, Plus, Navigation, Clock, Wifi, Zap, Printer, Users, Sun, Coffee, CheckCircle, TrendingUp, Calendar as CalendarIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function Locations() {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [activeCheckIn, setActiveCheckIn] = useState<CheckIn | null>(null);
  const [loading, setLoading] = useState(true);

  // New location form
  const [newLocation, setNewLocation] = useState<Partial<Location>>({
    name: '',
    type: 'on_campus',
    address: '',
    amenities: {
      wifi: true,
      wifiQuality: 3,
      powerOutlets: 'plentiful',
      printing: false,
      whiteboard: false,
      seating: 'comfortable',
      naturalLight: true,
      foodAllowed: true,
    },
    capacity: 'solo',
    noiseLevel: 'quiet',
    bestFor: [],
    personalNotes: '',
    photos: [],
    isFavorite: false,
    checkInCount: 0,
    totalStudyHours: 0,
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const [locationsData, checkInsData] = await Promise.all([
        DataService.getLocations(),
        DataService.getCheckIns()
      ]);
      
      setLocations(locationsData);
      setCheckIns(checkInsData);
      
      // Check if there's an active check-in
      const active = checkInsData.find(c => !c.endTime);
      setActiveCheckIn(active || null);
    } catch (error) {
      console.error('Error loading locations data:', error);
      toast({ title: 'Error', description: 'Failed to load locations', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addLocation = async () => {
    if (!newLocation.name || !newLocation.address) {
      toast({ title: 'Error', description: 'Please fill in name and address', variant: 'destructive' });
      return;
    }

    const location: Location = {
      id: crypto.randomUUID(),
      name: newLocation.name,
      nickname: newLocation.nickname,
      type: newLocation.type as any,
      address: newLocation.address,
      building: newLocation.building,
      roomNumber: newLocation.roomNumber,
      mapLink: newLocation.mapLink,
      operatingHours: newLocation.operatingHours,
      amenities: newLocation.amenities!,
      capacity: newLocation.capacity as any,
      noiseLevel: newLocation.noiseLevel as any,
      bestFor: newLocation.bestFor || [],
      personalNotes: newLocation.personalNotes || '',
      photos: newLocation.photos || [],
      isFavorite: newLocation.isFavorite || false,
      checkInCount: 0,
      totalStudyHours: 0,
    };

    try {
      await DataService.saveLocation(location);
      setLocations(prev => [...prev, location]);
      
      setNewLocation({
        name: '',
        type: 'on_campus',
        address: '',
        amenities: {
          wifi: true,
          wifiQuality: 3,
          powerOutlets: 'plentiful',
          printing: false,
          whiteboard: false,
          seating: 'comfortable',
          naturalLight: true,
          foodAllowed: true,
        },
        capacity: 'solo',
        noiseLevel: 'quiet',
        bestFor: [],
        personalNotes: '',
        photos: [],
        isFavorite: false,
        checkInCount: 0,
        totalStudyHours: 0,
      });

      toast({ title: 'Success', description: 'Location added successfully' });
    } catch (error) {
      console.error('Error saving location:', error);
      toast({ title: 'Error', description: 'Failed to save location', variant: 'destructive' });
    }
  };

  const toggleFavorite = async (locationId: string) => {
    const location = locations.find(l => l.id === locationId);
    if (!location) return;
    
    const updatedLocation = { ...location, isFavorite: !location.isFavorite };
    
    try {
      await DataService.saveLocation(updatedLocation);
      setLocations(prev => prev.map(l => l.id === locationId ? updatedLocation : l));
    } catch (error) {
      console.error('Error updating location:', error);
      toast({ title: 'Error', description: 'Failed to update favorite', variant: 'destructive' });
    }
  };

  const checkInToLocation = async (locationId: string) => {
    if (activeCheckIn) {
      toast({ title: 'Already checked in', description: 'Please check out first', variant: 'destructive' });
      return;
    }

    const checkIn: CheckIn = {
      id: crypto.randomUUID(),
      locationId,
      startTime: new Date(),
      notes: ''
    };

    try {
      await DataService.saveCheckIn(checkIn);
      setCheckIns(prev => [...prev, checkIn]);
      setActiveCheckIn(checkIn);

      // Update location check-in count
      const location = locations.find(l => l.id === locationId);
      if (location) {
        const updatedLocation = { 
          ...location, 
          checkInCount: location.checkInCount + 1, 
          lastVisited: new Date() 
        };
        await DataService.saveLocation(updatedLocation);
        setLocations(prev => prev.map(l => l.id === locationId ? updatedLocation : l));
      }

      toast({ title: 'Checked In', description: 'Study session started at this location' });
    } catch (error) {
      console.error('Error checking in:', error);
      toast({ title: 'Error', description: 'Failed to check in', variant: 'destructive' });
    }
  };

  const checkOutFromLocation = async (productivityRating: number, sessionNotes: string) => {
    if (!activeCheckIn) return;

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - activeCheckIn.startTime.getTime()) / (1000 * 60)); // minutes

    const updatedCheckIn: CheckIn = {
      ...activeCheckIn,
      endTime,
      notes: sessionNotes
    };

    try {
      await DataService.saveCheckIn(updatedCheckIn);
      setCheckIns(prev => prev.map(c => c.id === activeCheckIn.id ? updatedCheckIn : c));

      // Update location stats
      const location = locations.find(l => l.id === activeCheckIn.locationId);
      if (location) {
        const newTotalHours = location.totalStudyHours + duration;
        const newProductivityScore = location.productivityScore
          ? (location.productivityScore + productivityRating) / 2
          : productivityRating;

        const updatedLocation = {
          ...location,
          totalStudyHours: newTotalHours,
          productivityScore: newProductivityScore
        };
        await DataService.saveLocation(updatedLocation);
        setLocations(prev => prev.map(l => l.id === activeCheckIn.locationId ? updatedLocation : l));
      }

      setActiveCheckIn(null);
      toast({ 
        title: 'Checked Out', 
        description: `${duration} minutes logged. Great work!` 
      });
    } catch (error) {
      console.error('Error checking out:', error);
      toast({ title: 'Error', description: 'Failed to check out', variant: 'destructive' });
    }
  };

  const handleDeleteLocation = async (locationId: string) => {
    try {
      await DataService.deleteLocation(locationId);
      setLocations(prev => prev.filter(l => l.id !== locationId));
      toast({ title: 'Deleted', description: 'Location removed' });
    } catch (error) {
      console.error('Error deleting location:', error);
      toast({ title: 'Error', description: 'Failed to delete location', variant: 'destructive' });
    }
  };

  const getLocationsByType = (type: string) => {
    if (type === 'all') return locations;
    if (type === 'favorites') return locations.filter(l => l.isFavorite);
    return locations.filter(l => l.type === type);
  };

  const getTopLocations = () => {
    return [...locations]
      .sort((a, b) => (b.productivityScore || 0) - (a.productivityScore || 0))
      .slice(0, 5);
  };

  const getMostVisited = () => {
    return [...locations]
      .sort((a, b) => b.checkInCount - a.checkInCount)
      .slice(0, 5);
  };

  const filteredLocations = getLocationsByType(activeTab);
  const favoriteLocations = locations.filter(l => l.isFavorite).slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Favorite Locations</h1>
        <p className="text-muted-foreground">Manage your study spots and track productivity by location</p>
      </div>

      {/* Active Check-in Banner */}
      {activeCheckIn && (
        <Card className="border-primary">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg mb-1">
                  Currently at: {locations.find(l => l.id === activeCheckIn.locationId)?.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Checked in at {new Date(activeCheckIn.startTime).toLocaleTimeString()}
                </p>
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Check Out</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Check Out</DialogTitle>
                    <DialogDescription>How was your study session?</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Productivity Rating (1-5)</Label>
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        id="productivityRating"
                        placeholder="5 = Very productive"
                        defaultValue="3"
                      />
                    </div>
                    <div>
                      <Label>Session Notes</Label>
                      <Textarea
                        id="sessionNotes"
                        placeholder="How was the location? Any notes for next time?"
                      />
                    </div>
                    <Button
                      onClick={() => {
                        const rating = parseInt((document.getElementById('productivityRating') as HTMLInputElement)?.value || '3');
                        const notes = (document.getElementById('sessionNotes') as HTMLTextAreaElement)?.value || '';
                        checkOutFromLocation(rating, notes);
                      }}
                      className="w-full"
                    >
                      Complete Check-out
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Locations</p>
                <p className="text-2xl font-bold">{locations.length}</p>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Favorites</p>
                <p className="text-2xl font-bold">{locations.filter(l => l.isFavorite).length}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Check-ins</p>
                <p className="text-2xl font-bold">{checkIns.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Study Hours</p>
                <p className="text-2xl font-bold">
                  {Math.floor(locations.reduce((sum, l) => sum + l.totalStudyHours, 0) / 60)}h
                </p>
              </div>
              <Clock className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Favorites Bar */}
      {favoriteLocations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              Quick Access Favorites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {favoriteLocations.map(location => (
                <Card key={location.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-2">{location.nickname || location.name}</h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-muted-foreground">{location.type.replace('_', ' ')}</p>
                      {location.productivityScore && (
                        <Badge variant="outline" className="text-xs">
                          ⭐ {location.productivityScore.toFixed(1)}/5
                        </Badge>
                      )}
                      <div className="flex gap-2 mt-3">
                        {location.mapLink && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(location.mapLink, '_blank')}
                            className="flex-1"
                          >
                            <Navigation className="h-3 w-3 mr-1" />
                            Directions
                          </Button>
                        )}
                        <Button
                          size="sm"
                          onClick={() => checkInToLocation(location.id)}
                          disabled={!!activeCheckIn}
                          className="flex-1"
                        >
                          Check In
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all">All Locations</TabsTrigger>
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="manage">Add Location</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* All Locations Tab */}
        <TabsContent value="all" className="space-y-4">
          <div className="flex gap-2 mb-4">
            <Button variant="outline" onClick={() => setActiveTab('all')} size="sm">All</Button>
            <Button variant="outline" onClick={() => setActiveTab('on_campus')} size="sm">On Campus</Button>
            <Button variant="outline" onClick={() => setActiveTab('off_campus')} size="sm">Off Campus</Button>
            <Button variant="outline" onClick={() => setActiveTab('home')} size="sm">Home</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLocations.map(location => (
              <Card key={location.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {location.name}
                        {location.isFavorite && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                      </CardTitle>
                      {location.nickname && (
                        <p className="text-sm text-muted-foreground">"{location.nickname}"</p>
                      )}
                      <div className="flex gap-2 mt-2">
                        <Badge variant="secondary">{location.type.replace('_', ' ')}</Badge>
                        <Badge variant="outline">{location.noiseLevel}</Badge>
                        <Badge variant="outline">{location.capacity}</Badge>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleFavorite(location.id)}
                    >
                      <Star className={`h-4 w-4 ${location.isFavorite ? 'fill-yellow-500 text-yellow-500' : ''}`} />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm">{location.address}</p>
                    
                    {/* Amenities Icons */}
                    <div className="flex gap-2 flex-wrap">
                      {location.amenities.wifi && (
                        <Badge variant="outline" className="text-xs">
                          <Wifi className="h-3 w-3 mr-1" />
                          WiFi {location.amenities.wifiQuality}/5
                        </Badge>
                      )}
                      {location.amenities.powerOutlets !== 'none' && (
                        <Badge variant="outline" className="text-xs">
                          <Zap className="h-3 w-3 mr-1" />
                          {location.amenities.powerOutlets}
                        </Badge>
                      )}
                      {location.amenities.printing && (
                        <Badge variant="outline" className="text-xs">
                          <Printer className="h-3 w-3 mr-1" />
                          Printing
                        </Badge>
                      )}
                      {location.amenities.naturalLight && (
                        <Badge variant="outline" className="text-xs">
                          <Sun className="h-3 w-3 mr-1" />
                          Natural Light
                        </Badge>
                      )}
                      {location.amenities.foodAllowed && (
                        <Badge variant="outline" className="text-xs">
                          <Coffee className="h-3 w-3 mr-1" />
                          Food OK
                        </Badge>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">Check-ins</p>
                        <p className="font-semibold">{location.checkInCount}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Study Hours</p>
                        <p className="font-semibold">{Math.floor(location.totalStudyHours / 60)}h</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Productivity</p>
                        <p className="font-semibold">
                          {location.productivityScore ? `${location.productivityScore.toFixed(1)}/5` : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {location.personalNotes && (
                      <p className="text-sm p-3 bg-muted rounded-md">{location.personalNotes}</p>
                    )}

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => checkInToLocation(location.id)}
                        disabled={!!activeCheckIn}
                        className="flex-1"
                      >
                        <MapPin className="h-4 w-4 mr-1" />
                        Check In
                      </Button>
                      {location.mapLink && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(location.mapLink, '_blank')}
                        >
                          <Navigation className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteLocation(location.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredLocations.length === 0 && (
              <Card className="col-span-2">
                <CardContent className="p-12 text-center text-muted-foreground">
                  <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No locations yet. Add your first study spot!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Favorites Tab */}
        <TabsContent value="favorites">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {locations.filter(l => l.isFavorite).map(location => (
              <Card key={location.id}>
                <CardHeader>
                  <CardTitle>{location.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{location.address}</p>
                  <Button onClick={() => checkInToLocation(location.id)} disabled={!!activeCheckIn}>
                    Check In
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Add Location Tab */}
        <TabsContent value="manage" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add New Location</CardTitle>
              <CardDescription>Add a new study spot to your collection</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <Label>Location Name *</Label>
                    <Input
                      value={newLocation.name}
                      onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                      placeholder="University Library"
                    />
                  </div>

                  <div>
                    <Label>Nickname</Label>
                    <Input
                      value={newLocation.nickname}
                      onChange={(e) => setNewLocation({ ...newLocation, nickname: e.target.value })}
                      placeholder="The Quiet Corner"
                    />
                  </div>

                  <div>
                    <Label>Type</Label>
                    <Select
                      value={newLocation.type}
                      onValueChange={(value: any) => setNewLocation({ ...newLocation, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="on_campus">On Campus</SelectItem>
                        <SelectItem value="off_campus">Off Campus</SelectItem>
                        <SelectItem value="home">Home</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Address *</Label>
                    <Input
                      value={newLocation.address}
                      onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                      placeholder="123 Campus Drive"
                    />
                  </div>

                  <div>
                    <Label>Building / Room</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={newLocation.building}
                        onChange={(e) => setNewLocation({ ...newLocation, building: e.target.value })}
                        placeholder="Building A"
                      />
                      <Input
                        value={newLocation.roomNumber}
                        onChange={(e) => setNewLocation({ ...newLocation, roomNumber: e.target.value })}
                        placeholder="Room 204"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Map Link (Google Maps, etc.)</Label>
                    <Input
                      value={newLocation.mapLink}
                      onChange={(e) => setNewLocation({ ...newLocation, mapLink: e.target.value })}
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Noise Level</Label>
                    <Select
                      value={newLocation.noiseLevel}
                      onValueChange={(value: any) => setNewLocation({ ...newLocation, noiseLevel: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="silent">Silent</SelectItem>
                        <SelectItem value="quiet">Quiet</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="noisy">Noisy</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Capacity</Label>
                    <Select
                      value={newLocation.capacity}
                      onValueChange={(value: any) => setNewLocation({ ...newLocation, capacity: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="solo">Solo</SelectItem>
                        <SelectItem value="small_group">Small Group (2-4)</SelectItem>
                        <SelectItem value="large_group">Large Group (5+)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Amenities</Label>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={newLocation.amenities?.wifi}
                          onCheckedChange={(checked) => setNewLocation({
                            ...newLocation,
                            amenities: { ...newLocation.amenities!, wifi: checked as boolean }
                          })}
                        />
                        <label className="text-sm">WiFi Available</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={newLocation.amenities?.naturalLight}
                          onCheckedChange={(checked) => setNewLocation({
                            ...newLocation,
                            amenities: { ...newLocation.amenities!, naturalLight: checked as boolean }
                          })}
                        />
                        <label className="text-sm">Natural Light</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={newLocation.amenities?.printing}
                          onCheckedChange={(checked) => setNewLocation({
                            ...newLocation,
                            amenities: { ...newLocation.amenities!, printing: checked as boolean }
                          })}
                        />
                        <label className="text-sm">Printing Available</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={newLocation.amenities?.foodAllowed}
                          onCheckedChange={(checked) => setNewLocation({
                            ...newLocation,
                            amenities: { ...newLocation.amenities!, foodAllowed: checked as boolean }
                          })}
                        />
                        <label className="text-sm">Food Allowed</label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label>Personal Notes</Label>
                    <Textarea
                      value={newLocation.personalNotes}
                      onChange={(e) => setNewLocation({ ...newLocation, personalNotes: e.target.value })}
                      placeholder="Best seat is by the window. WiFi password is on the board..."
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={newLocation.isFavorite}
                      onCheckedChange={(checked) => setNewLocation({ ...newLocation, isFavorite: checked as boolean })}
                    />
                    <label className="text-sm font-medium">Add to Favorites</label>
                  </div>
                </div>
              </div>

              <Button onClick={addLocation} className="mt-6">
                <Plus className="h-4 w-4 mr-2" />
                Add Location
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Top Productive Locations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {getTopLocations().map((location, index) => (
                    <div key={location.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold text-muted-foreground">#{index + 1}</span>
                        <div>
                          <p className="font-medium">{location.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {Math.floor(location.totalStudyHours / 60)}h studied
                          </p>
                        </div>
                      </div>
                      {location.productivityScore && (
                        <Badge>{location.productivityScore.toFixed(1)}/5</Badge>
                      )}
                    </div>
                  ))}
                  {getTopLocations().length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      No productivity data yet. Check in to locations to see analytics!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Most Visited
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {getMostVisited().map((location, index) => (
                    <div key={location.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold text-muted-foreground">#{index + 1}</span>
                        <div>
                          <p className="font-medium">{location.name}</p>
                          <p className="text-sm text-muted-foreground">{location.type.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <Badge variant="outline">{location.checkInCount} visits</Badge>
                    </div>
                  ))}
                  {getMostVisited().length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      No check-in data yet. Start checking in to track your patterns!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Check-ins</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {checkIns.slice(-10).reverse().map(checkIn => {
                  const location = locations.find(l => l.id === checkIn.locationId);
                  const duration = checkIn.endTime
                    ? Math.floor((checkIn.endTime.getTime() - checkIn.startTime.getTime()) / (1000 * 60))
                    : null;

                  return (
                    <div key={checkIn.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                      <div>
                        <p className="font-medium">{location?.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(checkIn.startTime).toLocaleString()}
                        </p>
                      </div>
                      {duration !== null ? (
                        <Badge>{duration} min</Badge>
                      ) : (
                        <Badge variant="outline">Active</Badge>
                      )}
                    </div>
                  );
                })}
                {checkIns.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No check-ins yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
