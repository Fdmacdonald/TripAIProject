import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, MapPin, Users, TrendingUp, Plane, Trash2, CheckCircle, List } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../lib/utils';

type Trip = {
    id: string;
    user_id: string;
    title: string;
    destination: string;
    start_date: string;
    end_date: string;
    budget: number;
    status: 'planning' | 'booked' | 'completed';
    preferences: any;
    created_at: string;
    updated_at: string;
};

type ItineraryItem = {
    id: string;
    trip_id: string;
    user_id: string;
    recommendation_id: string;
    type: string;
    title: string;
    description: string;
    price: number;
    date: string;
    created_at: string;
};

export function Dashboard() {
    const { user } = useAuth();
    const [trips, setTrips] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [itineraryItems, setItineraryItems] = useState<ItineraryItem[]>([]);
    const [showItinerary, setShowItinerary] = useState(false);
    const [itineraryLoading, setItineraryLoading] = useState(false);

    useEffect(() => {
        fetchTrips();
    }, []);

    const fetchTrips = async () => {
        try {
            const { data, error } = await supabase
                .from('trips')
                .select('*')
                .eq('user_id', user?.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setTrips(data || []);
        } catch (error) {
            console.error('Error fetching trips:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchItineraryItems = async (tripId: string) => {
        setItineraryLoading(true);
        try {
            const { data, error } = await supabase
                .from('itinerary_items')
                .select('*')
                .eq('trip_id', tripId)
                .order('date', { ascending: true });

            if (error) throw error;
            setItineraryItems(data || []);
            setShowItinerary(true);
        } catch (error) {
            console.error('Error fetching itinerary items:', error);
        } finally {
            setItineraryLoading(false);
        }
    };

    const handleDeleteTrip = async () => {
        if (!selectedTrip) return;

        setIsDeleting(true);
        try {
            // First delete all itinerary items for this trip
            await supabase
                .from('itinerary_items')
                .delete()
                .eq('trip_id', selectedTrip.id);

            // Then delete the trip itself
            const { error } = await supabase
                .from('trips')
                .delete()
                .eq('id', selectedTrip.id);

            if (error) throw error;

            setTrips(trips.filter(trip => trip.id !== selectedTrip.id));
            setSelectedTrip(null);
        } catch (error) {
            console.error('Error deleting trip:', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleMarkAsCompleted = async () => {
        if (!selectedTrip) return;

        setIsUpdating(true);
        try {
            const { data, error } = await supabase
                .from('trips')
                .update({
                    status: 'completed',
                    updated_at: new Date().toISOString()
                })
                .eq('id', selectedTrip.id)
                .select();

            if (error) throw error;

            if (data && data.length > 0) {
                setTrips(trips.map(trip =>
                    trip.id === selectedTrip.id ? data[0] : trip
                ));
                setSelectedTrip(data[0]);
            }
        } catch (error) {
            console.error('Error updating trip:', error);
        } finally {
            setIsUpdating(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'planning': return 'bg-yellow-100 text-yellow-800';
            case 'booked': return 'bg-blue-100 text-blue-800';
            case 'completed': return 'bg-green-100 text-green-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!
                </h1>
                <p className="text-gray-600">
                    Plan your next adventure or continue working on existing trips.
                </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Total Trips</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">{trips.length}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                            <Plane className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Completed</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">
                                {trips.filter(trip => trip.status === 'completed').length}
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-green-100 text-green-600">
                            <CheckCircle className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Destinations</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">
                                {[...new Set(trips.map(trip => trip.destination))].length}
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
                            <MapPin className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Total Budget</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">
                                {formatCurrency(trips.reduce((sum, trip) => sum + trip.budget, 0))}
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
                            <TrendingUp className="h-6 w-6" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Trips */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Your Trips</h2>
                    <Link to="/trip-planner">
                        <Button>
                            <Plus className="h-4 w-4 mr-2" />
                            New Trip
                        </Button>
                    </Link>
                </div>

                {trips.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Plane className="h-8 w-8 text-blue-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No trips yet</h3>
                        <p className="text-gray-600 mb-6">
                            Start planning your first adventure with TriPal's AI assistant.
                        </p>
                        <Link to="/trip-planner">
                            <Button>
                                <Plus className="h-4 w-4 mr-2" />
                                Plan Your First Trip
                            </Button>
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {trips.map((trip) => (
                            <div key={trip.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-shadow">
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                                            {trip.title}
                                        </h3>
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(trip.status)}`}>
                                            {trip.status}
                                        </span>
                                    </div>

                                    <div className="space-y-2 mb-4">
                                        <div className="flex items-center text-gray-600">
                                            <MapPin className="h-4 w-4 mr-2" />
                                            <span className="text-sm">{trip.destination}</span>
                                        </div>
                                        <div className="flex items-center text-gray-600">
                                            <Calendar className="h-4 w-4 mr-2" />
                                            <span className="text-sm">
                                                {formatDate(trip.start_date)} - {formatDate(trip.end_date)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-lg font-bold text-blue-600">
                                            ${trip.budget.toLocaleString()}
                                        </span>
                                        <div className="flex space-x-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setSelectedTrip(trip)}
                                            >
                                                Details
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => fetchItineraryItems(trip.id)}
                                            >
                                                <List className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Trip Details Modal */}
            {selectedTrip && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-900">{selectedTrip.title}</h3>
                            <button
                                onClick={() => setSelectedTrip(null)}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="space-y-4">
                            <p><strong>Destination:</strong> {selectedTrip.destination}</p>
                            <p><strong>Dates:</strong> {formatDate(selectedTrip.start_date)} - {formatDate(selectedTrip.end_date)}</p>
                            <p><strong>Budget:</strong> ${selectedTrip.budget.toLocaleString()}</p>
                            <p><strong>Status:</strong> <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedTrip.status)}`}>{selectedTrip.status}</span></p>
                            <p><strong>Preferences:</strong></p>
                            <pre className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                                {JSON.stringify(selectedTrip.preferences, null, 2)}
                            </pre>

                            <p><strong>Created:</strong> {new Date(selectedTrip.created_at).toLocaleString()}</p>
                            <p><strong>Last Updated:</strong> {new Date(selectedTrip.updated_at).toLocaleString()}</p>
                        </div>
                        <div className="mt-6 flex justify-between">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleDeleteTrip}
                                disabled={isDeleting}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                {isDeleting ? 'Deleting...' : (
                                    <>
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete Trip
                                    </>
                                )}
                            </Button>

                            {selectedTrip.status !== 'completed' && (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={handleMarkAsCompleted}
                                    disabled={isUpdating}
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                    {isUpdating ? 'Updating...' : (
                                        <>
                                            <CheckCircle className="h-4 w-4 mr-2" />
                                            Mark as Completed
                                        </>
                                    )}
                                </Button>
                            )}

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTrip(null)}
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Itinerary Items Modal */}
            {showItinerary && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-900">
                                Itinerary for {trips.find(t => t.id === itineraryItems[0]?.trip_id)?.title || 'Trip'}
                            </h3>
                            <button
                                onClick={() => setShowItinerary(false)}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                ✕
                            </button>
                        </div>

                        {itineraryLoading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            </div>
                        ) : itineraryItems.length === 0 ? (
                            <div className="text-center py-8">
                                <p className="text-gray-600">No items in your itinerary yet.</p>
                                <p className="text-gray-500 text-sm mt-2">
                                    Add items from the trip planner recommendations
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {itineraryItems.map((item) => (
                                    <div key={item.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="font-semibold text-gray-900">{item.title}</h4>
                                                <p className="text-sm text-gray-600">{item.description}</p>
                                                <div className="mt-2 flex items-center text-sm">
                                                    <span className={`capitalize px-2 py-1 rounded mr-2 ${item.type === 'hotel' ? 'bg-blue-100 text-blue-800' :
                                                            item.type === 'flight' ? 'bg-orange-100 text-orange-800' :
                                                                'bg-green-100 text-green-800'
                                                        }`}>
                                                        {item.type}
                                                    </span>
                                                    <span className="text-gray-600">
                                                        {formatDate(item.date)}
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="text-lg font-bold text-blue-600">
                                                {formatCurrency(item.price)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="mt-6 flex justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowItinerary(false)}
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}