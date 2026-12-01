import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { RatingCache } from '../config/redis.js';

dotenv.config();

const categoriesData = [
  {
    name: 'Electrical Repair',
    slug: 'electrical-repair',
    icon: 'Zap',
    description: 'Expert residential & commercial electricians for wiring, short circuits, switchboards, and fixture installations.',
    popularTags: ['Short Circuit', 'Wiring', 'Switchboard', 'Ceiling Fan', 'Generator'],
    baseStartingPrice: 35,
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Plumbing & Pipe Fitting',
    slug: 'plumbing-pipe-fitting',
    icon: 'Wrench',
    description: 'Rapid-response master plumbers for pipe leaks, bathroom fittings, water tank repairs, and unclogging drains.',
    popularTags: ['Pipe Leakage', 'Drain Unclog', 'Bathroom Fittings', 'Water Pump', 'Tap Repair'],
    baseStartingPrice: 30,
    image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'AC & Appliance Repair',
    slug: 'ac-appliance-repair',
    icon: 'AirVent',
    description: 'Certified HVAC and appliance technicians for split AC servicing, gas refilling, refrigerators, and washing machines.',
    popularTags: ['AC Gas Refill', 'AC Servicing', 'Washing Machine', 'Refrigerator', 'Microwave'],
    baseStartingPrice: 40,
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Carpentry & Furniture',
    slug: 'carpentry-furniture',
    icon: 'Hammer',
    description: 'Skilled carpenters for custom woodwork, door/window frame adjustments, modular furniture assembly, and lock repairs.',
    popularTags: ['Door Lock', 'Cabinet Assembly', 'Wooden Polish', 'Window Repair', 'Bed Frame'],
    baseStartingPrice: 28,
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'House Cleaning & Maid',
    slug: 'house-cleaning-maid',
    icon: 'Sparkles',
    description: 'Deep residential cleaning, kitchen sanitation, sofa shampooing, and periodic domestic housekeeping assistance.',
    popularTags: ['Deep Cleaning', 'Bathroom Scrubbing', 'Sofa Shampoo', 'Floor Polishing'],
    baseStartingPrice: 25,
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Painting & Wall Care',
    slug: 'painting-wall-care',
    icon: 'Paintbrush',
    description: 'Professional interior and exterior painters, wall waterproofing, putty finishing, and decorative texture coatings.',
    popularTags: ['Interior Paint', 'Waterproofing', 'Wall Putty', 'Exterior Weathercoat'],
    baseStartingPrice: 45,
    image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
  },
];

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/servify_db';
    console.log(`[Seed] Connecting to MongoDB: ${mongoUri}`);
    await mongoose.connect(mongoUri);

    console.log('[Seed] Clearing existing collections...');
    await User.deleteMany();
    await Category.deleteMany();
    await Booking.deleteMany();
    await Review.deleteMany();

    console.log('[Seed] Seeding service categories...');
    const insertedCategories = await Category.insertMany(categoriesData);
    const categoryMap = {};
    insertedCategories.forEach((c) => {
      categoryMap[c.slug] = c;
    });

    console.log('[Seed] Seeding users (Admin, Customers, and Providers)...');

    // 1. Admin
    const admin = await User.create({
      name: 'System Administrator',
      email: 'admin@servify.com',
      password: 'admin123',
      role: 'admin',
      phone: '+94 77 123 4567',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      address: {
        street: '100 Galle Road, Kollupitiya',
        city: 'Colombo',
        postalCode: '00300',
      },
    });

    // 2. Customers
    const customer1 = await User.create({
      name: 'Kavindu Perera',
      email: 'customer@gmail.com',
      password: 'customer123',
      role: 'customer',
      phone: '+94 71 888 9900',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      address: {
        street: '45/B Havelock Road, Havelock Town',
        city: 'Colombo',
        postalCode: '00500',
      },
    });

    const customer2 = await User.create({
      name: 'Sarah Fernando',
      email: 'sarah@gmail.com',
      password: 'customer123',
      role: 'customer',
      phone: '+94 76 555 4321',
      city: 'Kandy',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      address: {
        street: '12 Peradeniya Road',
        city: 'Kandy',
        postalCode: '20000',
      },
    });

    // 3. Service Providers
    const provider1 = await User.create({
      name: 'Kamal Bandara',
      email: 'kamal.electrician@gmail.com',
      password: 'provider123',
      role: 'provider',
      phone: '+94 77 222 3344',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      ratingAverage: 4.9,
      ratingCount: 38,
      address: {
        street: '22 Station Road, Bambalapitiya',
        city: 'Colombo',
      },
      providerProfile: {
        bio: 'Licensed master electrician with 8+ years experience in domestic wiring, DB board upgrades, and emergency electrical troubleshooting.',
        skills: ['Main DB Board Wiring', 'Short Circuit Detection', 'Inverter Installation', 'LED Ceiling Fixtures'],
        category: categoryMap['electrical-repair']._id,
        categoryName: categoryMap['electrical-repair'].name,
        hourlyRate: 35,
        experienceYears: 8,
        isAvailable: true,
        completedJobsCount: 142,
        certification: 'National Vocational Qualification (NVQ Level 4 - Electrical)',
      },
    });

    const provider2 = await User.create({
      name: 'Nimal Silva',
      email: 'nimal.plumber@gmail.com',
      password: 'provider123',
      role: 'provider',
      phone: '+94 71 444 7788',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      ratingAverage: 4.8,
      ratingCount: 29,
      address: {
        street: '14 High Level Road, Nugegoda',
        city: 'Colombo',
      },
      providerProfile: {
        bio: 'Reliable plumbing specialist equipped with high-pressure pipe inspection tools. Available for emergency leak containment.',
        skills: ['Pressure Pipe Repair', 'Bathroom Sanitary Ware', 'Overhead Tank Cleaning', 'Water Sump Pumps'],
        category: categoryMap['plumbing-pipe-fitting']._id,
        categoryName: categoryMap['plumbing-pipe-fitting'].name,
        hourlyRate: 30,
        experienceYears: 6,
        isAvailable: true,
        completedJobsCount: 110,
        certification: 'Certified Master Plumber',
      },
    });

    const provider3 = await User.create({
      name: 'Sunil Weerasinghe',
      email: 'sunil.acrepair@gmail.com',
      password: 'provider123',
      role: 'provider',
      phone: '+94 75 999 1122',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      ratingAverage: 4.95,
      ratingCount: 45,
      address: {
        street: '88 Negombo Road, Peliyagoda',
        city: 'Colombo',
      },
      providerProfile: {
        bio: 'HVAC and refrigeration expert. Inverter AC deep coil cleaning, eco-friendly R32/R410A gas recharging, and electronic thermostat repairs.',
        skills: ['Inverter AC Servicing', 'Refrigerant Gas Top-up', 'Compressor Replacement', 'PCB Circuit Board Repair'],
        category: categoryMap['ac-appliance-repair']._id,
        categoryName: categoryMap['ac-appliance-repair'].name,
        hourlyRate: 40,
        experienceYears: 10,
        isAvailable: true,
        completedJobsCount: 215,
        certification: 'HVAC Refrigeration Technician Diploma',
      },
    });

    const provider4 = await User.create({
      name: 'Chaminda De Silva',
      email: 'chaminda.carpenter@gmail.com',
      password: 'provider123',
      role: 'provider',
      phone: '+94 72 333 6677',
      city: 'Kandy',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      ratingAverage: 4.7,
      ratingCount: 22,
      address: {
        street: '67 Katugastota Road',
        city: 'Kandy',
      },
      providerProfile: {
        bio: 'Artisan carpenter for fine furniture repairs, door alignment, security deadbolt locks, and bespoke wooden shelving.',
        skills: ['Door Alignment', 'Deadbolt Installation', 'Furniture Restoration', 'Kitchen Cabinets'],
        category: categoryMap['carpentry-furniture']._id,
        categoryName: categoryMap['carpentry-furniture'].name,
        hourlyRate: 28,
        experienceYears: 7,
        isAvailable: true,
        completedJobsCount: 84,
        certification: 'Timber & Joinery Guild Certificate',
      },
    });

    const provider5 = await User.create({
      name: 'Priyanka Jayawardena',
      email: 'priyanka.cleaning@gmail.com',
      password: 'provider123',
      role: 'provider',
      phone: '+94 78 666 5544',
      city: 'Colombo',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
      isVerified: true,
      ratingAverage: 4.88,
      ratingCount: 52,
      address: {
        street: '33 Dehiwala Road, Maharagama',
        city: 'Colombo',
      },
      providerProfile: {
        bio: 'Professional residential deep cleaner with non-toxic hospital-grade sanitization materials and high-power vacuum extraction.',
        skills: ['Deep Home Cleaning', 'Kitchen Degreasing', 'Sofa Fabric Extraction', 'Tile Grout Scrubbing'],
        category: categoryMap['house-cleaning-maid']._id,
        categoryName: categoryMap['house-cleaning-maid'].name,
        hourlyRate: 25,
        experienceYears: 5,
        isAvailable: true,
        completedJobsCount: 160,
      },
    });

    // Populate Upstash / Redis Ratings Leaderboard!
    console.log('[Seed] Syncing provider ratings to Redis Sorted Set Leaderboard...');
    const providersList = [provider1, provider2, provider3, provider4, provider5];
    for (const p of providersList) {
      await RatingCache.updateProviderRating(p._id, p.ratingAverage, p.ratingCount);
    }

    console.log('[Seed] Seeding sample bookings demonstrating the Call & Confirm workflow...');
    
    // Booking 1: Call Confirmed Booking
    const booking1 = await Booking.create({
      customer: customer1._id,
      provider: provider1._id,
      category: categoryMap['electrical-repair']._id,
      serviceName: 'Main Fuse Board Short Circuit & Tripping Inspection',
      description: 'Living room lights and master bedroom sockets keep tripping the main RCD breaker. Need immediate diagnosis.',
      serviceAddress: {
        street: '45/B Havelock Road, Havelock Town',
        city: 'Colombo',
        landmark: 'Opposite Savoy Cinema',
        contactPhone: '+94 71 888 9900',
      },
      bookingDate: new Date(Date.now() + 86400000), // Tomorrow
      timeSlot: 'Morning (09:00 AM - 12:00 PM)',
      status: 'confirmed',
      callConfirmed: true,
      callConfirmedAt: new Date(Date.now() - 3600000),
      callConfirmationNotes: 'Customer called provider to describe the fuse trip symptoms. Kamal confirmed he has replacement 32A MCB and will arrive with multimeter at 9:30 AM.',
      estimatedPrice: 45,
      finalPrice: 45,
      callHistory: [
        {
          caller: customer1._id,
          callType: 'audio',
          durationSeconds: 185,
          callStatus: 'completed',
          startedAt: new Date(Date.now() - 3700000),
        },
      ],
    });

    // Booking 2: In-Progress Booking
    const booking2 = await Booking.create({
      customer: customer1._id,
      provider: provider3._id,
      category: categoryMap['ac-appliance-repair']._id,
      serviceName: 'Master Bedroom 18000 BTU Inverter AC Cleaning & Gas Top-up',
      description: 'Water leaking from indoor blower unit and cooling is noticeably weaker than usual.',
      serviceAddress: {
        street: '45/B Havelock Road, Havelock Town',
        city: 'Colombo',
        landmark: 'Opposite Savoy Cinema',
        contactPhone: '+94 71 888 9900',
      },
      bookingDate: new Date(),
      timeSlot: 'Afternoon (02:00 PM - 05:00 PM)',
      status: 'in_progress',
      callConfirmed: true,
      callConfirmedAt: new Date(Date.now() - 7200000),
      callConfirmationNotes: 'Discussed compressor model and drain pipe blockage over call. Technician on site with pressure washer kit.',
      estimatedPrice: 50,
      callHistory: [
        {
          caller: provider3._id,
          callType: 'audio',
          durationSeconds: 240,
          callStatus: 'completed',
          startedAt: new Date(Date.now() - 7300000),
        },
      ],
    });

    // Booking 3: Completed Booking with Review
    const booking3 = await Booking.create({
      customer: customer2._id,
      provider: provider2._id,
      category: categoryMap['plumbing-pipe-fitting']._id,
      serviceName: 'Kitchen Sink Drain Replacement & Faucet Seal',
      description: 'P-trap underneath kitchen sink was cracked and dripping water onto floorboards.',
      serviceAddress: {
        street: '12 Peradeniya Road',
        city: 'Kandy',
        landmark: 'Near Kandy Clock Tower',
        contactPhone: '+94 76 555 4321',
      },
      bookingDate: new Date(Date.now() - 86400000 * 3),
      timeSlot: 'Morning (10:00 AM - 01:00 PM)',
      status: 'completed',
      callConfirmed: true,
      callConfirmedAt: new Date(Date.now() - 86400000 * 3 - 3600000),
      callConfirmationNotes: 'Confirmed pipe diameter size (1.5 inch PVC) during phone call before technician departed.',
      estimatedPrice: 35,
      finalPrice: 35,
      hasReview: true,
      callHistory: [
        {
          caller: customer2._id,
          callType: 'audio',
          durationSeconds: 150,
          callStatus: 'completed',
          startedAt: new Date(Date.now() - 86400000 * 3 - 3800000),
        },
      ],
    });

    // Seed Review for Booking 3
    await Review.create({
      booking: booking3._id,
      customer: customer2._id,
      provider: provider2._id,
      rating: 5,
      comment: 'Excellent plumbing work! Nimal answered my call right away, explained what parts were needed, arrived promptly on time, and sealed everything cleanly without any leaks.',
      serviceQuality: 5,
      punctuality: 5,
    });

    console.log('================================================================');
    console.log('  SERVIFY DATABASE SEED COMPLETED SUCCESSFULLY!');
    console.log('================================================================');
    console.log('  DEMO CREDENTIALS:');
    console.log('  -----------------');
    console.log('  1. ADMIN:');
    console.log('     Email: admin@servify.com');
    console.log('     Password: admin123');
    console.log('  2. CUSTOMER:');
    console.log('     Email: customer@gmail.com');
    console.log('     Password: customer123');
    console.log('  3. SERVICE PROVIDERS:');
    console.log('     Electrician: kamal.electrician@gmail.com / provider123');
    console.log('     Plumber:     nimal.plumber@gmail.com / provider123');
    console.log('     AC Repair:   sunil.acrepair@gmail.com / provider123');
    console.log('================================================================');

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error);
    process.exit(1);
  }
};

seedDatabase();
