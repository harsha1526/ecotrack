import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Bot, Check, Gauge, ShieldCheck } from 'lucide-react';
import { EcoTrackLogo } from '../components/EcoTrackLogo.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';

const HERO_IMG = '/src/assets/images/hero_ecotrack_landscape_1798020460876.jpg';
const MOBILITY_IMG = '/src/assets/images/tracking_mobility_ev_1798020460220.jpg';
const FOOD_IMG = '/src/assets/images/tracking_food_sustainable_1798020461738.jpg';
const ENERGY_IMG = '/src/assets/images/tracking_energy_solar_1798020460243.jpg';
const ECOBOT_IMG = '/src/assets/images/ecobot_climate_visual_1798020460826.jpg';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Arjun Mehta',
    role: 'Graduate Student · Environmental Systems',
    quote: 'Before EcoTrack, I had no idea my weekday solo car trips generated three times more emissions than my home electricity. Switching to rail twice a week cut my logged total by roughly 18 kg CO₂e per month.',
  },
  {
    name: 'Claire Bennett',
    role: 'Product Designer · Urban Commuter',
    quote: 'Having transparent emission factors right next to each entry makes the numbers feel trustworthy. The monthly budget bar gives me a practical target instead of vague climate guilt.',
  },
  {
    name: 'David Okafor',
    role: 'Apartment Resident · Household Tracker',
    quote: 'EcoBot pointed out that two high-impact beef dinners drove nearly half of my weekly food footprint. Swapping one meal a week was the easiest habit change I made.',
  },
];

export function LandingPage() {
  const { enterDemoMode, user } = useAuth();
  const navigate = useNavigate();

  const handleTryDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1210] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1210]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <EcoTrackLogo size={26} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#categories" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Categories
            </a>
            <a href="#ecobot" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              EcoBot AI
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="max-w-[1200px] mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400 mb-3">
              Measure Today · Reduce Tomorrow · Live Sustainably
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
            >
              Track Your Carbon Footprint. Build a Greener Tomorrow.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Understand your environmental impact, discover personalized ways to reduce emissions, and make every sustainable choice count with EcoTrack AI.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Explore Features
              </a>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={handleTryDemo}
                className="font-medium text-[#15803D] dark:text-emerald-400 hover:underline underline-offset-4"
              >
                Open sample demo workspace
              </button>
              <span aria-hidden="true">·</span>
              <Link to="/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                Already have an account? Sign in
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-full min-h-[300px] lg:min-h-[420px]">
              <SafeImage
                src={HERO_IMG}
                alt="Solar-powered modern timber home with a commuter bicycle beside forest trees"
                className="w-full h-full object-cover"
                fallbackLabel="EcoTrack Sustainable Living"
              />
            </div>
          </div>
        </div>

        {/* Full-width quantitative summary strip below hero */}
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {[
            { value: '3 Core', label: 'Tracking Categories', sub: 'Transport · Food · Energy' },
            { value: '5 Regions', label: 'Grid Emission Factors', sub: 'Global · US · UK · EU · IN' },
            { value: 'kg CO₂e', label: 'Transparent Units', sub: 'DEFRA · EPA · IEA · FAO' },
            { value: 'PDF / CSV', label: 'Exportable Reports', sub: 'Daily, weekly & monthly' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-[#111A17] p-5">
              <div className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {stat.value}
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">{stat.label}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{stat.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* What is EcoTrack + How It Works */}
      <section id="how-it-works" className="bg-white dark:bg-[#111A17] border-y border-slate-200 dark:border-slate-800 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              What is EcoTrack?
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 leading-relaxed">
              EcoTrack is a personal environmental accounting platform that turns daily commutes, meals, and utility bills into clear kg CO₂e estimates, budget feedback, and practical reduction plans.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: '01. Log daily activities',
                desc: 'Enter transportation distance, food items, or household electricity and gas usage manually or via natural language quick-fill.',
              },
              {
                num: '02. Calculate with documented factors',
                desc: 'Estimates use published regional factors (UK DESNZ/DEFRA, US EPA eGRID, IEA, Poore & Nemecek) or the Carbon Interface API when configured.',
              },
              {
                num: '03. Act on personalized guidance',
                desc: 'Monitor your daily carbon budget, earn habit streaks, export PDF/CSV reports, and ask EcoBot for concrete ways to trim top emission sources.',
              },
            ].map((step) => (
              <div key={step.num} className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {step.num}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Carbon Tracking Categories */}
      <section id="categories" className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Three everyday sources, one clear picture
          </h2>
          <p className="mt-2.5 text-slate-600 dark:text-slate-400">
            Track the areas where individual choices create the largest measurable shift in household emissions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Transportation',
              img: MOBILITY_IMG,
              alt: 'Electric commuter train beside urban green cycling lane',
              meta: '9 modes · Carpool & fuel support',
              desc: 'Track car, motorcycle, bus, train, metro, bicycle, walking, EV, and flight trips with passenger sharing and regional EV grid scaling.',
            },
            {
              title: 'Food & Diet',
              img: FOOD_IMG,
              alt: 'Seasonal vegetables, grains, and legumes in ceramic bowls',
              meta: '9 categories · Meal summaries',
              desc: 'Log beef, chicken, fish, dairy, vegetables, fruits, grains, and plant-based meals to compare high- and low-carbon food patterns.',
            },
            {
              title: 'Household Energy',
              img: ENERGY_IMG,
              alt: 'Rooftop solar panels on modern timber home',
              meta: 'Grid-adjusted · Carbon Interface ready',
              desc: 'Record electricity (kWh), LPG, natural gas, and other domestic heating fuels with configurable regional grid intensities.',
            },
          ].map((cat) => (
            <article
              key={cat.title}
              className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={cat.img}
                  alt={cat.alt}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  fallbackLabel={cat.title}
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-xs text-slate-500 dark:text-slate-400">{cat.meta}</p>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-1.5">
                  {cat.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed flex-1">
                  {cat.desc}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Key Features Bento */}
      <section id="features" className="bg-white dark:bg-[#111A17] border-y border-slate-200 dark:border-slate-800 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Built for real tracking, not static demos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 p-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1210]">
              <BarChart3 className="w-5 h-5 text-[#15803D] dark:text-emerald-400 mb-4" />
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Dynamic analytics & carbon budgets
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Every KPI card, trend line, category breakdown, and budget warning updates automatically from your logged Firestore activities. Set daily, weekly, and monthly thresholds with green, amber, and red status indicators paired with clear text labels.
              </p>
            </div>

            <div className="md:col-span-5 p-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1210]">
              <Gauge className="w-5 h-5 text-[#15803D] dark:text-emerald-400 mb-4" />
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Streaks & verifiable badges
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Unlock 8 habit achievements based strictly on recorded activity thresholds, from Public Transport Champion to 7-Day Green Streak.
              </p>
            </div>

            <div className="md:col-span-5 p-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1210]">
              <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-emerald-400 mb-4" />
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Private per-user records
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Protected by Firebase Authentication and strict Firestore security rules so each user only reads and modifies their own data.
              </p>
            </div>

            <div className="md:col-span-7 p-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1210]">
              <Bot className="w-5 h-5 text-[#15803D] dark:text-emerald-400 mb-4" />
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Report exports & audit trail
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Generate daily, weekly, monthly, or category-wise summaries with AI commentary, store snapshots, and export formatted PDF or CSV files directly from the browser.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI-Powered Sustainability */}
      <section id="ecobot" className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-square max-w-[420px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <SafeImage
                src={ECOBOT_IMG}
                alt="Minimalist backlit emerald botanical leaf symbolizing EcoBot sustainability insights"
                className="w-full h-full object-cover"
                fallbackLabel="EcoBot AI"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400 mb-2">
              EcoBot Sustainability Assistant
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Advice grounded in your real activity history
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 leading-relaxed">
              EcoBot never invents emission numbers or pretends savings are guaranteed. Every answer cites your actual logged entries and returns structured guidance with difficulty, estimated impact, and concrete steps.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Structured recommendations with title, explanation, impact estimate, difficulty, and steps',
                'Natural language activity logging to pre-fill transport, food, and energy forms',
                'Ask questions about your highest-emitting category or build a 7-day plan',
                'Transparent empty-state guidance when no activities have been logged yet',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
              >
                Try EcoBot in demo workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clearly labeled sample testimonials */}
      <section className="bg-white dark:bg-[#111A17] border-t border-slate-200 dark:border-slate-800 py-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-10">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              How individuals use EcoTrack
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sample illustrative stories for project demonstration
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.name}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1210] flex flex-col justify-between gap-5"
              >
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  "{t.quote}"
                </p>
                <footer>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{t.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.role}</div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 bg-[#F8FAFC] dark:bg-[#0B1210]">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <EcoTrackLogo size={22} />
            <span aria-hidden="true">·</span>
            <span>Measure Today. Reduce Tomorrow. Live Sustainably.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white transition-colors">Register</Link>
            <button type="button" onClick={handleTryDemo} className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Demo Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
