import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Heart,
  FileText,
  PenLine,
  SmilePlus,
  BarChart3,
  Sparkles,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/study', label: 'Study Bot', icon: BookOpen },
  { href: '/talking', label: 'Support', icon: Heart },
  { href: '/notes', label: 'Notes', icon: FileText },
  { href: '/journal', label: 'Journal', icon: PenLine },
  { href: '/mood', label: 'Mood', icon: SmilePlus },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export function Header() {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="h-full max-w-7xl mx-auto px-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <Sparkles className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg hidden sm:inline">StAIchology</span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-primary/20 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <item.icon className="h-4 w-4" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
          {/* Logout */}
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="ml-2 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline ml-1">{user?.name || 'Logout'}</span>
          </Button>
        </nav>
      </div>
    </header>
  );
}
