'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Zap,
  GraduationCap,
  PiggyBank,
  MessageCircle,
  LogOut,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  color: string;
  description: string;
}

export default function HubPage() {
  const router = useRouter();
  const [userName, setUserName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fetch user info
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'GET',
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          setUserName(data.email || 'Student');
        } else {
          router.push('/login');
        }
      } catch (error) {
        console.error('Failed to load user:', error);
        router.push('/login');
      } finally {
        setIsLoading(false);
      }
    }
    loadUser();
  }, [router]);

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="w-8 h-8" />,
      color: 'from-moss to-moss/80',
      description: 'Overview & financial health',
    },
    {
      label: 'Transactions',
      href: '/transactions',
      icon: <TrendingUp className="w-8 h-8" />,
      color: 'from-clay to-clay/80',
      description: 'Track income & expenses',
    },
    {
      label: 'Analytics',
      href: '/analytics',
      icon: <BarChart3 className="w-8 h-8" />,
      color: 'from-[#6366f1] to-[#6366f1]/80',
      description: 'Spending insights & trends',
    },
    {
      label: 'Subscriptions',
      href: '/subscriptions',
      icon: <Zap className="w-8 h-8" />,
      color: 'from-[#f59e0b] to-[#f59e0b]/80',
      description: 'Manage recurring charges',
    },
    {
      label: 'Grants',
      href: '/grants',
      icon: <GraduationCap className="w-8 h-8" />,
      color: 'from-[#8b5cf6] to-[#8b5cf6]/80',
      description: 'Find & track scholarships',
    },
    {
      label: 'Savings Goals',
      href: '/savings',
      icon: <PiggyBank className="w-8 h-8" />,
      color: 'from-mint to-mint/80',
      description: 'Plan your financial future',
    },
    {
      label: 'AI Coach',
      href: '/ai-coach',
      icon: <MessageCircle className="w-8 h-8" />,
      color: 'from-[#ec4899] to-[#ec4899]/80',
      description: 'Get personalized guidance',
    },
  ];

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-paper to-sand flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-moss"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-paper via-sand/50 to-sand overflow-hidden relative">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-moss/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-clay/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-20 left-1/2 w-80 h-80 bg-mint/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 pt-8 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold text-ink mb-2">Welcome back!</h1>
            <p className="text-ink/60 text-lg">{userName}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition-all active:scale-95"
          >
            <LogOut className="w-5 h-5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Navigation Grid */}
      <main className="relative z-10 py-12 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-ink/60 text-center mb-12">Select where you'd like to go</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {navItems.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                className="group relative"
                style={{
                  animation: `fadeInUp 0.5s ease-out ${idx * 0.1}s both`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 rounded-2xl blur-xl transition-opacity duration-300" style={{ backgroundImage: `linear-gradient(135deg, var(--color-start), var(--color-end))` }} />

                <div className={`relative h-full bg-gradient-to-br ${item.color} rounded-2xl p-6 text-white shadow-lg hover:shadow-2xl transition-all duration-300 group-hover:-translate-y-2 cursor-pointer overflow-hidden`}>
                  {/* Animated background */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
                  </div>

                  {/* Content */}
                  <div className="relative z-10">
                    {/* Icon */}
                    <div className="mb-4 inline-flex p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
                      {item.icon}
                    </div>

                    {/* Text */}
                    <h2 className="text-2xl font-bold mb-2">{item.label}</h2>
                    <p className="text-white/80 text-sm leading-relaxed">{item.description}</p>

                    {/* Arrow indicator */}
                    <div className="mt-6 flex items-center gap-2 text-white/60 group-hover:text-white transition-colors">
                      <span className="text-sm font-medium">Go</span>
                      <svg
                        className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-8 px-6 text-center text-ink/50 text-sm">
        <p>Student Finance App • Your financial partner for student life</p>
      </footer>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
