import { User, ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";

type Language = 'it' | 'en';
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import fagriLogoPath from "/fagri-logo-green.png";
import { useLocation } from "wouter";

export function Header() {
  const { user } = useAuth();
  const { currentLanguage, switchLanguage, t } = useLanguage();
  const [, setLocation] = useLocation();

  // Helper functions for user display
  const getRoleDisplayName = (role: string, email: string): string => {
    // Professionelle Namen anzeigen ohne Employee Fallback
    if ((user as any)?.firstName && (user as any)?.lastName) {
      return `${(user as any).firstName} ${(user as any).lastName}`;
    }
    // Email zu professionellem Namen konvertieren (stella.laporta -> Stella La Porta)
    if (email) {
      const emailPart = email.split('@')[0];
      if (emailPart.includes('.')) {
        const [first, last] = emailPart.split('.');
        // Spezielle Behandlung für "laporta" -> "La Porta"
        const formattedLast = last === 'laporta' ? 'La Porta' : last.charAt(0).toUpperCase() + last.slice(1);
        return `${first.charAt(0).toUpperCase() + first.slice(1)} ${formattedLast}`;
      }
      return emailPart.charAt(0).toUpperCase() + emailPart.slice(1);
    }
    return 'User';
  };

  const getRoleDescription = (role: string, language: Language): string => {
    // For company_owner, show company name if available
    if (role === 'company_owner') {
      // Use company name from user context if available
      const companyName = (user as any)?.companyName;
      if (companyName) {
        return companyName;
      }
      // Fallback to role description
      return language === 'it' ? 'Rappresentante Legale' : 'Legal Representative';
    }
    
    const roleDescriptions: Record<string, Record<Language, string>> = {
      'admin': {
        'it': 'Amministratore',
        'en': 'Administrator'
      },
      'team': {
        'it': 'Team Member',
        'en': 'Team Member'
      },
      'team_manager': {
        'it': 'Team Manager',
        'en': 'Team Manager'
      },
      'certification': {
        'it': 'Specialista Certificazione',
        'en': 'Certification Specialist'
      },
      'certification_manager': {
        'it': 'Specialista Certificazione',
        'en': 'Certification Specialist'
      },
      'project': {
        'it': 'Team Manager',
        'en': 'Team Manager'
      },
      'project_manager': {
        'it': 'Team Manager',
        'en': 'Team Manager'
      }
    };
    
    return roleDescriptions[role]?.[language] || role;
  };

  return (
    <header className="bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-2">
          <div className="flex items-center space-x-8">
            {/* Fagri Logo - Clickable to Dashboard */}
            <div className="flex items-center">
              <img 
                src={fagriLogoPath} 
                alt="Fagri" 
                className="h-24 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity duration-200" 
                onClick={() => setLocation('/')}
              />
            </div>
            
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Language Toggle */}
            <div className="flex items-center space-x-2 bg-slate-50 rounded-lg p-1 shadow-sm border border-slate-200">
              <Button
                variant={currentLanguage === 'it' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => switchLanguage('it')}
                className="px-3 py-1 text-sm font-medium"
              >
                IT
              </Button>
              <Button
                variant={currentLanguage === 'en' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => switchLanguage('en')}
                className="px-3 py-1 text-sm font-medium"
              >
                EN
              </Button>
            </div>
            
            {/* User Profile Dropdown */}
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-3 hover:bg-gray-50">
                    <div className="w-8 h-8 bg-fagri-500 rounded-full flex items-center justify-center">
                      {(user as any).profileImageUrl ? (
                        <img 
                          src={(user as any).profileImageUrl} 
                          alt="Profile" 
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-banking-text">
                        {getRoleDisplayName((user as any).role, (user as any).email)}
                      </div>
                      <div className="text-xs text-fagri-600">
                        {getRoleDescription((user as any).role, currentLanguage)}
                      </div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-banking-secondary" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {getRoleDisplayName((user as any).role, (user as any).email)}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {(user as any).email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => setLocation('/my-profile')}
                    className="cursor-pointer"
                  >
                    <User className="w-4 h-4 mr-2" />
                    {t('myProfile')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={async () => {
                      try {
                        // ✅ PROPER LOGOUT: Cancel all queries and clear caches FIRST
                        const { queryClient } = await import('@/lib/queryClient');
                        
                        // 1. Cancel all ongoing queries to prevent 401 errors
                        await queryClient.cancelQueries();
                        
                        // 2. Clear all query cache
                        queryClient.clear();
                        
                        // 3. Now safely logout
                        await fetch('/api/auth/logout', { method: 'POST' });
                        
                        // 4. Finally reload - no background queries anymore
                        window.location.reload();
                      } catch (error) {
                        console.error('Logout failed:', error);
                        // Emergency cleanup and reload
                        window.location.reload();
                      }
                    }}
                    className="cursor-pointer text-red-600"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    {t('signOut')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
