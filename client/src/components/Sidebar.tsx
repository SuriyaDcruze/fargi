import { 
  BarChart3, 
  Users, 
  Building, 
  MapPin, 
  Sprout, 
  Zap, 
  FolderOpen,
  MessageSquare,
  CheckSquare,
  Building2,
  Activity,
  Shield,
  Clock,
  BookOpen
} from "lucide-react";
import { useLocation, Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import wheatFieldImage from '/wheat-closeup.jpg';


interface SidebarItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

// Role-based sidebar configuration
const getSidebarSections = (userRole: string) => {
  if (userRole === 'admin') {
    // ADMIN-ONLY Navigation - no access to employee workspaces!
    return [
      {
        title: 'adminControl',
        items: [
          { href: '/admin-dashboard', icon: Shield, label: 'adminDashboard' },
          { href: '/admin-employees', icon: Users, label: 'activeEmployees' },
          { href: '/pending-payment', icon: Building, label: 'pendingPayment' },
          { href: '/inactive-companies', icon: MapPin, label: 'inactiveCompanies' },
          { href: '/blocked-companies', icon: Shield, label: 'blockedCompanies' },
        ] as SidebarItem[]
      },
    ];
  }

  if (userRole === 'company_owner') {
    return [
      {
        title: 'myWorkspace',
        items: [
          { href: '/', icon: Building2, label: 'companyInformation' },
        ] as SidebarItem[]
      },
    ];
  }
  
  // Default for Fagri team employees - LIMITED TO OWN WORK ONLY
  const baseWorkspaceItems = [
    { href: '/my-companies', icon: FolderOpen, label: 'myCompanies' }, // ALL companies overview
    { href: '/new-registrations', icon: Building, label: 'newRegistrations' },
    { href: '/blockchain-certified', icon: Shield, label: 'blockchainCertified' },
    // ❌ REMOVED: pendingPayment - ADMIN-ONLY FUNCTIONALITY  
  ];

  // Team Manager can also see employee accounts
  if (userRole === 'team_manager') {
    baseWorkspaceItems.push({ href: '/employee-accounts', icon: Users, label: 'employeeAccounts' });
  }

  return [
    {
      title: 'myWorkspace',
      items: baseWorkspaceItems as SidebarItem[]
    },
    {
      title: 'communication',
      items: [
        { href: '/my-communication', icon: MessageSquare, label: 'myCommunication' },
        { href: '/todo-list', icon: CheckSquare, label: 'toDoList' },
      ] as SidebarItem[]
    },
    {
      title: 'activity',
      items: [
        { href: '/my-activities', icon: Activity, label: 'myActivities' },
      ] as SidebarItem[]
    },
  ];
};

export function Sidebar() {
  const [location] = useLocation();
  const { t, currentLanguage } = useLanguage();
  const { user } = useAuth();
  
  const sidebarSections = getSidebarSections(user?.role || '');
  




  return (
    <aside className="w-64 min-w-64 h-full bg-white shadow-sm border-r border-slate-200 overflow-y-auto flex flex-col">
      <div className="p-6 flex-1">
        <div className="space-y-6">
          {sidebarSections.map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-semibold text-banking-secondary uppercase tracking-wide mb-3">
                {t(section.title)}
              </h3>
              <div className="space-y-2">
                {section.items.map((item) => {
                  const isActive = location === item.href;
                  const Icon = item.icon;

                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left",
                        isActive
                          ? "bg-fagri-50 text-fagri-600"
                          : "text-banking-secondary hover:bg-slate-50 hover:text-banking-text"
                      )}
                    >
                      <Icon className="mr-3 h-4 w-4" />
                      {t(item.label)}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Bottom Section with Properly Sized Image */}
      <div className="mt-auto">
        <div className="relative h-48 overflow-hidden">
          <img 
            src={wheatFieldImage} 
            alt="Sustainable Agriculture" 
            className="w-64 h-48 object-cover object-center"
            style={{
              filter: 'sepia(0.3) saturate(1.2) brightness(1.1) contrast(1.1)',
              objectPosition: 'center 20%'
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-transparent via-transparent to-white" />
          
          {/* Centered Text with Subtle Background */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center px-6 py-3 bg-white/80 backdrop-blur-sm shadow-lg" style={{ borderRadius: '0px' }}>
              <div className="text-lg font-semibold mb-1 text-slate-800">
                {t('language') === 'it' ? 'Agricoltura Sostenibile' : 'Sustainable Agriculture'}
              </div>
              <div className="text-sm text-slate-600 leading-relaxed">
                {t('language') === 'it' 
                  ? 'Coltivando il futuro verde'
                  : 'Cultivating the green future'
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
