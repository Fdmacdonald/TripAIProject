import React from 'react';
import { Link } from 'react-router-dom';
import { Plane, MapPin, Users, Star } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

export function Home() {
    const { user } = useAuth();

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative bg-cover bg-center bg-no-repeat text-white" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1501785888041-af3ef285b470?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')" }}>
                <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
                    <div className="text-center">
                        <h1 className="text-4xl md:text-6xl font-bold mb-6">
                            Plan Your Perfect Trip with{' '}
                            <span className="text-orange-300">AI</span>
                        </h1>
                        <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-3xl mx-auto">
                            TriPal uses artificial intelligence to create personalized travel itineraries,
                            find the best deals, and help you collaborate with friends on unforgettable adventures.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            {user ? (
                                <Link to="/trip-planner">
                                    <Button size="lg" variant="secondary">
                                        Start Planning
                                    </Button>
                                </Link>
                            ) : (
                                <>
                                    <Link to="/signup">
                                        <Button size="lg" variant="secondary">
                                            Get Started
                                        </Button>
                                    </Link>
                                    <Link to="/login">
                                        <Button size="lg" variant="outline" className="bg-white bg-opacity-10 border-white text-white hover:bg-white hover:text-blue-600">
                                            Sign In
                                        </Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                            Why Choose TriPal?
                        </h2>
                        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                            From AI-powered recommendations to collaborative planning, we make travel planning effortless and fun.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        <div className="text-center p-6 rounded-xl bg-blue-50 hover:bg-blue-100 transition-colors">
                            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Plane className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">Smart Planning</h3>
                            <p className="text-gray-600">
                                AI analyzes your preferences to suggest personalized destinations, activities, and accommodations.
                            </p>
                        </div>

                        <div className="text-center p-6 rounded-xl bg-orange-50 hover:bg-orange-100 transition-colors">
                            <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <MapPin className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">Best Deals</h3>
                            <p className="text-gray-600">
                                Find the best prices on flights, hotels, and activities with our real-time deal detection.
                            </p>
                        </div>

                        <div className="text-center p-6 rounded-xl bg-green-50 hover:bg-green-100 transition-colors">
                            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Users className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">Collaborate</h3>
                            <p className="text-gray-600">
                                Plan trips together with friends and family. Share itineraries and make decisions as a group.
                            </p>
                        </div>

                        <div className="text-center p-6 rounded-xl bg-purple-50 hover:bg-purple-100 transition-colors">
                            <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Star className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">Premium Experience</h3>
                            <p className="text-gray-600">
                                Enjoy curated recommendations, priority support, and exclusive travel perks.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="relative bg-cover bg-center bg-no-repeat text-white" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')" }}>
                <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                <div className="relative max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8 py-20">
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                        Ready to Start Your Adventure?
                    </h2>
                    <p className="text-xl text-blue-100 mb-8">
                        Join thousands of travelers who trust TriPal to plan their perfect trips.
                    </p>
                    {!user && (
                        <Link to="/signup">
                            <Button size="lg" variant="secondary">
                                Start Planning
                            </Button>
                        </Link>
                    )}
                </div>
            </section>
        </div>
    );
}