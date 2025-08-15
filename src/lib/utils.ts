export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function generateMockRecommendations(tripId: string, type?: 'hotel' | 'flight' | 'activity', budget?: number) {
    const basePrice = budget ? Math.min(budget / 7, 500) : 200; // Example price logic

    const hotels = [
        {
            title: 'Grand Plaza Hotel',
            description: 'Luxury hotel in the heart of the city with spa and rooftop pool',
            price: basePrice,
            rating: 4.5,
            image_url: 'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg',
        },
        {
            title: 'Boutique Garden Inn',
            description: 'Charming boutique hotel with garden views and artisanal breakfast',
            price: basePrice * 0.8,
            rating: 4.3,
            image_url: 'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg',
        },
    ];

    const flights = [
        {
            title: 'Delta Airlines - Direct Flight',
            description: 'Non-stop flight with in-flight entertainment and complimentary meals',
            price: basePrice * 0.5,
            rating: 4.2,
            image_url: 'https://images.pexels.com/photos/358319/pexels-photo-358319.jpeg',
        },
        {
            title: 'United Airlines - Economy Plus',
            description: 'Comfortable seating with extra legroom and priority boarding',
            price: basePrice * 0.4,
            rating: 4.0,
            image_url: 'https://images.pexels.com/photos/2026324/pexels-photo-2026324.jpeg',
        },
    ];

    const activities = [
        {
            title: 'City Walking Tour',
            description: 'Guided 3-hour walking tour exploring historic landmarks and local culture',
            price: basePrice * 0.2,
            rating: 4.7,
            image_url: 'https://images.pexels.com/photos/2346/person-woman-taking-photo.jpg',
        },
        {
            title: 'Food & Wine Experience',
            description: 'Culinary adventure featuring local cuisine and wine tastings',
            price: basePrice * 0.3,
            rating: 4.6,
            image_url: 'https://images.pexels.com/photos/1581384/pexels-photo-1581384.jpeg',
        },
    ];

    const allData = [...hotels, ...flights, ...activities];
    const filteredData = type ? (type === 'hotel' ? hotels : type === 'flight' ? flights : activities) : allData;

    return filteredData.map((item, index) => ({
        id: `${tripId}-${type || 'mixed'}-${index}`,
        trip_id: tripId,
        type: type || (index < 2 ? 'hotel' : index < 4 ? 'flight' : 'activity'),
        ...item,
        booking_url: '#',
        created_at: new Date().toISOString(),
    }));
}