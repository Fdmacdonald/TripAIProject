import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Profile as ProfileType } from '../lib/supabase';

export function Profile() {
    const { user } = useAuth();
    const [profile, setProfile] = useState<ProfileType | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
    });

    useEffect(() => {
        if (user) {
            fetchProfile();
        }
    }, [user]);

    const fetchProfile = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user!.id);

            if (error) throw error;

            if (!data || data.length === 0) {
                // No profile found — create a new one
                const { data: insertData, error: insertError } = await supabase
                    .from('profiles')
                    .insert({
                        id: user!.id,
                        full_name: '',
                        email: user!.email || '',
                    })
                    .select()
                    .single();

                if (insertError) throw insertError;

                setProfile(insertData);
                setFormData({
                    full_name: insertData.full_name,
                    email: insertData.email,
                });
            } else {
                const profileData = data[0];
                setProfile(profileData);
                setFormData({
                    full_name: profileData.full_name,
                    email: profileData.email,
                });
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            setProfile(null);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: formData.full_name,
                    email: formData.email,
                })
                .eq('id', user!.id);

            if (error) throw error;

            // Refresh profile data
            await fetchProfile();
        } catch (error) {
            console.error('Error updating profile:', error);
        } finally {
            setSaving(false);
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile Settings</h1>
                <p className="text-gray-600">
                    Manage your account information and travel preferences.
                </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border">
                <div className="p-8">
                    <div className="flex items-center mb-8">
                        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mr-6">
                            <User className="h-10 w-10 text-blue-600" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">
                                {profile?.full_name || 'User'}
                            </h2>
                            <p className="text-gray-600">{profile?.email}</p>
                            <p className="text-sm text-gray-500">
                                Member since{' '}
                                {profile?.created_at
                                    ? new Date(profile.created_at).toLocaleDateString()
                                    : 'N/A'}
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Full Name"
                                value={formData.full_name}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                                }
                                required
                            />

                            <Input
                                label="Email Address"
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                                }
                                required
                            />
                        </div>

                        <div className="pt-6 border-t border-gray-200">
                            <div className="flex justify-end">
                                <Button type="submit" disabled={saving}>
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            {/* Travel Stats */}
            <div className="mt-8 bg-white rounded-xl shadow-sm border p-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-6">Travel Statistics</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-3xl font-bold text-blue-600 mb-2">0</div>
                        <div className="text-gray-600">Trips Planned</div>
                    </div>

                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                        <div className="text-3xl font-bold text-orange-500 mb-2">0</div>
                        <div className="text-gray-600">Countries Visited</div>
                    </div>

                    <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-3xl font-bold text-green-600 mb-2">$0</div>
                        <div className="text-gray-600">Money Saved</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
