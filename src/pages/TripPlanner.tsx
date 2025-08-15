import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, DollarSign, Users, Sparkles, Building, Home, Plane, Train, Bus, Car, Flag, Mountain, Utensils, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Recommendation } from '../lib/supabase';
import { formatCurrency } from '../lib/utils';
import OpenAI from 'openai';

export function TripPlanner() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '',
        startLocation: '',
        destination: '',
        startDate: '',
        endDate: '',
        budget: '',
        travelers: '2',
        preferences: {
            accommodations: ['hotel'],
            transportations: ['flight'],
            tripStyles: ['adventure']
        },
        useCurrentLocation: true
    });
    const [loading, setLoading] = useState(false);
    const [showRecommendations, setShowRecommendations] = useState(false);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | null>(null);
    const [showMapModal, setShowMapModal] = useState(false);
    const [mapLocation, setMapLocation] = useState<{ title: string; destination: string } | null>(null);
    const [currentLocation, setCurrentLocation] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleLocationChoiceChange = (useCurrent: boolean) => {
        setFormData(prev => ({
            ...prev,
            useCurrentLocation: useCurrent,
            startLocation: useCurrent ? '' : prev.startLocation
        }));
    };

    const openai = new OpenAI({
        apiKey: import.meta.env.VITE_OPENAI_API_KEY,
        dangerouslyAllowBrowser: true
    });

    const PreferenceCheckboxGroup = ({
        label,
        options,
        selectedValues,
        onChange,
        name
    }: {
        label: string;
        options: { value: string; label: string; icon: React.ReactNode }[];
        selectedValues: string[];
        onChange: (name: string, values: string[]) => void;
        name: string;
    }) => {
        const handleCheckboxChange = (value: string) => {
            const newValues = selectedValues.includes(value)
                ? selectedValues.filter(v => v !== value)
                : [...selectedValues, value];

            onChange(name, newValues);
        };

        return (
            <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                    {label}
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {options.map((option) => (
                        <label key={option.value} className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50">
                            <input
                                type="checkbox"
                                checked={selectedValues.includes(option.value)}
                                onChange={() => handleCheckboxChange(option.value)}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="text-sm text-gray-700 flex items-center">
                                {option.icon}
                                {option.label}
                            </span>
                        </label>
                    ))}
                </div>
            </div>
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Validate required fields
        if (!formData.destination || !formData.startDate || !formData.endDate || !formData.budget) {
            alert('Please fill all required fields');
            setLoading(false);
            return;
        }

        // Validate starting location if not using current location
        if (!formData.useCurrentLocation && !formData.startLocation) {
            alert('Please enter a starting location');
            setLoading(false);
            return;
        }

        // Validate at least one preference is selected in each category
        if (formData.preferences.accommodations.length === 0 ||
            formData.preferences.transportations.length === 0 ||
            formData.preferences.tripStyles.length === 0) {
            alert('Please select at least one option in each preference category');
            setLoading(false);
            return;
        }

        // Validate budget
        const budget = parseFloat(formData.budget);
        if (isNaN(budget)) {
            alert('Please enter a valid budget');
            setLoading(false);
            return;
        }

        try {
            // Get user's current location if selected
            let detectedLocation = formData.useCurrentLocation ? "Unknown Location" : formData.startLocation;
            if (formData.useCurrentLocation) {
                try {
                    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                        navigator.geolocation.getCurrentPosition(resolve, reject, {
                            timeout: 5000,
                            maximumAge: 0
                        });
                    });

                    try {
                        const response = await fetch(
                            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&zoom=10&addressdetails=1`
                        );
                        if (!response.ok) throw new Error('Geocoding failed');

                        const data = await response.json();
                        detectedLocation = data.address?.city || data.address?.town ||
                            data.address?.village || data.address?.county ||
                            data.address?.state || data.address?.country ||
                            `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}` ||
                            "Your Current Location";

                    } catch (geoError) {
                        console.warn("Geocoding failed, using coordinates", geoError);
                        detectedLocation = `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`;
                    }

                } catch (positionError) {
                    console.warn("Geolocation failed, using default", positionError);
                    detectedLocation = "Your Current Location";
                }
            }

            setCurrentLocation(detectedLocation);

            // Log trip details before submission
            console.log('Submitting trip with:', {
                from: detectedLocation,
                to: formData.destination,
                dates: `${formData.startDate} to ${formData.endDate}`,
                budget: formData.budget,
                travelers: formData.travelers,
                preferences: formData.preferences
            });

            // Insert trip into Supabase
            const tripData = {
                user_id: user!.id,
                title: formData.title,
                origin_location: detectedLocation, 
                destination: formData.destination,
                start_date: formData.startDate,
                end_date: formData.endDate,
                budget,
                preferences: formData.preferences
            };

            const { data: createdTrip, error: tripError } = await supabase
                .from('trips')
                .insert(tripData)
                .select()
                .single();

            if (tripError) {
                console.error('Supabase error details:', tripError);
                throw tripError;
            }


            const prompt = `You are a travel planning assistant. Generate travel recommendations for a trip from ${detectedLocation} to ${formData.destination} from ${formData.startDate} to ${formData.endDate} with a budget of $${formData.budget} for ${formData.travelers} travelers. 
            
            Preferences: 
            - Accommodations: ${formData.preferences.accommodations.join(', ')} (only show these types)
            - Transportations: ${formData.preferences.transportations.join(', ')} (only include if available from ${detectedLocation} to ${formData.destination})
            - Trip Styles: ${formData.preferences.tripStyles.join(', ')}
            
            Important Rules:
            1. For transportation, include options that are realistically available between these locations
            2. If no selected transportation options exist, return an empty array
            3. Include recommendations that match at least one of the selected trip styles
            
            Return a valid JSON object with keys "hotels", "flights", and "activities", where:
            - "hotels" contains 10 accommodation recommendations (matching selected types)
            - "flights" contains 5 - 10 transportation recommendations (only if available)
            - "activities" contains 10 - 20 activities matching the trip styles
            
            Each recommendation must have: 
            { 
                "id": "unique_id", 
                "type": "hotel"|"flight"|"activity", 
                "title": "string", 
                "description": "string", 
                "price": number, 
                "rating": number, 
                "image_url": "https://example.com/image.jpg" 
            }.`;

            const response = await openai.chat.completions.create({
                model: 'gpt-4o',
                messages: [{ role: 'user', content: prompt }],
                response_format: { type: 'json_object' },
            });

            const content = response.choices[0].message.content;
            let recommendations: Recommendation[] = [];
            if (content && typeof content === 'string') {
                try {
                    const parsedData = JSON.parse(content);
                    recommendations = [
                        ...(parsedData.hotels || []),
                        ...(parsedData.flights || []),
                        ...(parsedData.activities || [])
                    ];
                    console.log('Received recommendations:', {
                        hotels: parsedData.hotels?.length || 0,
                        flights: parsedData.flights?.length || 0,
                        activities: parsedData.activities?.length || 0
                    });
                } catch (parseError) {
                    console.error('Failed to parse JSON:', parseError, 'Content:', content);
                }
            }

            setRecommendations(recommendations);
            setShowRecommendations(true);

        } catch (error) {
            console.error('Error creating trip or fetching recommendations:', error);
            alert('An error occurred while generating recommendations. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const addToItinerary = async () => {
        if (!selectedRecommendation || !user) return;

        try {

            const { data: trip, error: tripError } = await supabase
                .from('trips')
                .select('id, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .single();

            if (tripError) {
                console.error("Error fetching trip:", tripError);
                return;
            }


            if (!trip) {
                console.warn("No trip found for this user.");
                return;
            }

            const itineraryItem = {
                trip_id: trip.id,
                user_id: user.id,
                recommendation_id: selectedRecommendation.id,
                type: selectedRecommendation.type,
                title: selectedRecommendation.title,
                description: selectedRecommendation.description,
                price: selectedRecommendation.price,
                date: null,
            };

            const { error: insertError } = await supabase
                .from('itinerary_items')
                .insert(itineraryItem);

            if (insertError) {
                console.error("Insert failed:", insertError);
                alert(`Failed to add to itinerary: ${insertError.message}`);
            } else {
                alert("Added to itinerary successfully!");
                setSelectedRecommendation(null);
            }
        } catch (error) {
            console.error('Error adding to itinerary:', error);
            alert('An error occurred. Please try again.');
        }
    };

    const handleLocateInMap = (recommendation: Recommendation) => {
        setMapLocation({
            title: recommendation.title,
            destination: formData.destination
        });
        setShowMapModal(true);
    };

    const saveTrip = async () => {
        navigate('/dashboard');
    };

    return (
        <div
            className="min-h-screen bg-cover bg-center bg-fixed"
            style={{
                backgroundImage: "url('https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')"
            }}
        >
            {/* Semi-transparent overlay */}
            <div className="min-h-screen bg-black bg-opacity-30">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">Plan Your Trip</h1>
                        <p className="text-gray-200">
                            Tell us about your dream destination and let AI create the perfect itinerary.
                        </p>
                        {currentLocation && (
                            <div className="flex items-center text-sm text-gray-300 mt-2">
                                <MapPin className="h-4 w-4 mr-1" />
                                Planning from: {currentLocation}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="bg-white bg-opacity-90 rounded-xl shadow-sm border p-8 space-y-6">
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold text-gray-900">Starting Location</h3>
                            <div className="flex items-center space-x-4">
                                <label className="flex items-center space-x-2">
                                    <input
                                        type="radio"
                                        name="locationChoice"
                                        checked={formData.useCurrentLocation}
                                        onChange={() => handleLocationChoiceChange(true)}
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    />
                                    <span className="text-sm text-gray-700">Use Current Location</span>
                                </label>
                                <label className="flex items-center space-x-2">
                                    <input
                                        type="radio"
                                        name="locationChoice"
                                        checked={!formData.useCurrentLocation}
                                        onChange={() => handleLocationChoiceChange(false)}
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    />
                                    <span className="text-sm text-gray-700">Enter Starting Location</span>
                                </label>
                            </div>
                            <Input
                                label="Starting Location"
                                name="startLocation"
                                value={formData.startLocation}
                                onChange={handleInputChange}
                                placeholder="e.g., New York, NY"
                                disabled={formData.useCurrentLocation}
                                required={!formData.useCurrentLocation}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Trip Title"
                                name="title"
                                value={formData.title}
                                onChange={handleInputChange}
                                placeholder="Summer Vacation in Europe"
                                required
                            />
                            <Input
                                label="Destination"
                                name="destination"
                                value={formData.destination}
                                onChange={handleInputChange}
                                placeholder="Paris, France"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Start Date"
                                name="startDate"
                                type="date"
                                value={formData.startDate}
                                onChange={handleInputChange}
                                required
                            />
                            <Input
                                label="End Date"
                                name="endDate"
                                type="date"
                                value={formData.endDate}
                                onChange={handleInputChange}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Budget (USD)"
                                name="budget"
                                type="number"
                                value={formData.budget}
                                onChange={handleInputChange}
                                placeholder="2000"
                                required
                                min="0"
                            />
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700">
                                    Number of Travelers
                                </label>
                                <select
                                    name="travelers"
                                    value={formData.travelers}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                >
                                    <option value="1">1 Person</option>
                                    <option value="2">2 People</option>
                                    <option value="3">3 People</option>
                                    <option value="4">4 People</option>
                                    <option value="5">5 People</option>
                                    <option value="6+">6+ People</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-lg font-semibold text-gray-900">Travel Preferences</h3>
                            <PreferenceCheckboxGroup
                                label="Accommodation Types"
                                name="accommodations"
                                options={[
                                    { value: 'hotel', label: 'Hotel', icon: <Building className="h-4 w-4 mr-2" /> },
                                    { value: 'airbnb', label: 'Airbnb', icon: <Home className="h-4 w-4 mr-2" /> },
                                    { value: 'hostel', label: 'Hostel', icon: <Users className="h-4 w-4 mr-2" /> },
                                    { value: 'resort', label: 'Resort', icon: <Building className="h-4 w-4 mr-2" /> },
                                    { value: 'villa', label: 'Villa', icon: <Home className="h-4 w-4 mr-2" /> },
                                    { value: 'apartment', label: 'Apartment', icon: <Home className="h-4 w-4 mr-2" /> }
                                ]}
                                selectedValues={formData.preferences.accommodations}
                                onChange={(name, values) => setFormData(prev => ({
                                    ...prev,
                                    preferences: { ...prev.preferences, accommodations: values }
                                }))}
                            />
                            <PreferenceCheckboxGroup
                                label="Transportation Options"
                                name="transportations"
                                options={[
                                    { value: 'flight', label: 'Flight', icon: <Plane className="h-4 w-4 mr-2" /> },
                                    { value: 'train', label: 'Train', icon: <Train className="h-4 w-4 mr-2" /> },
                                    { value: 'bus', label: 'Bus', icon: <Bus className="h-4 w-4 mr-2" /> },
                                    { value: 'car', label: 'Car Rental', icon: <Car className="h-4 w-4 mr-2" /> },
                                    { value: 'ferry', label: 'Ferry', icon: <Plane className="h-4 w-4 mr-2" /> },
                                    { value: 'bike', label: 'Bike Rental', icon: <Car className="h-4 w-4 mr-2" /> }
                                ]}
                            selectedValues={formData.preferences.transportations}
                            onChange={(name, values) => setFormData(prev => ({
                                ...prev,
                                preferences: { ...prev.preferences, transportations: values }
                            }))}
                            />
                            <PreferenceCheckboxGroup
                                label="Trip Styles"
                                name="tripStyles"
                                options={[
                                    { value: 'adventure', label: 'Adventure', icon: <Mountain className="h-4 w-4 mr-2" /> },
                                    { value: 'relaxation', label: 'Relaxation', icon: <Flag className="h-4 w-4 mr-2" /> },
                                    { value: 'cultural', label: 'Cultural', icon: <Building className="h-4 w-4 mr-2" /> },
                                    { value: 'food', label: 'Food & Drink', icon: <Utensils className="h-4 w-4 mr-2" /> },
                                    { value: 'shopping', label: 'Shopping', icon: <ShoppingBag className="h-4 w-4 mr-2" /> },
                                    { value: 'nature', label: 'Nature', icon: <Mountain className="h-4 w-4 mr-2" /> }
                                ]}
                                selectedValues={formData.preferences.tripStyles}
                                onChange={(name, values) => setFormData(prev => ({
                                    ...prev,
                                    preferences: { ...prev.preferences, tripStyles: values }
                                }))}
                            />
                        </div>

                        <div className="flex justify-end space-x-4">
                            <Button variant="outline" type="button" onClick={() => navigate('/dashboard')}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="h-4 w-4 mr-2" />
                                        Generate Recommendations
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>

                    {/* Recommendations Modal */}
                    <Modal
                        isOpen={showRecommendations}
                        onClose={() => setShowRecommendations(false)}
                        title="AI-Generated Recommendations"
                        size="xl"
                    >
                        <div className="space-y-8">
                            <div className="text-center">
                                <p className="text-gray-600 mb-4">
                                    Based on your preferences, here are personalized recommendations for your trip from {currentLocation} to {formData.destination}.
                                </p>
                                <div className="bg-blue-50 p-3 rounded-lg inline-flex items-center">
                                    <Sparkles className="h-4 w-4 text-blue-600 mr-2" />
                                    <span className="text-sm text-blue-600">
                                        Showing recommendations matching your selected preferences
                                    </span>
                                </div>
                            </div>

                            {/* Accommodations */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-2"></div>
                                    Recommended Accommodations
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {recommendations.filter(r => r.type === 'hotel').map((hotel) => (
                                        <div key={hotel.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                                            onClick={() => setSelectedRecommendation(hotel)}>
                                            <h4 className="font-semibold text-gray-900">{hotel.title}</h4>
                                            <p className="text-sm text-gray-600 mb-2">{hotel.description}</p>
                                            <div className="flex justify-between items-center">
                                                <span className="text-lg font-bold text-blue-600">
                                                    {formatCurrency(hotel.price)}/night
                                                </span>
                                                <div className="flex items-center">
                                                    <span className="text-yellow-500">★</span>
                                                    <span className="text-sm text-gray-600 ml-1">{hotel.rating}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Transportation */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                                    Recommended Transportation Options
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {recommendations.filter(r => r.type === 'flight').map((flight) => (
                                        <div key={flight.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                                            onClick={() => setSelectedRecommendation(flight)}>
                                            <h4 className="font-semibold text-gray-900">{flight.title}</h4>
                                            <p className="text-sm text-gray-600 mb-2">{flight.description}</p>
                                            <div className="flex justify-between items-center">
                                                <span className="text-lg font-bold text-orange-500">
                                                    {formatCurrency(flight.price)}
                                                </span>
                                                <div className="flex items-center">
                                                    <span className="text-yellow-500">★</span>
                                                    <span className="text-sm text-gray-600 ml-1">{flight.rating}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Activities */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                                    Recommended Activities
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {recommendations.filter(r => r.type === 'activity').map((activity) => (
                                        <div key={activity.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                                            onClick={() => setSelectedRecommendation(activity)}>
                                            <h4 className="font-semibold text-gray-900">{activity.title}</h4>
                                            <p className="text-sm text-gray-600 mb-2">{activity.description}</p>
                                            <div className="flex justify-between items-center">
                                                <span className="text-lg font-bold text-green-600">
                                                    {formatCurrency(activity.price)}
                                                </span>
                                                <div className="flex items-center">
                                                    <span className="text-yellow-500">★</span>
                                                    <span className="text-sm text-gray-600 ml-1">{activity.rating}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end space-x-4 pt-6 border-t">
                                <Button variant="outline" onClick={() => setShowRecommendations(false)}>
                                    Modify Preferences
                                </Button>
                                <Button onClick={saveTrip}>
                                    Save Trip Plan
                                </Button>
                            </div>
                        </div>
                    </Modal>

                    {/* Recommendation Detail Modal */}
                    <Modal
                        isOpen={!!selectedRecommendation}
                        onClose={() => setSelectedRecommendation(null)}
                        title={selectedRecommendation?.title}
                        size="lg"
                    >
                        {selectedRecommendation && (
                            <div className="space-y-6">
                                {selectedRecommendation.image_url && (
                                    <img
                                        src={selectedRecommendation.image_url}
                                        alt={selectedRecommendation.title}
                                        className="w-full h-64 object-cover rounded-lg"
                                    />
                                )}
                                <div>
                                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                        {selectedRecommendation.title}
                                    </h3>
                                    <p className="text-gray-600 mb-4">
                                        {selectedRecommendation.description}
                                    </p>
                                    <div className="flex items-center justify-between mb-6">
                                        <div className="flex items-center space-x-4">
                                            <span className="text-2xl font-bold text-blue-600">
                                                {formatCurrency(selectedRecommendation.price)}
                                                {selectedRecommendation.type === 'hotel' && '/night'}
                                            </span>
                                            <div className="flex items-center">
                                                <span className="text-yellow-500 text-lg">★</span>
                                                <span className="text-gray-600 ml-1">{selectedRecommendation.rating}/5</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex space-x-4">
                                        <Button variant="outline" className="flex-1" onClick={addToItinerary}>
                                            Add to Itinerary
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="flex-1"
                                            onClick={() => handleLocateInMap(selectedRecommendation)}
                                        >
                                            <MapPin className="h-4 w-4 mr-2" />
                                            Locate in Map
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal>

                    {/* Map Modal */}
                    <Modal
                        isOpen={showMapModal}
                        onClose={() => setShowMapModal(false)}
                        title={`Location of ${mapLocation?.title}`}
                        size="xl"
                    >
                        {mapLocation && (
                            <div className="h-96 w-full">
                                <iframe
                                    width="100%"
                                    height="100%"
                                    frameBorder="0"
                                    scrolling="no"
                                    marginHeight={0}
                                    marginWidth={0}
                                    src={`https://maps.google.com/maps?q=${encodeURIComponent(mapLocation.destination)}&output=embed`}
                                ></iframe>
                                <div className="mt-4 text-center text-gray-600">
                                    <p>Showing location for: {mapLocation.title}</p>
                                    <p>Destination: {mapLocation.destination}</p>
                                </div>
                            </div>
                        )}
                    </Modal>
                </div>
            </div>
        </div>
    );
}